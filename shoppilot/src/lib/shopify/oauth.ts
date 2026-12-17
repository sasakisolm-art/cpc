import "server-only";
import { hmacSha256, safeEqual } from "@/lib/crypto";
import { publicEnv, requireEnv, SHOPIFY_SCOPES } from "@/lib/env";

const SHOP_DOMAIN_RE = /^[a-z0-9][a-z0-9-]*\.myshopify\.com$/;

/**
 * Normalise ce que tape le marchand (« ma-boutique », « https://ma-boutique.myshopify.com/admin »…)
 * en domaine myshopify.com valide, ou renvoie null.
 */
export function normalizeShopDomain(input: string | null | undefined): string | null {
  if (!input) return null;
  let v = input.trim().toLowerCase();
  v = v.replace(/^https?:\/\//, "").split(/[/?#]/)[0] ?? "";
  if (!v.includes(".")) v = `${v}.myshopify.com`;
  return SHOP_DOMAIN_RE.test(v) ? v : null;
}

export function isValidShopDomain(shop: string) {
  return SHOP_DOMAIN_RE.test(shop);
}

export function oauthRedirectUri() {
  return `${publicEnv.appUrl}/api/shopify/callback`;
}

export function buildAuthorizeUrl(shop: string, state: string) {
  const params = new URLSearchParams({
    client_id: requireEnv("SHOPIFY_API_KEY"),
    scope: SHOPIFY_SCOPES.join(","),
    redirect_uri: oauthRedirectUri(),
    state,
  });
  return `https://${shop}/admin/oauth/authorize?${params.toString()}`;
}

/**
 * Vérifie la signature HMAC des paramètres envoyés par Shopify
 * (installation et retour OAuth) : tous les paramètres sauf `hmac`/`signature`,
 * triés, concaténés en key=value&…, signés en HMAC-SHA256 hexadécimal.
 */
export function verifyQueryHmac(params: URLSearchParams, secret: string): boolean {
  const received = params.get("hmac");
  if (!received) return false;
  const message = [...params.entries()]
    .filter(([k]) => k !== "hmac" && k !== "signature")
    .map(([k, v]) => [escapeKey(k), escapeValue(v)] as const)
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([k, v]) => `${k}=${v}`)
    .join("&");
  return safeEqual(hmacSha256(secret, message, "hex"), received.toLowerCase());
}

function escapeValue(v: string) {
  return v.replace(/%/g, "%25").replace(/&/g, "%26");
}
function escapeKey(k: string) {
  return escapeValue(k).replace(/=/g, "%3D");
}

export interface TokenResponse {
  access_token: string;
  scope: string;
  expires_in?: number;
  refresh_token?: string;
  refresh_token_expires_in?: number;
}

/** Échange le code d'autorisation contre un jeton hors ligne à durée limitée (expiring=1). */
export async function exchangeCodeForToken(shop: string, code: string): Promise<TokenResponse> {
  return tokenRequest(shop, {
    client_id: requireEnv("SHOPIFY_API_KEY"),
    client_secret: requireEnv("SHOPIFY_API_SECRET"),
    code,
    expiring: "1",
  });
}

/** Renouvelle un jeton expirant à l'aide du refresh token (rotation : stocker les deux nouveaux). */
export async function refreshAccessToken(shop: string, refreshToken: string): Promise<TokenResponse> {
  return tokenRequest(shop, {
    client_id: requireEnv("SHOPIFY_API_KEY"),
    client_secret: requireEnv("SHOPIFY_API_SECRET"),
    grant_type: "refresh_token",
    refresh_token: refreshToken,
  });
}

export class ShopifyAuthError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
    this.name = "ShopifyAuthError";
  }
}

async function tokenRequest(shop: string, body: Record<string, string>): Promise<TokenResponse> {
  if (!isValidShopDomain(shop)) throw new ShopifyAuthError("Domaine de boutique invalide", 400);
  const res = await fetch(`https://${shop}/admin/oauth/access_token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" },
    body: new URLSearchParams(body).toString(),
    cache: "no-store",
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new ShopifyAuthError(`Shopify a refusé la demande de jeton (${res.status}) ${text.slice(0, 200)}`, res.status);
  }
  const json = (await res.json()) as TokenResponse;
  if (!json.access_token) throw new ShopifyAuthError("Réponse de jeton Shopify invalide", 502);
  return json;
}

/** Vérifie que toutes les permissions demandées ont bien été accordées. */
export function missingScopes(granted: string) {
  const set = new Set(granted.split(",").map((s) => s.trim()));
  // write_products implique read_products côté Shopify.
  if (set.has("write_products")) set.add("read_products");
  return SHOPIFY_SCOPES.filter((s) => !set.has(s));
}
