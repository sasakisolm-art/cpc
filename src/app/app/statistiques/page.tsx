import Link from "next/link";
import { BarChart3, CheckCircle2, Clock, MessageCircleReply, Percent, Send, Wallet } from "lucide-react";
import { getSessionContext } from "@/lib/session";
import { computeStats } from "@/lib/stats";
import type { Followup, Quote } from "@/lib/types";
import { formatCurrency } from "@/lib/utils";
import { PageHeader, EmptyState, StatCard } from "@/components/app/page-header";
import { FollowupsTrendChart, QuotesActivityChart } from "@/components/app/charts";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert } from "@/components/ui/misc";
import { Button } from "@/components/ui/button";

export const metadata = { title: "Statistiques" };

export default async function StatsPage() {
  const { supabase, org, entitlements } = await getSessionContext();
  const [{ data: quotes }, { data: followups }] = await Promise.all([
    supabase.from("quotes").select("id, status, amount, sent_at, status_changed_at").eq("organization_id", org.id),
    supabase.from("followups").select("quote_id, status, created_at, client_reply").eq("organization_id", org.id),
  ]);
  const months = entitlements.advancedStats ? 12 : 6;
  const s = computeStats((quotes ?? []) as Quote[], (followups ?? []) as Followup[], months);
  const empty = (quotes ?? []).length === 0;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Statistiques" description="Indicateurs calculés uniquement à partir de vos devis et relances réels." />

      {empty ? (
        <Card>
          <EmptyState icon={BarChart3} title="Pas encore de statistiques" description="Enregistrez vos devis et effectuez vos premières relances : vos indicateurs apparaîtront ici." action={<Button asChild><Link href="/app/devis">Ajouter un devis</Link></Button>} />
        </Card>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <StatCard label="Taux de réponse aux relances" value={s.responseRate === null ? "—" : `${s.responseRate} %`} hint={`${s.respondedAfterFollowup} réponse(s) sur ${s.followedUpQuotes} devis relancé(s)`} icon={MessageCircleReply} />
            <StatCard label="Taux de conversion des devis" value={s.conversionRate === null ? "—" : `${s.conversionRate} %`} hint={`${s.acceptedCount} accepté(s) sur ${s.sentCount} envoyé(s)`} icon={Percent} tone="success" />
            <StatCard label="Relances effectuées" value={String(s.followupsSent)} hint="Emails remis au service d'envoi" icon={Send} tone="warning" />
            <StatCard label="Montant des devis acceptés" value={formatCurrency(s.acceptedAmount, true)} hint="Montant signé (encaissement non vérifié)" icon={CheckCircle2} tone="success" />
            <StatCard label="Montant des devis en attente" value={formatCurrency(s.pendingAmount, true)} hint={`${s.pendingCount} devis sans réponse`} icon={Clock} tone="warning" />
            <StatCard label="Acceptés après relance" value={formatCurrency(s.acceptedAfterFollowupAmount, true)} hint={`${s.acceptedAfterFollowupCount} devis acceptés après au moins une relance`} icon={Wallet} tone="success" />
          </div>

          <Alert variant="info">
            Les montants « acceptés » correspondent aux devis que vous avez marqués comme acceptés. Ils ne constituent pas une preuve d&apos;encaissement ni un chiffre d&apos;affaires récupéré.
          </Alert>

          <div className="grid gap-6 xl:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Évolution mensuelle des devis</CardTitle>
                <CardDescription>{months} derniers mois</CardDescription>
              </CardHeader>
              <CardContent>
                <QuotesActivityChart data={s.months} />
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Relances envoyées par mois</CardTitle>
                <CardDescription>{months} derniers mois</CardDescription>
              </CardHeader>
              <CardContent>
                <FollowupsTrendChart data={s.months} />
              </CardContent>
            </Card>
          </div>
          {!entitlements.advancedStats && <Alert variant="info">L&apos;offre Pro ajoute l&apos;historique sur 12 mois. <Link href="/app/abonnement" className="underline">Voir les offres</Link></Alert>}
        </>
      )}
    </div>
  );
}
