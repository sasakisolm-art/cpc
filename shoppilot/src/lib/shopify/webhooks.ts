import "server-only";
import { hmacSha256, safeEqual } from "@/lib/crypto";
import { createAdminClient } from "@/lib/supabase/admin";
import { logActivity } from "@/lib/activity";
import { mapRestOrder, mapRestProduct, type RestOrder, type RestProduct } from "@/lib/shopify/mappers";
import { saveOrders } from "@/lib/shopify/sync";

/** Vérifie X-Shopify-Hmac-Sha256 (HMAC-SHA256 base64 du corps brut). */
export function verifyWebhookHmac(rawBody: string, headerHmac: string | null, secret: string): boolean {
  if (!headerHmac) return false;
  return safeEqual(hmacSha256(secret, Buffer.from(rawBody, "utf8"), "base64"), headerHmac);
}

interface ShopRow {
  id: string;
  workspace_id: string;
  shop_domain: string;
  status: string;
}

export async function handleWebhook(topic: string, shopDomain: string, payload: unknown): Promise<void> {
  const admin = createAdminClient();
  const { data: shop } = await admin.from("shops").select("id, workspace_id, shop_domain, status").eq("shop_domain", shopDomain).maybeSingle<ShopRow>();

  switch (topic) {
    case "app/uninstalled": {
      if (!shop) return;
      await admin.from("shop_credentials").delete().eq("shop_id", shop.id);
      await admin.from("shops").update({ status: "uninstalled", uninstalled_at: new Date().toISOString(), sync_status: "never" }).eq("id", shop.id);
      await logActivity({ workspaceId: shop.workspace_id, shopId: shop.id, action: "shop.uninstalled", summary: `Application désinstallée de ${shop.shop_domain}` });
      return;
    }

    case "orders/create":
    case "orders/updated": {
      if (!shop || shop.status !== "active") return;
      const mapped = mapRestOrder(payload as RestOrder, { workspace_id: shop.workspace_id, shop_id: shop.id }, new Date().toISOString());
      await saveOrders([mapped]);
      return;
    }

    case "products/create":
    case "products/update": {
      if (!shop || shop.status !== "active") return;
      const { product, variants } = mapRestProduct(payload as RestProduct, { workspace_id: shop.workspace_id, shop_id: shop.id }, new Date().toISOString());
      // Le payload REST ne contient pas les champs SEO : on ne les écrase pas.
      const { data: saved, error } = await admin.from("products").upsert(product, { onConflict: "shop_id,shopify_id" }).select("id").single();
      if (error || !saved) throw new Error(`Produit non enregistré : ${error?.message}`);
      if (variants.length) {
        const { error: vErr } = await admin
          .from("product_variants")
          .upsert(variants.map((v) => ({ ...v, product_id: saved.id })), { onConflict: "shop_id,shopify_id" });
        if (vErr) throw new Error(`Variantes non enregistrées : ${vErr.message}`);
        await admin
          .from("product_variants")
          .delete()
          .eq("product_id", saved.id)
          .not("shopify_id", "in", `(${variants.map((v) => v.shopify_id).join(",")})`);
      }
      return;
    }

    case "products/delete": {
      if (!shop) return;
      const id = (payload as { id?: number }).id;
      if (typeof id === "number") await admin.from("products").delete().eq("shop_id", shop.id).eq("shopify_id", id);
      return;
    }

    // Webhooks de conformité RGPD (obligatoires pour l'App Store).
    case "customers/data_request":
    case "customers/redact": {
      // ShopPilot ne stocke aucune donnée personnelle client (ni nom, ni email, ni adresse) :
      // rien à exporter ni à effacer. La demande est tracée pour audit.
      if (shop) {
        await logActivity({
          workspaceId: shop.workspace_id,
          shopId: shop.id,
          action: `gdpr.${topic.replace("/", "_")}`,
          summary: "Demande RGPD client reçue : aucune donnée personnelle client n'est stockée par ShopPilot.",
        });
      }
      return;
    }

    case "shop/redact": {
      // 48 h après la désinstallation : suppression de toutes les données de la boutique.
      if (shop) await admin.from("shops").delete().eq("id", shop.id);
      await admin.from("webhook_events").delete().eq("shop_domain", shopDomain).neq("topic", "shop/redact");
      return;
    }

    default:
      return;
  }
}
