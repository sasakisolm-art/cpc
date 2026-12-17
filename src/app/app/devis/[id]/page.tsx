import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Download, History, Trash2, Zap } from "lucide-react";
import { getSessionContext } from "@/lib/session";
import { clientOptions, templateOptions } from "@/lib/queries";
import { deleteQuote } from "@/actions/quotes";
import { FOLLOWUP_ELIGIBLE_STATUSES } from "@/lib/labels";
import type { AutomationStep, Client, Followup, Quote } from "@/lib/types";
import { clientDisplayName, daysBetween, formatCurrency, formatDate, formatDateTime, todayInParis } from "@/lib/utils";
import { PageHeader, EmptyState } from "@/components/app/page-header";
import { QuoteFormDialog } from "@/components/app/quote-form";
import { QuoteStatusBadge } from "@/components/app/status-badge";
import { QuoteAutomationToggle, QuoteStatusMenu } from "@/components/app/quote-actions";
import { FollowupDialog } from "@/components/app/followup-dialog";
import { FollowupTimeline } from "@/components/app/followup-timeline";
import { ConfirmButton } from "@/components/app/confirm-button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert } from "@/components/ui/misc";

export default async function QuoteDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const ctx = await getSessionContext();
  const { supabase, org, entitlements } = ctx;

  const { data: quote } = await supabase.from("quotes").select("*, client:clients(*)").eq("id", id).eq("organization_id", org.id).maybeSingle<Quote & { client: Client | null }>();
  if (!quote) notFound();

  const [{ data: followups }, { data: steps }, { data: automation }, templates, clients] = await Promise.all([
    supabase.from("followups").select("*").eq("quote_id", id).order("created_at", { ascending: false }),
    supabase.from("automation_steps").select("*").eq("organization_id", org.id).order("position"),
    supabase.from("automation_settings").select("enabled, validated_at").eq("organization_id", org.id).maybeSingle(),
    templateOptions(ctx),
    clientOptions(ctx),
  ]);

  const today = todayInParis();
  const days = quote.sent_at ? daysBetween(quote.sent_at, today) : null;
  const open = FOLLOWUP_ELIGIBLE_STATUSES.includes(quote.status);
  const doneSteps = new Set(((followups ?? []) as Followup[]).filter((f) => f.trigger === "automatic").map((f) => f.step_position));
  const automationActive = Boolean(automation?.enabled && automation.validated_at && entitlements.automation);
  const name = clientDisplayName(quote.client);

  return (
    <div className="flex flex-col gap-6">
      <Link href="/app/devis" className="flex w-fit items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> Mes devis
      </Link>
      <PageHeader
        title={`Devis ${quote.reference}`}
        description={
          <span className="flex flex-wrap items-center gap-2">
            {quote.title} · <QuoteStatusBadge status={quote.status} />
          </span>
        }
        actions={
          <>
            <QuoteStatusMenu id={quote.id} status={quote.status} />
            <QuoteFormDialog quote={quote} clients={clients} trigger={<Button variant="secondary">Modifier</Button>} />
            {open && (
              <FollowupDialog
                quote={{ id: quote.id, reference: quote.reference, clientName: name, clientEmail: quote.client?.email ?? null, doNotContact: quote.client?.do_not_contact ?? false }}
                templates={templates}
                aiAllowed={entitlements.ai}
                trigger={<Button>Relancer maintenant</Button>}
              />
            )}
          </>
        }
      />

      {quote.client?.do_not_contact && <Alert variant="danger">Le client s&apos;est opposé aux relances : aucun envoi ne sera effectué.</Alert>}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="flex flex-col gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Informations</CardTitle>
            </CardHeader>
            <CardContent>
              <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
                <dt className="text-muted-foreground">Client</dt>
                <dd><Link href={`/app/clients/${quote.client_id}`} className="text-primary hover:underline">{name}</Link></dd>
                <dt className="text-muted-foreground">Montant</dt>
                <dd className="font-semibold">{formatCurrency(quote.amount)}</dd>
                <dt className="text-muted-foreground">Prestation</dt>
                <dd>{quote.service_type || "—"}</dd>
                <dt className="text-muted-foreground">Émis le</dt>
                <dd>{formatDate(quote.issued_at)}</dd>
                <dt className="text-muted-foreground">Envoyé le</dt>
                <dd>{formatDate(quote.sent_at)}</dd>
                <dt className="text-muted-foreground">Valable jusqu&apos;au</dt>
                <dd className={quote.valid_until && quote.valid_until < today && open ? "text-danger" : ""}>{formatDate(quote.valid_until)}</dd>
                {open && days !== null && (
                  <>
                    <dt className="text-muted-foreground">Sans réponse</dt>
                    <dd><Badge variant={days >= 14 ? "danger" : days >= 7 ? "warning" : "neutral"}>{days} jours</Badge></dd>
                  </>
                )}
              </dl>
              {quote.notes && <p className="mt-4 whitespace-pre-wrap rounded-lg bg-muted p-3 text-sm">{quote.notes}</p>}
              <div className="mt-4 flex flex-wrap gap-2">
                {quote.pdf_path ? (
                  <Button asChild variant="secondary" size="sm">
                    <a href={`/app/devis/${quote.id}/pdf`} target="_blank" rel="noopener noreferrer">
                      <Download /> Ouvrir le PDF
                    </a>
                  </Button>
                ) : (
                  <p className="text-xs text-muted-foreground">Aucun PDF joint. Utilisez « Modifier » pour en importer un.</p>
                )}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><Zap className="size-4 text-primary" /> Relances automatiques</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-3 text-sm">
              <div className="flex items-center justify-between">
                <span>Activées pour ce devis</span>
                <QuoteAutomationToggle id={quote.id} enabled={quote.automation_enabled} />
              </div>
              {!automationActive && (
                <p className="text-xs text-muted-foreground">
                  L&apos;automatisation n&apos;est pas active pour votre entreprise. <Link href="/app/relances" className="text-primary hover:underline">La configurer</Link>
                </p>
              )}
              <ul className="flex flex-col gap-2">
                {((steps ?? []) as AutomationStep[]).map((s) => {
                  const done = doneSteps.has(s.position);
                  return (
                    <li key={s.id} className="flex items-center justify-between rounded-lg border border-border px-3 py-2">
                      <span>Étape {s.position} · J+{s.delay_days}</span>
                      {done ? <Badge variant="success">Envoyée</Badge> : !s.enabled ? <Badge variant="neutral">Désactivée</Badge> : !open ? <Badge variant="neutral">Sans objet</Badge> : quote.sent_at && (() => { const due = new Date(Date.parse(`${quote.sent_at}T12:00:00Z`) + s.delay_days * 86_400_000).toISOString().slice(0, 10); return due <= today ? <Badge variant="warning">{automationActive && quote.automation_enabled ? "Au prochain passage" : "Échéance dépassée"}</Badge> : <Badge variant="neutral">Prévue le {formatDate(due)}</Badge>; })()}
                    </li>
                  );
                })}
              </ul>
            </CardContent>
          </Card>

          <ConfirmButton
            variant="ghost"
            className="w-fit text-danger hover:bg-danger-soft"
            destructive
            title={`Supprimer le devis ${quote.reference} ?`}
            description="Le devis, son PDF et l'historique de ses relances seront définitivement supprimés."
            confirmLabel="Supprimer"
            action={deleteQuote.bind(null, quote.id)}
          >
            <Trash2 /> Supprimer le devis
          </ConfirmButton>
        </div>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Historique des relances</CardTitle>
          </CardHeader>
          {(followups ?? []).length === 0 ? (
            <EmptyState icon={History} title="Aucune relance pour ce devis" description={open ? "Relancez manuellement ou laissez l'automatisation s'en charger." : undefined} />
          ) : (
            <CardContent>
              <FollowupTimeline followups={followups as Followup[]} quoteId={quote.id} aiAllowed={entitlements.ai} />
            </CardContent>
          )}
        </Card>
      </div>
      <p className="text-xs text-muted-foreground">Dernière mise à jour : {formatDateTime(quote.updated_at)}</p>
    </div>
  );
}
