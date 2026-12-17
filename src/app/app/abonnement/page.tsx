import { FileDown } from "lucide-react";
import { getSessionContext, isAdmin } from "@/lib/session";
import { getStripe } from "@/lib/stripe";
import { serverConfig } from "@/lib/env";
import { formatCurrency, formatDate } from "@/lib/utils";
import { PageHeader } from "@/components/app/page-header";
import { ChoosePlanButton, PortalButton } from "@/components/app/billing-buttons";
import { ComparisonTable, PlanCards } from "@/components/pricing-table";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert } from "@/components/ui/misc";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";

export const metadata = { title: "Abonnement" };

const SUB_STATUS: Record<string, string> = { active: "Actif", trialing: "Essai", past_due: "Paiement en retard", canceled: "Résilié", unpaid: "Impayé", incomplete: "Incomplet", incomplete_expired: "Expiré", paused: "En pause" };

async function loadInvoices(customerId: string | null) {
  if (!customerId || !process.env.STRIPE_SECRET_KEY) return [];
  try {
    const res = await getStripe().invoices.list({ customer: customerId, limit: 12 });
    return res.data;
  } catch (e) {
    console.error("[stripe invoices]", e);
    return [];
  }
}

export default async function BillingPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const { org, role, entitlements } = await getSessionContext();
  const admin = isAdmin(role);
  const invoices = await loadInvoices(org.stripe_customer_id);
  const hasSub = Boolean(org.stripe_subscription_id && org.plan !== "none");

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Abonnement" description="Votre offre, vos factures et les changements de formule." actions={admin && org.stripe_customer_id ? <PortalButton /> : undefined} />

      {sp.succes && <Alert variant="success" title="Merci !">Votre paiement a été pris en compte. L&apos;activation peut prendre quelques secondes : rafraîchissez la page si besoin.</Alert>}
      {sp.annule && <Alert variant="warning">Le paiement a été annulé, aucun montant n&apos;a été prélevé.</Alert>}
      {!serverConfig.stripe && <Alert variant="warning" title="Facturation non configurée">Les clés Stripe ne sont pas encore renseignées sur ce serveur (voir README).</Alert>}
      {!admin && <Alert variant="info">Seuls les administrateurs peuvent gérer l&apos;abonnement.</Alert>}

      <Card>
        <CardHeader>
          <CardTitle>Offre actuelle</CardTitle>
          <CardDescription>
            {entitlements.plan === "trial" && `Essai gratuit avec toutes les fonctionnalités Pro — ${entitlements.trialDaysLeft} jour(s) restant(s), jusqu'au ${formatDate(org.trial_ends_at)}.`}
            {entitlements.plan === "none" && "Aucun abonnement actif : choisissez une offre pour reprendre les envois."}
            {hasSub && (org.cancel_at_period_end ? `Résiliation programmée : accès jusqu'au ${formatDate(org.current_period_end)}.` : `Prochain renouvellement le ${formatDate(org.current_period_end)}.`)}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap items-center gap-3">
          <Badge variant={entitlements.active ? "success" : "danger"} className="text-sm">{entitlements.label}</Badge>
          {org.subscription_status && <span className="text-sm text-muted-foreground">Statut Stripe : {SUB_STATUS[org.subscription_status] ?? org.subscription_status}</span>}
          {hasSub && admin && <span className="text-sm text-muted-foreground">· Annulation, moyen de paiement et factures depuis « Gérer la facturation ».</span>}
        </CardContent>
      </Card>

      <PlanCards
        current={hasSub ? org.plan : undefined}
        renderAction={(plan) =>
          !admin ? null : hasSub && org.plan === plan ? (
            <ChoosePlanButton plan={plan} label="Offre actuelle" variant="secondary" className="w-full" disabled />
          ) : (
            <ChoosePlanButton plan={plan} label={hasSub ? "Passer à cette offre" : "Choisir cette offre"} className="w-full" variant={plan === "pro" ? "default" : "secondary"} disabled={!serverConfig.stripe} />
          )
        }
      />
      {hasSub && <p className="text-xs text-muted-foreground">Le changement d&apos;offre est immédiat ; la différence est calculée au prorata sur votre prochaine facture.</p>}

      <ComparisonTable />

      <Card>
        <CardHeader>
          <CardTitle>Factures</CardTitle>
        </CardHeader>
        {invoices.length === 0 ? (
          <CardContent><p className="text-sm text-muted-foreground">Aucune facture pour le moment.</p></CardContent>
        ) : (
          <Table>
            <THead>
              <TR><TH>Date</TH><TH>Numéro</TH><TH className="text-right">Montant</TH><TH>Statut</TH><TH /></TR>
            </THead>
            <TBody>
              {invoices.map((inv) => (
                <TR key={inv.id}>
                  <TD>{formatDate(new Date(inv.created * 1000))}</TD>
                  <TD className="text-muted-foreground">{inv.number ?? "—"}</TD>
                  <TD className="text-right tabular-nums">{formatCurrency(inv.total / 100)}</TD>
                  <TD><Badge variant={inv.status === "paid" ? "success" : inv.status === "open" ? "warning" : "neutral"}>{inv.status === "paid" ? "Payée" : inv.status === "open" ? "À payer" : inv.status ?? "—"}</Badge></TD>
                  <TD className="text-right">
                    {inv.invoice_pdf && <a href={inv.invoice_pdf} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-sm text-primary hover:underline"><FileDown className="size-4" /> PDF</a>}
                  </TD>
                </TR>
              ))}
            </TBody>
          </Table>
        )}
      </Card>
    </div>
  );
}
