/**
 * Lecture centralisée de la configuration.
 * Les clés secrètes ne sont lues que côté serveur (jamais préfixées NEXT_PUBLIC_).
 */
export const publicEnv = {
  supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL ?? "",
  supabaseAnonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "",
  appUrl: (process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000").replace(/\/$/, ""),
};

export function isSupabaseConfigured() {
  return Boolean(publicEnv.supabaseUrl && publicEnv.supabaseAnonKey);
}

export const serverConfig = {
  get resend() {
    return Boolean(process.env.RESEND_API_KEY && process.env.RESEND_FROM_EMAIL);
  },
  get openai() {
    return Boolean(process.env.OPENAI_API_KEY);
  },
  get stripe() {
    return Boolean(
      process.env.STRIPE_SECRET_KEY &&
        process.env.STRIPE_PRICE_STARTER &&
        process.env.STRIPE_PRICE_PRO &&
        process.env.STRIPE_PRICE_BUSINESS,
    );
  },
  get stripeWebhook() {
    return Boolean(process.env.STRIPE_WEBHOOK_SECRET);
  },
  get serviceRole() {
    return Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY);
  },
  get cron() {
    return Boolean(process.env.CRON_SECRET);
  },
};
