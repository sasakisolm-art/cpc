import { Check, Sparkles } from "lucide-react";
import { getQuotaUsage } from "@/actions/products";
import { PageHeader } from "@/components/app/page-header";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert } from "@/components/ui/misc";
import { PLANS, planLabel } from "@/lib/plans";
import { getSessionContext } from "@/lib/session";
import { cn, formatDate } from "@/lib/utils";

export const metadata = { title: "Abonnement" };

export default async function BillingPage() {
  const ctx = await getSessionContext();
  const quota = await getQuotaUsage();
  const pct = quota.limit ? Math.min(100, Math.round((quota.used / quota.limit) * 100)) : 0;
  const { entitlements: ent } = ctx;

  return (
    <>
      <PageHeader title="Abonnement" description="Votre offre, votre consommation et les formules disponibles." />

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Offre actuelle</p>
            <div className="flex items-center gap-2">
              <CardTitle className="text-xl">{planLabel(ent.plan)}</CardTitle>
              {ent.active ? <Badge variant="success">Active</Badge> : <Badge variant="danger">Expirée</Badge>}
            </div>
          </CardHeader>
          <CardContent className="space-y-2 text-sm text-muted-foreground">
            {ent.plan === "trial" ? (
              <p>
                Essai gratuit avec les fonctionnalités Starter (limité à {ent.limits.aiGenerationsPerMonth} générations IA), {ent.active ? "jusqu'au" : "terminé le"} {formatDate(ctx.workspace.trial_ends_at)}.
              </p>
            ) : (
              <p>Statut de facturation : {ctx.workspace.plan_status}.</p>
            )}
            <p>
              {ent.limits.shops} boutique{ent.limits.shops > 1 ? "s" : ""} · {ent.limits.aiGenerationsPerMonth} générations IA / mois
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Générations IA ce mois-ci</p>
            <CardTitle className="text-xl tabular-nums">
              {quota.used} <span className="text-base font-normal text-muted-foreground">/ {quota.limit}</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-2 overflow-hidden rounded-full bg-muted">
              <div className={cn("h-full rounded-full", pct >= 90 ? "bg-danger" : pct >= 70 ? "bg-warning" : "bg-primary")} style={{ width: `${pct}%` }} />
            </div>
            <p className="mt-2 text-xs text-muted-foreground">Réinitialisation le 1er de chaque mois. Le quota protège vos coûts IA.</p>
          </CardContent>
        </Card>
      </div>

      <Alert variant="info" title="Paiement en ligne : prochaine étape du développement" className="mt-6">
        La souscription et la facturation (Shopify Billing pour une distribution via l'App Store) seront activées dans la phase dédiée. Aucun paiement n'est demandé pour l'instant.
      </Alert>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        {PLANS.map((p) => {
          const current = ent.plan === p.id;
          return (
            <Card key={p.id} className={cn("relative flex flex-col p-6", p.highlighted && "border-primary/40 shadow-elevated ring-1 ring-primary/20")}>
              {p.highlighted && (
                <Badge className="absolute -top-2.5 left-6" variant="default">
                  <Sparkles className="size-3" /> Recommandé
                </Badge>
              )}
              <p className="font-semibold">{p.name}</p>
              <p className="mt-1 text-sm text-muted-foreground">{p.tagline}</p>
              <p className="mt-4">
                <span className="text-3xl font-semibold tracking-tight">{p.priceMonthly} €</span>
                <span className="text-sm text-muted-foreground"> /mois</span>
              </p>
              <ul className="mt-5 flex-1 space-y-2">
                {p.features.map((f) => (
                  <li key={f} className="flex gap-2 text-sm">
                    <Check className="mt-0.5 size-4 shrink-0 text-primary" />
                    {f}
                  </li>
                ))}
              </ul>
              <p className={cn("mt-6 rounded-lg px-3 py-2 text-center text-sm font-medium", current ? "bg-success-soft text-green-700" : "bg-muted text-muted-foreground")}>
                {current ? "Votre offre actuelle" : "Souscription bientôt disponible"}
              </p>
            </Card>
          );
        })}
      </div>
    </>
  );
}
