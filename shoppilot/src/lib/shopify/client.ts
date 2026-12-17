import "server-only";
import { decryptSecret, encryptSecret } from "@/lib/crypto";
import { SHOPIFY_API_VERSION } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/admin";
import { refreshAccessToken, ShopifyAuthError, type TokenResponse } from "@/lib/shopify/oauth";

export class ShopifyApiError extends Error {
  constructor(
    message: string,
    readonly kind: "auth" | "throttled" | "graphql" | "network" | "user",
    readonly details?: unknown,
  ) {
    super(message);
    this.name = "ShopifyApiError";
  }
}

/** Champs de jeton à enregistrer après un échange ou un renouvellement. */
export function credentialRow(token: TokenResponse, now: Date = new Date()) {
  return {
    access_token_enc: encryptSecret(token.access_token),
    refresh_token_enc: token.refresh_token ? encryptSecret(token.refresh_token) : null,
    access_token_expires_at: token.expires_in ? new Date(now.getTime() + token.expires_in * 1000).toISOString() : null,
    refresh_token_expires_at: token.refresh_token_expires_in
      ? new Date(now.getTime() + token.refresh_token_expires_in * 1000).toISOString()
      : null,
    updated_at: now.toISOString(),
  };
}

async function markNeedsReauth(shopId: string, reason: string) {
  const admin = createAdminClient();
  await admin.from("shops").update({ status: "needs_reauth", sync_error: reason }).eq("id", shopId);
}

/**
 * Jeton d'accès valide pour une boutique. Renouvelle le jeton s'il expire
 * dans moins de 5 minutes. Le jeton ne quitte jamais le serveur.
 */
export async function getAccessToken(shopId: string, shopDomain: string): Promise<string> {
  const admin = createAdminClient();
  const { data: cred, error } = await admin.from("shop_credentials").select("*").eq("shop_id", shopId).maybeSingle();
  if (error) throw new ShopifyApiError(`Lecture des identifiants impossible : ${error.message}`, "network");
  if (!cred) throw new ShopifyApiError("Aucun jeton pour cette boutique : reconnectez-la.", "auth");

  const expiresAt = cred.access_token_expires_at ? new Date(cred.access_token_expires_at).getTime() : null;
  if (expiresAt === null || expiresAt - Date.now() > 5 * 60_000) {
    return decryptSecret(cred.access_token_enc);
  }

  if (!cred.refresh_token_enc) {
    await markNeedsReauth(shopId, "Jeton expiré sans refresh token.");
    throw new ShopifyApiError("Le jeton Shopify a expiré : reconnectez la boutique.", "auth");
  }
  try {
    const token = await refreshAccessToken(shopDomain, decryptSecret(cred.refresh_token_enc));
    const row = credentialRow(token);
    // Shopify fait tourner les refresh tokens : on garde l'ancien si aucun nouveau n'est fourni.
    const { error: upErr } = await admin
      .from("shop_credentials")
      .update({ ...row, refresh_token_enc: row.refresh_token_enc ?? cred.refresh_token_enc })
      .eq("shop_id", shopId);
    if (upErr) throw new ShopifyApiError(`Enregistrement du jeton impossible : ${upErr.message}`, "network");
    return token.access_token;
  } catch (e) {
    if (e instanceof ShopifyAuthError && (e.status === 400 || e.status === 401)) {
      await markNeedsReauth(shopId, "Le renouvellement du jeton a été refusé par Shopify.");
      throw new ShopifyApiError("La connexion Shopify a expiré : reconnectez la boutique.", "auth");
    }
    throw e;
  }
}

interface GraphQLResponse<T> {
  data?: T;
  errors?: { message: string; extensions?: { code?: string } }[];
  extensions?: { cost?: { throttleStatus?: { currentlyAvailable: number; restoreRate: number } } };
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Requête Admin GraphQL avec reprise automatique en cas de limitation de débit
 * (THROTTLED / 429) et d'erreur réseau transitoire.
 */
export async function shopifyGraphQL<T>(
  shop: { id: string; shop_domain: string },
  query: string,
  variables?: Record<string, unknown>,
  attempt = 0,
): Promise<T> {
  const token = await getAccessToken(shop.id, shop.shop_domain);
  let res: Response;
  try {
    res = await fetch(`https://${shop.shop_domain}/admin/api/${SHOPIFY_API_VERSION}/graphql.json`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Shopify-Access-Token": token },
      body: JSON.stringify({ query, variables }),
      cache: "no-store",
    });
  } catch (e) {
    if (attempt < 3) {
      await sleep(500 * 2 ** attempt);
      return shopifyGraphQL(shop, query, variables, attempt + 1);
    }
    throw new ShopifyApiError("Shopify est injoignable pour le moment.", "network", e);
  }

  if (res.status === 401 || res.status === 403) {
    const text = await res.text().catch(() => "");
    if (res.status === 401 || /Non-expiring access tokens/i.test(text)) {
      await markNeedsReauth(shop.id, "Accès refusé par Shopify.");
      throw new ShopifyApiError("Shopify a refusé l'accès : reconnectez la boutique.", "auth");
    }
    throw new ShopifyApiError("Permission Shopify insuffisante pour cette opération.", "auth", text.slice(0, 300));
  }
  if (res.status === 429 || res.status >= 500) {
    if (attempt < 4) {
      const retryAfter = Number(res.headers.get("Retry-After")) || 2 ** attempt;
      await sleep(Math.min(retryAfter, 10) * 1000);
      return shopifyGraphQL(shop, query, variables, attempt + 1);
    }
    throw new ShopifyApiError(`Shopify indisponible (${res.status}).`, res.status === 429 ? "throttled" : "network");
  }

  const json = (await res.json()) as GraphQLResponse<T>;
  if (json.errors?.length) {
    const throttled = json.errors.some((e) => e.extensions?.code === "THROTTLED");
    if (throttled && attempt < 5) {
      const status = json.extensions?.cost?.throttleStatus;
      const wait = status ? Math.ceil((1000 - status.currentlyAvailable) / Math.max(status.restoreRate, 1)) : 2;
      await sleep(Math.min(Math.max(wait, 1), 10) * 1000);
      return shopifyGraphQL(shop, query, variables, attempt + 1);
    }
    throw new ShopifyApiError(json.errors.map((e) => e.message).join(" · "), throttled ? "throttled" : "graphql", json.errors);
  }
  if (!json.data) throw new ShopifyApiError("Réponse Shopify vide.", "graphql");
  return json.data;
}
