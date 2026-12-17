import { NextResponse, type NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { isValidShopDomain } from "@/lib/shopify/oauth";
import { handleWebhook, verifyWebhookHmac } from "@/lib/shopify/webhooks";

export const dynamic = "force-dynamic";

/**
 * Réception des webhooks Shopify (synchronisation + conformité RGPD).
 * 1. Signature HMAC vérifiée sur le corps brut, sinon 401.
 * 2. Déduplication par X-Shopify-Webhook-Id.
 * 3. En cas d'erreur de traitement : 500, pour que Shopify renvoie le webhook.
 */
export async function POST(request: NextRequest) {
  const secret = process.env.SHOPIFY_API_SECRET;
  if (!secret) return NextResponse.json({ error: "Non configuré" }, { status: 503 });

  const raw = await request.text();
  if (!verifyWebhookHmac(raw, request.headers.get("x-shopify-hmac-sha256"), secret)) {
    return NextResponse.json({ error: "Signature invalide" }, { status: 401 });
  }

  const topic = request.headers.get("x-shopify-topic") ?? "";
  const shopDomain = (request.headers.get("x-shopify-shop-domain") ?? "").toLowerCase();
  const webhookId = request.headers.get("x-shopify-webhook-id") ?? request.headers.get("x-shopify-event-id");
  if (!topic || !isValidShopDomain(shopDomain) || !webhookId) {
    return NextResponse.json({ error: "En-têtes manquants" }, { status: 400 });
  }

  let payload: unknown;
  try {
    payload = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: "JSON invalide" }, { status: 400 });
  }

  const admin = createAdminClient();
  const { error: insertErr } = await admin.from("webhook_events").insert({ webhook_id: webhookId, shop_domain: shopDomain, topic });
  if (insertErr) {
    if (insertErr.code !== "23505") {
      console.error("[webhooks/shopify] journalisation", insertErr.message);
      return NextResponse.json({ error: "Erreur interne" }, { status: 500 });
    }
    const { data: existing } = await admin.from("webhook_events").select("processed_at").eq("webhook_id", webhookId).maybeSingle();
    if (existing?.processed_at) return NextResponse.json({ ok: true, duplicate: true });
  }

  try {
    await handleWebhook(topic, shopDomain, payload);
    await admin.from("webhook_events").update({ processed_at: new Date().toISOString(), error: null }).eq("webhook_id", webhookId);
    return NextResponse.json({ ok: true });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Erreur inconnue";
    console.error("[webhooks/shopify]", topic, shopDomain, message);
    await admin.from("webhook_events").update({ error: message.slice(0, 500) }).eq("webhook_id", webhookId);
    return NextResponse.json({ error: "Traitement impossible" }, { status: 500 });
  }
}
