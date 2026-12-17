import { NextResponse, type NextRequest } from "next/server";
import { logActivity } from "@/lib/activity";
import { safeEqual } from "@/lib/crypto";
import { publicEnv, serverConfig } from "@/lib/env";
import { SHOP_COOKIE } from "@/lib/session";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { credentialRow, shopifyGraphQL } from "@/lib/shopify/client";
import { exchangeCodeForToken, missingScopes, normalizeShopDomain, verifyQueryHmac } from "@/lib/shopify/oauth";
import { SHOP_INFO_QUERY } from "@/lib/shopify/queries";
import { registerWebhooks } from "@/lib/shopify/sync";

export const dynamic = "force-dynamic";

const STATE_COOKIE = "sp_oauth_state";
const STATE_TTL_MS = 10 * 60_000;

function fail(error: string) {
  const res = NextResponse.redirect(`${publicEnv.appUrl}/app/integrations?erreur=${encodeURIComponent(error)}`);
  res.cookies.delete({ name: STATE_COOKIE, path: "/api/shopify" });
  return res;
}

/** Retour OAuth Shopify : vérifications de sécurité, échange du code, enregistrement chiffré du jeton. */
export async function GET(request: NextRequest) {
  if (!serverConfig.shopify || !serverConfig.serviceRole) return fail("shopify_non_configure");
  const params = request.nextUrl.searchParams;

  // 1. Authenticité de la requête (signée par Shopify avec le secret de l'app).
  if (!verifyQueryHmac(params, process.env.SHOPIFY_API_SECRET!)) return fail("signature_invalide");
  const shop = normalizeShopDomain(params.get("shop"));
  const code = params.get("code");
  const state = params.get("state");
  if (!shop || !code || !state) return fail("parametres_manquants");

  // 2. Protection CSRF : l'état doit correspondre au cookie et à un état stocké récent.
  const cookieState = request.cookies.get(STATE_COOKIE)?.value;
  if (!cookieState || !safeEqual(cookieState, state)) return fail("etat_invalide");

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return fail("session_expiree");

  const admin = createAdminClient();
  const { data: stored } = await admin.from("oauth_states").delete().eq("state", state).select("*").maybeSingle();
  if (!stored || stored.user_id !== user.id || stored.shop_domain !== shop || Date.now() - new Date(stored.created_at).getTime() > STATE_TTL_MS) {
    return fail("etat_invalide");
  }
  const workspaceId = stored.workspace_id as string;

  // 3. Échange du code contre un jeton hors ligne expirant.
  let token;
  try {
    token = await exchangeCodeForToken(shop, code);
  } catch (e) {
    console.error("[shopify/callback] échange du code", e);
    return fail("echange_jeton");
  }
  const missing = missingScopes(token.scope);
  if (missing.length) return fail("permissions_refusees");

  // 4. Boutique : création, ou réattribution si elle avait été désinstallée d'un autre espace.
  const { data: existing } = await admin.from("shops").select("id, workspace_id, status").eq("shop_domain", shop).maybeSingle();
  if (existing && existing.workspace_id !== workspaceId) {
    if (existing.status !== "uninstalled") return fail("boutique_deja_liee");
    await admin.from("shops").delete().eq("id", existing.id);
  }

  const { data: shopRow, error: shopErr } = await admin
    .from("shops")
    .upsert(
      {
        workspace_id: workspaceId,
        shop_domain: shop,
        scopes: token.scope.split(",").map((s) => s.trim()),
        status: "active",
        uninstalled_at: null,
        sync_error: null,
        ...(existing && existing.workspace_id === workspaceId ? {} : { installed_at: new Date().toISOString() }),
      },
      { onConflict: "shop_domain" },
    )
    .select("id, workspace_id, shop_domain")
    .single();
  if (shopErr || !shopRow) {
    console.error("[shopify/callback] boutique", shopErr?.message);
    return fail("erreur_interne");
  }

  const { error: credErr } = await admin.from("shop_credentials").upsert({ shop_id: shopRow.id, ...credentialRow(token) });
  if (credErr) {
    console.error("[shopify/callback] identifiants", credErr.message);
    return fail("erreur_interne");
  }

  // 5. Informations de la boutique et abonnement aux webhooks.
  try {
    const info: {
      shop: { name: string; email: string | null; currencyCode: string; ianaTimezone: string; plan: { publicDisplayName: string } | null };
    } = await shopifyGraphQL(shopRow, SHOP_INFO_QUERY);
    await admin
      .from("shops")
      .update({
        name: info.shop.name,
        email_domain: info.shop.email?.split("@")[1] ?? null,
        currency: info.shop.currencyCode,
        timezone: info.shop.ianaTimezone,
        shopify_plan: info.shop.plan?.publicDisplayName ?? null,
      })
      .eq("id", shopRow.id);
  } catch (e) {
    console.error("[shopify/callback] informations boutique", e);
  }

  const hooks = await registerWebhooks(shopRow);
  if (hooks.errors.length) console.error("[shopify/callback] webhooks", hooks.errors);

  await logActivity({
    workspaceId,
    shopId: shopRow.id,
    userId: user.id,
    action: "shop.connected",
    summary: `Boutique ${shop} connectée`,
    details: { scopes: token.scope, webhooks: hooks.registered, webhook_errors: hooks.errors },
  });

  const { data: profile } = await supabase.from("profiles").select("onboarding_completed_at").eq("id", user.id).maybeSingle();
  const target = profile?.onboarding_completed_at ? "/app/integrations?connectee=1&sync=1" : "/onboarding?etape=3";
  const res = NextResponse.redirect(`${publicEnv.appUrl}${target}`);
  res.cookies.delete({ name: STATE_COOKIE, path: "/api/shopify" });
  res.cookies.set(SHOP_COOKIE, shopRow.id, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 365 });
  return res;
}
