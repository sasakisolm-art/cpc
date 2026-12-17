import { Logo } from "@/components/logo";
import { isSupabaseConfigured, serverConfig } from "@/lib/env";

export const metadata = { title: "Configuration requise", robots: { index: false } };
export const dynamic = "force-dynamic";

/** Affichée tant que les variables d'environnement indispensables ne sont pas renseignées. */
export default function ConfigurationPage() {
  const items = [
    { label: "Supabase (NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY)", ok: isSupabaseConfigured(), required: true },
    { label: "Supabase service role (SUPABASE_SERVICE_ROLE_KEY)", ok: serverConfig.serviceRole, required: true },
    { label: "Envoi d'emails (RESEND_API_KEY, RESEND_FROM_EMAIL)", ok: serverConfig.resend, required: false },
    { label: "IA (OPENAI_API_KEY)", ok: serverConfig.openai, required: false },
    { label: "Stripe (STRIPE_SECRET_KEY, STRIPE_PRICE_*)", ok: serverConfig.stripe, required: false },
    { label: "Webhook Stripe (STRIPE_WEBHOOK_SECRET)", ok: serverConfig.stripeWebhook, required: false },
    { label: "Cron (CRON_SECRET)", ok: serverConfig.cron, required: false },
  ];
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-8 px-4 py-12">
      <Logo />
      <div className="w-full max-w-xl rounded-2xl border border-border bg-white p-8 shadow-sm">
        <h1 className="text-xl font-semibold">Configuration requise</h1>
        <p className="mt-1 text-sm text-muted-foreground">Renseignez les variables d&apos;environnement (voir <code>.env.example</code> et le README), puis redémarrez l&apos;application.</p>
        <ul className="mt-6 flex flex-col gap-2 text-sm">
          {items.map((i) => (
            <li key={i.label} className="flex items-center justify-between gap-3 rounded-lg border border-border px-3 py-2">
              <span>{i.label}{i.required && <span className="text-danger"> *</span>}</span>
              <span className={i.ok ? "text-success" : i.required ? "text-danger" : "text-warning"}>{i.ok ? "OK" : "Manquant"}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
