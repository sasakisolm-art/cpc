/**
 * Lecture centralisée de la configuration.
 * Seules les variables NEXT_PUBLIC_* atteignent le navigateur ; tout le reste
 * n'est lu que côté serveur.
 */
export const publicEnv = {
  supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL ?? "",
  supabaseAnonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "",
  appUrl: (process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000").replace(/\/$/, ""),
};

export function isSupabaseConfigured() {
  return Boolean(publicEnv.supabaseUrl && publicEnv.supabaseAnonKey);
}

/** Version de l'Admin API Shopify (dernière version stable au moment du développement). */
export const SHOPIFY_API_VERSION = process.env.SHOPIFY_API_VERSION || "2026-10";

/** Permissions minimales demandées à la boutique. */
export const SHOPIFY_SCOPES = (process.env.SHOPIFY_SCOPES || "read_products,write_products,read_orders,read_inventory")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

export const serverConfig = {
  get serviceRole() {
    return Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY);
  },
  get shopify() {
    return Boolean(process.env.SHOPIFY_API_KEY && process.env.SHOPIFY_API_SECRET && process.env.TOKEN_ENCRYPTION_KEY);
  },
  get ai() {
    const provider = aiProviderName();
    return provider === "openai" ? Boolean(process.env.OPENAI_API_KEY) : Boolean(process.env.ANTHROPIC_API_KEY);
  },
};

export function aiProviderName(): "anthropic" | "openai" {
  return process.env.AI_PROVIDER === "openai" ? "openai" : "anthropic";
}

export function requireEnv(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`Variable d'environnement manquante : ${name}`);
  return v;
}
