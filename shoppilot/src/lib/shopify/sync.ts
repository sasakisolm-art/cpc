import "server-only";
import { publicEnv } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/admin";
import { shopifyGraphQL, ShopifyApiError } from "@/lib/shopify/client";
import { mapGqlOrder, mapGqlProduct, type GqlOrder, type GqlProduct, type LineItemRow, type VariantRow } from "@/lib/shopify/mappers";
import { ORDERS_PAGE_QUERY, PRODUCTS_PAGE_QUERY, WEBHOOK_CREATE_MUTATION, WEBHOOK_TOPICS } from "@/lib/shopify/queries";

/**
 * Sans la permission read_all_orders (soumise à validation par Shopify),
 * l'API n'expose que les 60 derniers jours de commandes.
 */
export const ORDERS_SYNC_DAYS = Math.min(Number(process.env.SHOPIFY_ORDERS_SYNC_DAYS) || 60, 365);

interface ShopRef {
  id: string;
  workspace_id: string;
  shop_domain: string;
}

interface PageInfo {
  hasNextPage: boolean;
  endCursor: string | null;
}

export interface SyncResult {
  ok: boolean;
  products: number;
  orders: number;
  error?: string;
}

const STALE_LOCK_MS = 10 * 60_000;

/** Synchronisation complète d'une boutique (produits + commandes récentes). */
export async function syncShop(shopId: string, trigger: "install" | "manual" | "scheduled"): Promise<SyncResult> {
  const admin = createAdminClient();
  const { data: shop, error: shopErr } = await admin
    .from("shops")
    .select("id, workspace_id, shop_domain, status, sync_status, updated_at")
    .eq("id", shopId)
    .single();
  if (shopErr || !shop) return { ok: false, products: 0, orders: 0, error: "Boutique introuvable." };
  if (shop.status !== "active") return { ok: false, products: 0, orders: 0, error: "La boutique doit être reconnectée avant de synchroniser." };

  // Verrou anti-doublon : une seule synchronisation à la fois par boutique.
  const staleBefore = new Date(Date.now() - STALE_LOCK_MS).toISOString();
  const { data: locked } = await admin
    .from("shops")
    .update({ sync_status: "running", sync_error: null })
    .eq("id", shopId)
    .or(`sync_status.neq.running,updated_at.lt.${staleBefore}`)
    .select("id");
  if (!locked?.length) return { ok: false, products: 0, orders: 0, error: "Une synchronisation est déjà en cours." };

  const startedAt = new Date().toISOString();
  const { data: run } = await admin
    .from("sync_runs")
    .insert({ workspace_id: shop.workspace_id, shop_id: shop.id, trigger, status: "running", started_at: startedAt })
    .select("id")
    .single();

  let products = 0;
  let orders = 0;
  try {
    products = await syncProducts(shop, startedAt);
    const since = new Date(Date.now() - ORDERS_SYNC_DAYS * 86_400_000);
    orders = await syncOrders(shop, since);

    const finishedAt = new Date().toISOString();
    await admin
      .from("shops")
      .update({ sync_status: "success", sync_error: null, last_synced_at: finishedAt, orders_synced_since: since.toISOString() })
      .eq("id", shop.id);
    if (run) {
      await admin.from("sync_runs").update({ status: "success", products_count: products, orders_count: orders, finished_at: finishedAt }).eq("id", run.id);
    }
    return { ok: true, products, orders };
  } catch (e) {
    const message = e instanceof ShopifyApiError ? e.message : e instanceof Error ? e.message : "Erreur inconnue";
    console.error("[sync] échec", shop.shop_domain, e);
    await admin.from("shops").update({ sync_status: "error", sync_error: message }).eq("id", shop.id);
    if (run) {
      await admin
        .from("sync_runs")
        .update({ status: "error", error: message, products_count: products, orders_count: orders, finished_at: new Date().toISOString() })
        .eq("id", run.id);
    }
    return { ok: false, products, orders, error: message };
  }
}

async function syncProducts(shop: ShopRef, runStartedAt: string): Promise<number> {
  const admin = createAdminClient();
  const scope = { workspace_id: shop.workspace_id, shop_id: shop.id };
  let cursor: string | null = null;
  let count = 0;

  do {
    const data: { products: { pageInfo: PageInfo; nodes: GqlProduct[] } } = await shopifyGraphQL(shop, PRODUCTS_PAGE_QUERY, { cursor });
    const now = new Date().toISOString();
    const mapped = data.products.nodes.map((p) => mapGqlProduct(p, scope, now));
    if (mapped.length) {
      const { data: saved, error } = await admin
        .from("products")
        .upsert(mapped.map((m) => m.product), { onConflict: "shop_id,shopify_id" })
        .select("id, shopify_id");
      if (error) throw new Error(`Enregistrement des produits impossible : ${error.message}`);
      const idByShopify = new Map((saved ?? []).map((r) => [Number(r.shopify_id), r.id as string]));
      const variants: (VariantRow & { product_id: string })[] = mapped.flatMap((m) => {
        const productId = idByShopify.get(m.product.shopify_id);
        return productId ? m.variants.map((v) => ({ ...v, product_id: productId })) : [];
      });
      if (variants.length) {
        const { error: vErr } = await admin.from("product_variants").upsert(variants, { onConflict: "shop_id,shopify_id" });
        if (vErr) throw new Error(`Enregistrement des variantes impossible : ${vErr.message}`);
      }
      count += mapped.length;
    }
    cursor = data.products.pageInfo.hasNextPage ? data.products.pageInfo.endCursor : null;
  } while (cursor);

  // Produits supprimés dans Shopify depuis la dernière synchronisation complète.
  await admin.from("products").delete().eq("shop_id", shop.id).lt("synced_at", runStartedAt);
  await admin.from("product_variants").delete().eq("shop_id", shop.id).lt("synced_at", runStartedAt);
  return count;
}

async function syncOrders(shop: ShopRef, since: Date): Promise<number> {
  const scope = { workspace_id: shop.workspace_id, shop_id: shop.id };
  const q = `processed_at:>=${since.toISOString().slice(0, 10)}`;
  let cursor: string | null = null;
  let count = 0;

  do {
    const data: { orders: { pageInfo: PageInfo; nodes: GqlOrder[] } } = await shopifyGraphQL(shop, ORDERS_PAGE_QUERY, { cursor, q });
    const now = new Date().toISOString();
    const mapped = data.orders.nodes.map((o) => mapGqlOrder(o, scope, now));
    await saveOrders(mapped);
    count += mapped.length;
    cursor = data.orders.pageInfo.hasNextPage ? data.orders.pageInfo.endCursor : null;
  } while (cursor);

  return count;
}

/** Enregistre des commandes et leurs lignes (utilisé par la synchronisation et les webhooks). */
export async function saveOrders(mapped: { order: ReturnType<typeof mapGqlOrder>["order"]; lineItems: LineItemRow[] }[]) {
  if (!mapped.length) return;
  const admin = createAdminClient();
  const { data: saved, error } = await admin
    .from("orders")
    .upsert(mapped.map((m) => m.order), { onConflict: "shop_id,shopify_id" })
    .select("id, shopify_id, shop_id");
  if (error) throw new Error(`Enregistrement des commandes impossible : ${error.message}`);
  const idByKey = new Map((saved ?? []).map((r) => [`${r.shop_id}:${r.shopify_id}`, r.id as string]));
  const lines = mapped.flatMap((m) => {
    const orderId = idByKey.get(`${m.order.shop_id}:${m.order.shopify_id}`);
    return orderId ? m.lineItems.map((li) => ({ ...li, order_id: orderId })) : [];
  });
  if (lines.length) {
    const { error: lErr } = await admin.from("order_line_items").upsert(lines, { onConflict: "shop_id,shopify_id" });
    if (lErr) throw new Error(`Enregistrement des lignes de commande impossible : ${lErr.message}`);
  }
}

/** Abonne la boutique aux webhooks nécessaires à la synchronisation continue. */
export async function registerWebhooks(shop: ShopRef): Promise<{ registered: number; errors: string[] }> {
  const uri = `${publicEnv.appUrl}/api/webhooks/shopify`;
  const errors: string[] = [];
  let registered = 0;
  for (const topic of WEBHOOK_TOPICS) {
    try {
      const data: { webhookSubscriptionCreate: { webhookSubscription: { id: string } | null; userErrors: { message: string }[] } } =
        await shopifyGraphQL(shop, WEBHOOK_CREATE_MUTATION, { topic, sub: { uri, format: "JSON" } });
      const userErrors = data.webhookSubscriptionCreate.userErrors.filter((e) => !/already been taken|already exists/i.test(e.message));
      if (userErrors.length) errors.push(`${topic} : ${userErrors.map((e) => e.message).join(", ")}`);
      else registered++;
    } catch (e) {
      errors.push(`${topic} : ${e instanceof Error ? e.message : "erreur"}`);
    }
  }
  return { registered, errors };
}
