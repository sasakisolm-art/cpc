import { NextResponse, type NextRequest } from "next/server";
import { randomToken } from "@/lib/crypto";
import { publicEnv, serverConfig } from "@/lib/env";
import { getEntitlements } from "@/lib/plans";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { buildAuthorizeUrl, normalizeShopDomain, verifyQueryHmac } from "@/lib/shopify/oauth";
import { resolveWorkspace } from "@/lib/shopify/workspace";

export const dynamic = "force-dynamic";

const OAUTH_STATE_COOKIE = "sp_oauth_state";

function back(path: string, error: string) {
  return NextResponse.redirect(`${publicEnv.appUrl}${path}?erreur=${encodeURIComponent(error)}`);
}

/**
 * Démarre l'installation OAuth. Appelée soit depuis ShopPilot (formulaire),
 * soit par Shopify (lien d'installation, requête signée HMAC).
 */
export async function GET(request: NextRequest) {
  if (!serverConfig.shopify || !serverConfig.serviceRole) return back("/app/integrations", "shopify_non_configure");

  const params = request.nextUrl.searchParams;
  if (params.has("hmac") && !verifyQueryHmac(params, process.env.SHOPIFY_API_SECRET!)) {
    return NextResponse.json({ error: "Signature invalide" }, { status: 401 });
  }
  const shop = normalizeShopDomain(params.get("shop"));
  if (!shop) return back("/app/integrations", "domaine_invalide");

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    const redirect = `/api/shopify/install?shop=${encodeURIComponent(shop)}`;
    return NextResponse.redirect(`${publicEnv.appUrl}/connexion?redirect=${encodeURIComponent(redirect)}`);
  }

  const ws = await resolveWorkspace(supabase, user.id);
  if (!ws) return back("/app/integrations", "espace_introuvable");
  if (ws.role === "member") return back("/app/integrations", "droits_insuffisants");

  const admin = createAdminClient();
  const { data: existing } = await admin.from("shops").select("workspace_id, status").eq("shop_domain", shop).maybeSingle();
  if (existing && existing.workspace_id !== ws.id && existing.status !== "uninstalled") {
    return back("/app/integrations", "boutique_deja_liee");
  }

  // Limite de boutiques selon l'offre (une reconnexion de la même boutique reste possible).
  if (!existing || existing.workspace_id !== ws.id) {
    const { count } = await admin.from("shops").select("id", { count: "exact", head: true }).eq("workspace_id", ws.id).neq("status", "uninstalled");
    const limit = getEntitlements(ws.workspace).limits.shops;
    if ((count ?? 0) >= limit) return back("/app/integrations", "limite_boutiques");
  }

  const state = randomToken(24);
  // Nettoyage des états expirés puis création d'un état à usage unique.
  await admin.from("oauth_states").delete().lt("created_at", new Date(Date.now() - 15 * 60_000).toISOString());
  const { error } = await admin.from("oauth_states").insert({ state, user_id: user.id, workspace_id: ws.id, shop_domain: shop });
  if (error) {
    console.error("[shopify/install] état OAuth", error.message);
    return back("/app/integrations", "erreur_interne");
  }

  const res = NextResponse.redirect(buildAuthorizeUrl(shop, state));
  res.cookies.set(OAUTH_STATE_COOKIE, state, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/api/shopify",
    maxAge: 600,
  });
  return res;
}
