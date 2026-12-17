import { Calendar, CreditCard, Mail, MessageCircle, Server, Sparkles } from "lucide-react";
import { getSessionContext, isAdmin } from "@/lib/session";
import { serverConfig } from "@/lib/env";
import { PageHeader } from "@/components/app/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export const metadata = { title: "Intégrations" };

const CATALOG = [
  { id: "gmail", name: "Gmail", icon: Mail, description: "Envoyer les relances depuis votre propre adresse Gmail et détecter les réponses.", availability: "Bientôt disponible" },
  { id: "outlook", name: "Outlook", icon: Mail, description: "Envoyer depuis Microsoft 365 / Outlook et suivre les réponses.", availability: "Bientôt disponible" },
  { id: "stripe", name: "Stripe", icon: CreditCard, description: "Rapprocher les paiements reçus de vos devis acceptés pour prouver l'encaissement.", availability: "Bientôt disponible" },
  { id: "google_calendar", name: "Google Calendar", icon: Calendar, description: "Planifier vos rappels téléphoniques et rendez-vous de chantier.", availability: "Bientôt disponible" },
  { id: "whatsapp", name: "WhatsApp Business", icon: MessageCircle, description: "Relances via l'API officielle WhatsApp Business (Meta Cloud API).", availability: "En préparation" },
] as const;

export default async function IntegrationsPage() {
  const { supabase, org, role } = await getSessionContext();
  const { data } = await supabase.from("integrations").select("provider, status, account_label, connected_at").eq("organization_id", org.id);
  const byProvider = new Map((data ?? []).map((i) => [i.provider as string, i]));

  const platform = [
    { name: "Envoi d'emails (Resend)", icon: Mail, ok: serverConfig.resend, detail: "Indispensable pour envoyer les relances." },
    { name: "Assistant IA (OpenAI)", icon: Sparkles, ok: serverConfig.openai, detail: "Génération de relances et propositions de réponses." },
    { name: "Facturation (Stripe Billing)", icon: CreditCard, ok: serverConfig.stripe && serverConfig.stripeWebhook, detail: "Gestion des abonnements Relance Pro." },
    { name: "Planificateur des relances (Cron)", icon: Server, ok: serverConfig.cron && serverConfig.serviceRole, detail: "Exécution quotidienne des relances automatiques." },
  ];

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Intégrations" description="Connectez vos outils. Le statut affiché reflète l'état réel de chaque connexion." />

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {CATALOG.map(({ id, name, icon: Icon, description, availability }) => {
          const conn = byProvider.get(id);
          const connected = conn?.status === "connected";
          return (
            <Card key={id} className="flex flex-col">
              <CardHeader>
                <div className="flex items-start justify-between">
                  <span className="grid size-10 place-items-center rounded-lg border border-border bg-slate-50">
                    <Icon className="size-5 text-slate-700" />
                  </span>
                  <Badge variant={connected ? "success" : "neutral"}>{connected ? "Connecté" : "Non connecté"}</Badge>
                </div>
                <CardTitle className="mt-3">{name}</CardTitle>
                <CardDescription>{description}</CardDescription>
              </CardHeader>
              <CardContent className="mt-auto">
                {connected ? (
                  <p className="text-sm text-muted-foreground">Compte : {conn?.account_label}</p>
                ) : (
                  <p className="text-xs font-medium text-muted-foreground">{availability}</p>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>

      {isAdmin(role) && (
        <Card>
          <CardHeader>
            <CardTitle>Services de la plateforme</CardTitle>
            <CardDescription>Configuration côté serveur (variables d&apos;environnement). Les clés ne sont jamais exposées au navigateur. Voir le README pour les étapes.</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="divide-y divide-border">
              {platform.map(({ name, icon: Icon, ok, detail }) => (
                <li key={name} className="flex items-center justify-between gap-3 py-3">
                  <span className="flex items-center gap-3">
                    <Icon className="size-4 text-muted-foreground" />
                    <span>
                      <span className="block text-sm font-medium">{name}</span>
                      <span className="block text-xs text-muted-foreground">{detail}</span>
                    </span>
                  </span>
                  <Badge variant={ok ? "success" : "warning"}>{ok ? "Configuré" : "À configurer"}</Badge>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
