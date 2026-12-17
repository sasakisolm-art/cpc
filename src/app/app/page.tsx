import Link from "next/link";
import { ArrowRight, CheckCircle2, Circle, Clock, FileCheck2, FileText, HandCoins, Inbox, Send } from "lucide-react";
import { getSessionContext } from "@/lib/session";
import { computeStats } from "@/lib/stats";
import { templateOptions } from "@/lib/queries";
import { ACTIVITY_LABEL, FOLLOWUP_ELIGIBLE_STATUSES } from "@/lib/labels";
import type { Activity, Followup, QuoteWithClient } from "@/lib/types";
import { clientDisplayName, cn, daysBetween, formatCurrency, formatDate, formatDateTime, pluralize, todayInParis } from "@/lib/utils";
import { PageHeader, EmptyState, StatCard } from "@/components/app/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert } from "@/components/ui/misc";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { QuotesActivityChart } from "@/components/app/charts";
import { QuoteStatusBadge } from "@/components/app/status-badge";
import { FollowupDialog } from "@/components/app/followup-dialog";

export const metadata = { title: "Tableau de bord" };

export default async function DashboardPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const ctx = await getSessionContext();
  const { supabase, org, entitlements, user } = ctx;

  const [{ data: quotes }, { data: followups }, { data: activities }, { data: automation }, { count: clientCount }, templates] = await Promise.all([
    supabase.from("quotes").select("*, client:clients(id, first_name, last_name, company, email, do_not_contact)").eq("organization_id", org.id),
    supabase.from("followups").select("quote_id, status, created_at, client_reply").eq("organization_id", org.id),
    supabase.from("activity_log").select("*").eq("organization_id", org.id).neq("type", "ai.generated").order("created_at", { ascending: false }).limit(8),
    supabase.from("automation_settings").select("enabled, validated_at").eq("organization_id", org.id).maybeSingle(),
    supabase.from("clients").select("id", { count: "exact", head: true }).eq("organization_id", org.id),
    templateOptions(ctx),
  ]);

  const allQuotes = (quotes ?? []) as QuoteWithClient[];
  const allFollowups = (followups ?? []) as Pick<Followup, "quote_id" | "status" | "created_at" | "client_reply">[];
  const stats = computeStats(allQuotes, allFollowups);
  const today = todayInParis();

  const lastFollowup = new Map<string, string>();
  for (const f of allFollowups) if ((lastFollowup.get(f.quote_id) ?? "") < f.created_at) lastFollowup.set(f.quote_id, f.created_at);

  const priorities = allQuotes
    .filter((q) => FOLLOWUP_ELIGIBLE_STATUSES.includes(q.status) && q.sent_at)
    .map((q) => ({ q, days: daysBetween(q.sent_at!, today) }))
    .filter(({ days }) => days >= 3)
    .sort((a, b) => b.days - a.days)
    .slice(0, 8);

  const checklist = [
    { done: org.onboarding_completed, label: "Configurer votre entreprise", href: "/app/parametres" },
    { done: (clientCount ?? 0) > 0, label: "Ajouter votre premier client", href: "/app/clients" },
    { done: allQuotes.length > 0, label: "Importer votre premier devis", href: "/app/devis" },
    { done: Boolean(automation?.enabled && automation.validated_at), label: "Configurer vos relances", href: "/app/relances" },
    { done: stats.followupsSent > 0, label: "Visualiser vos résultats", href: "/app/statistiques" },
  ];
  const remaining = checklist.filter((c) => !c.done).length;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={`Bonjour ${user.fullName.split(" ")[0] || ""}`.trim()}
        description={`Voici l'état de vos devis au ${formatDate(today, { day: "numeric", month: "long", year: "numeric" })}.`}
        actions={
          <Button asChild>
            <Link href="/app/devis">
              <FileText /> Mes devis
            </Link>
          </Button>
        }
      />

      {sp.bienvenue && <Alert variant="success" title="Bienvenue sur Relance Pro !">Votre essai gratuit de 14 jours a démarré. Suivez les étapes ci-dessous pour être opérationnel en quelques minutes.</Alert>}
      {sp.password && <Alert variant="success">Votre mot de passe a été mis à jour.</Alert>}

      {remaining > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Prise en main</CardTitle>
            <CardDescription>{pluralize(remaining, "étape restante", "étapes restantes")} pour ne plus laisser filer un devis.</CardDescription>
          </CardHeader>
          <CardContent>
            <ol className="grid gap-2 sm:grid-cols-5">
              {checklist.map((c, i) => (
                <li key={c.label}>
                  <Link href={c.href} className={cn("flex h-full items-start gap-2 rounded-lg border p-3 text-sm transition-colors hover:bg-muted", c.done ? "border-green-200 bg-success-soft/40" : "border-border")}>
                    {c.done ? <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" /> : <Circle className="mt-0.5 size-4 shrink-0 text-slate-300" />}
                    <span>
                      <span className="block text-xs text-muted-foreground">Étape {i + 1}</span>
                      <span className={cn(c.done && "text-slate-500 line-through")}>{c.label}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ol>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Devis envoyés" value={String(stats.sentCount)} hint={`${allQuotes.length} devis enregistrés au total`} icon={Send} />
        <StatCard label="Montant en attente" value={formatCurrency(stats.pendingAmount, true)} hint={pluralize(stats.pendingCount, "devis sans réponse", "devis sans réponse")} icon={Clock} tone="warning" />
        <StatCard label="Devis acceptés" value={String(stats.acceptedCount)} hint={`${formatCurrency(stats.acceptedAmount, true)} signés`} icon={FileCheck2} tone="success" />
        <StatCard
          label="Acceptés après relance"
          value={formatCurrency(stats.acceptedAfterFollowupAmount, true)}
          hint="Montant des devis acceptés après au moins une relance (hors preuve d'encaissement)"
          icon={HandCoins}
          tone="success"
        />
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader>
            <CardTitle>Activité des devis</CardTitle>
            <CardDescription>Devis envoyés, acceptés et refusés sur les 6 derniers mois</CardDescription>
          </CardHeader>
          <CardContent>
            {allQuotes.length === 0 ? (
              <EmptyState icon={FileText} title="Pas encore de données" description="Le graphique se remplira dès vos premiers devis enregistrés." />
            ) : (
              <QuotesActivityChart data={stats.months} />
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Dernières activités</CardTitle>
          </CardHeader>
          <CardContent>
            {(activities ?? []).length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">Aucune activité pour le moment.</p>
            ) : (
              <ul className="flex flex-col gap-3">
                {(activities as Activity[]).map((a) => (
                  <li key={a.id} className="flex gap-3 text-sm">
                    <span className={cn("mt-1.5 size-2 shrink-0 rounded-full", a.type.includes("accepted") ? "bg-success" : a.type.includes("refused") || a.type.includes("failed") || a.type.includes("expired") ? "bg-danger" : a.type.startsWith("followup") ? "bg-warning" : "bg-primary")} />
                    <div className="min-w-0">
                      <p className="text-slate-800">
                        {ACTIVITY_LABEL[a.type] ?? a.type}
                        {typeof a.payload?.reference === "string" && <span className="text-muted-foreground"> · {a.payload.reference}</span>}
                        {typeof a.payload?.name === "string" && <span className="text-muted-foreground"> · {a.payload.name}</span>}
                      </p>
                      <p className="text-xs text-muted-foreground">{formatDateTime(a.created_at)}</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <div>
            <CardTitle>Relances prioritaires</CardTitle>
            <CardDescription>Devis envoyés depuis au moins 3 jours, toujours sans réponse</CardDescription>
          </div>
          <Button asChild variant="ghost" size="sm">
            <Link href="/app/devis?statut=ouverts">
              Tout voir <ArrowRight />
            </Link>
          </Button>
        </CardHeader>
        {priorities.length === 0 ? (
          <EmptyState icon={Inbox} title="Rien d'urgent" description="Aucun devis n'attend de relance pour l'instant." />
        ) : (
          <Table>
            <THead>
              <TR>
                <TH>Client</TH>
                <TH>Devis</TH>
                <TH className="text-right">Montant</TH>
                <TH>Envoyé le</TH>
                <TH>Sans réponse</TH>
                <TH>Statut</TH>
                <TH className="text-right">Action</TH>
              </TR>
            </THead>
            <TBody>
              {priorities.map(({ q, days }) => (
                <TR key={q.id}>
                  <TD className="font-medium">
                    <Link href={`/app/clients/${q.client_id}`} className="hover:underline">
                      {clientDisplayName(q.client)}
                    </Link>
                  </TD>
                  <TD>
                    <Link href={`/app/devis/${q.id}`} className="text-primary hover:underline">
                      {q.reference}
                    </Link>
                  </TD>
                  <TD className="text-right tabular-nums">{formatCurrency(q.amount)}</TD>
                  <TD className="text-muted-foreground">{formatDate(q.sent_at)}</TD>
                  <TD>
                    <Badge variant={days >= 14 ? "danger" : days >= 7 ? "warning" : "neutral"}>{pluralize(days, "jour")}</Badge>
                    {lastFollowup.get(q.id) && <span className="ml-2 text-xs text-muted-foreground">relancé le {formatDate(lastFollowup.get(q.id))}</span>}
                  </TD>
                  <TD>
                    <QuoteStatusBadge status={q.status} />
                  </TD>
                  <TD className="text-right">
                    <FollowupDialog
                      quote={{ id: q.id, reference: q.reference, clientName: clientDisplayName(q.client), clientEmail: q.client?.email ?? null, doNotContact: q.client?.do_not_contact ?? false }}
                      templates={templates}
                      aiAllowed={entitlements.ai}
                    />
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
