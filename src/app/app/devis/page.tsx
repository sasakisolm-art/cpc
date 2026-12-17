import Link from "next/link";
import { ArrowDownUp, FileText, Paperclip, Search } from "lucide-react";
import { getSessionContext } from "@/lib/session";
import { clientOptions, templateOptions } from "@/lib/queries";
import { suggestReference } from "@/actions/quotes";
import { FOLLOWUP_ELIGIBLE_STATUSES, QUOTE_STATUS, QUOTE_STATUS_OPTIONS } from "@/lib/labels";
import type { QuoteWithClient } from "@/lib/types";
import { clientDisplayName, daysBetween, formatCurrency, formatDate, todayInParis } from "@/lib/utils";
import { PageHeader, EmptyState } from "@/components/app/page-header";
import { QuoteFormDialog } from "@/components/app/quote-form";
import { QuoteStatusBadge } from "@/components/app/status-badge";
import { FollowupDialog } from "@/components/app/followup-dialog";
import { Card } from "@/components/ui/card";
import { Input, NativeSelect } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/misc";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";

export const metadata = { title: "Mes devis" };

const SORTS: Record<string, { column: string; ascending: boolean; label: string }> = {
  recent: { column: "issued_at", ascending: false, label: "Plus récents" },
  ancien: { column: "issued_at", ascending: true, label: "Plus anciens" },
  montant_desc: { column: "amount", ascending: false, label: "Montant décroissant" },
  montant_asc: { column: "amount", ascending: true, label: "Montant croissant" },
  validite: { column: "valid_until", ascending: true, label: "Fin de validité" },
};

export default async function QuotesPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const ctx = await getSessionContext();
  const { supabase, org, entitlements } = ctx;
  const q = (sp.q ?? "").trim().slice(0, 100);
  const statut = sp.statut ?? "";
  const clientId = /^[0-9a-f-]{36}$/i.test(sp.client ?? "") ? sp.client! : "";
  const sort = SORTS[sp.tri ?? ""] ? sp.tri! : "recent";

  let query = supabase
    .from("quotes")
    .select("*, client:clients(id, first_name, last_name, company, email, do_not_contact)")
    .eq("organization_id", org.id)
    .order(SORTS[sort].column, { ascending: SORTS[sort].ascending, nullsFirst: false })
    .limit(500);
  if (statut === "ouverts") query = query.in("status", FOLLOWUP_ELIGIBLE_STATUSES);
  else if ((QUOTE_STATUS_OPTIONS as string[]).includes(statut)) query = query.eq("status", statut);
  if (clientId) query = query.eq("client_id", clientId);
  if (q) {
    const safe = q.replace(/[%_,()]/g, " ");
    query = query.or(`reference.ilike.%${safe}%,title.ilike.%${safe}%,service_type.ilike.%${safe}%`);
  }

  const [{ data }, clients, templates, reference] = await Promise.all([query, clientOptions(ctx), templateOptions(ctx), suggestReference()]);
  const quotes = (data ?? []) as QuoteWithClient[];
  const total = quotes.reduce((s, x) => s + Number(x.amount), 0);
  const today = todayInParis();
  const filtered = Boolean(q || statut || clientId);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Mes devis" description="Centralisez vos devis, suivez leur statut et relancez au bon moment." actions={<QuoteFormDialog clients={clients} suggestedReference={reference} />} />
      {sp.supprime && <Alert variant="success">Le devis a été supprimé.</Alert>}

      <Card>
        <form className="grid gap-2 border-b border-border p-4 md:grid-cols-[1fr_auto_auto_auto_auto]">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input name="q" defaultValue={q} placeholder="Référence, objet, prestation…" className="pl-9" />
          </div>
          <NativeSelect name="statut" defaultValue={statut} className="md:w-44">
            <option value="">Tous les statuts</option>
            <option value="ouverts">Sans réponse (à relancer)</option>
            {QUOTE_STATUS_OPTIONS.map((s) => (
              <option key={s} value={s}>
                {QUOTE_STATUS[s].label}
              </option>
            ))}
          </NativeSelect>
          <NativeSelect name="client" defaultValue={clientId} className="md:w-48">
            <option value="">Tous les clients</option>
            {clients.map((c) => (
              <option key={c.id} value={c.id}>
                {clientDisplayName(c)}
              </option>
            ))}
          </NativeSelect>
          <NativeSelect name="tri" defaultValue={sort} className="md:w-44" aria-label="Trier">
            {Object.entries(SORTS).map(([k, v]) => (
              <option key={k} value={k}>
                {v.label}
              </option>
            ))}
          </NativeSelect>
          <Button type="submit" variant="secondary">
            <ArrowDownUp /> Appliquer
          </Button>
        </form>

        {quotes.length === 0 ? (
          <EmptyState
            icon={FileText}
            title={filtered ? "Aucun devis ne correspond" : "Aucun devis enregistré"}
            description={filtered ? "Modifiez vos filtres." : "Ajoutez vos devis en cours (et leur PDF) pour ne plus en oublier aucun."}
            action={!filtered ? <QuoteFormDialog clients={clients} suggestedReference={reference} /> : undefined}
          />
        ) : (
          <>
            <Table>
              <THead>
                <TR>
                  <TH>Référence</TH>
                  <TH>Client</TH>
                  <TH>Objet</TH>
                  <TH className="text-right">Montant</TH>
                  <TH>Émis le</TH>
                  <TH>Validité</TH>
                  <TH>Statut</TH>
                  <TH />
                </TR>
              </THead>
              <TBody>
                {quotes.map((x) => {
                  const days = x.sent_at ? daysBetween(x.sent_at, today) : null;
                  return (
                    <TR key={x.id}>
                      <TD className="font-medium">
                        <Link href={`/app/devis/${x.id}`} className="flex items-center gap-1 text-primary hover:underline">
                          {x.reference} {x.pdf_path && <Paperclip className="size-3 text-muted-foreground" />}
                        </Link>
                      </TD>
                      <TD>{clientDisplayName(x.client)}</TD>
                      <TD className="max-w-[220px] truncate text-muted-foreground">{x.title}</TD>
                      <TD className="text-right tabular-nums">{formatCurrency(x.amount)}</TD>
                      <TD className="text-muted-foreground">{formatDate(x.issued_at)}</TD>
                      <TD className={x.valid_until && x.valid_until < today && FOLLOWUP_ELIGIBLE_STATUSES.includes(x.status) ? "text-danger" : "text-muted-foreground"}>{formatDate(x.valid_until)}</TD>
                      <TD>
                        <QuoteStatusBadge status={x.status} />
                        {days !== null && FOLLOWUP_ELIGIBLE_STATUSES.includes(x.status) && <div className="mt-0.5 text-xs text-muted-foreground">J+{days}</div>}
                      </TD>
                      <TD className="text-right">
                        {FOLLOWUP_ELIGIBLE_STATUSES.includes(x.status) && (
                          <FollowupDialog
                            quote={{ id: x.id, reference: x.reference, clientName: clientDisplayName(x.client), clientEmail: x.client?.email ?? null, doNotContact: x.client?.do_not_contact ?? false }}
                            templates={templates}
                            aiAllowed={entitlements.ai}
                          />
                        )}
                      </TD>
                    </TR>
                  );
                })}
              </TBody>
            </Table>
            <div className="flex justify-between border-t border-border px-4 py-3 text-sm text-muted-foreground">
              <span>{quotes.length} devis</span>
              <span>
                Total : <span className="font-medium text-foreground">{formatCurrency(total)}</span>
              </span>
            </div>
          </>
        )}
      </Card>
    </div>
  );
}
