import Link from "next/link";
import { getSessionContext, isAdmin } from "@/lib/session";
import { serverConfig } from "@/lib/env";
import type { AutomationStep, Followup, MessageTemplate } from "@/lib/types";
import { formatDateTime } from "@/lib/utils";
import { PageHeader } from "@/components/app/page-header";
import { ScenarioEditor } from "@/components/app/scenario-editor";
import { FollowupStatusBadge } from "@/components/app/status-badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert } from "@/components/ui/misc";

export const metadata = { title: "Relances automatiques" };

export default async function AutomationPage() {
  const { supabase, org, role, entitlements } = await getSessionContext();
  const [{ data: settings }, { data: steps }, { data: templates }, { data: recent }] = await Promise.all([
    supabase.from("automation_settings").select("*").eq("organization_id", org.id).maybeSingle(),
    supabase.from("automation_steps").select("*").eq("organization_id", org.id).order("position"),
    supabase.from("message_templates").select("*").eq("organization_id", org.id).order("created_at"),
    supabase.from("followups").select("*, quote:quotes(reference)").eq("organization_id", org.id).eq("trigger", "automatic").order("created_at", { ascending: false }).limit(10),
  ]);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Relances automatiques" description="Définissez quand et comment vos prospects sont relancés. Vous gardez le contrôle à chaque étape." />

      {!serverConfig.resend && (
        <Alert variant="warning" title="Envoi d'emails non configuré">
          Les relances ne pourront pas partir tant que le service d&apos;envoi (Resend) n&apos;est pas configuré sur le serveur. Voir la page <Link href="/app/integrations" className="underline">Intégrations</Link>.
        </Alert>
      )}
      {!org.email && (
        <Alert variant="info">
          Renseignez l&apos;email de votre entreprise dans les <Link href="/app/parametres" className="underline">paramètres</Link> : les réponses de vos clients y arriveront directement.
        </Alert>
      )}

      <ScenarioEditor
        initialSteps={((steps ?? []) as AutomationStep[]).map((s) => ({ delay_days: s.delay_days, template_id: s.template_id, enabled: s.enabled }))}
        templates={(templates ?? []) as MessageTemplate[]}
        enabled={Boolean(settings?.enabled)}
        validatedAt={settings?.validated_at ?? null}
        canEdit={isAdmin(role)}
        planAllows={entitlements.automation}
        organization={{ name: org.name, sender_name: org.sender_name, signature: org.signature }}
      />

      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <CardTitle>Derniers envois automatiques</CardTitle>
          <Link href="/app/historique?origine=automatic" className="text-sm text-primary hover:underline">Historique complet</Link>
        </CardHeader>
        <CardContent>
          {(recent ?? []).length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">Aucune relance automatique envoyée pour l&apos;instant.</p>
          ) : (
            <ul className="divide-y divide-border">
              {(recent as (Followup & { quote: { reference: string } | null })[]).map((f) => (
                <li key={f.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm">
                  <span>
                    <Link href={`/app/devis/${f.quote_id}`} className="font-medium text-primary hover:underline">{f.quote?.reference}</Link> · étape {f.step_position} · {f.recipient}
                  </span>
                  <span className="flex items-center gap-2 text-muted-foreground">
                    {formatDateTime(f.created_at)} <FollowupStatusBadge status={f.status} />
                  </span>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
