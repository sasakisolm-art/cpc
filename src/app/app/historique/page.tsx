import Link from "next/link";
import { Filter, History } from "lucide-react";
import { getSessionContext } from "@/lib/session";
import { clientOptions } from "@/lib/queries";
import { FOLLOWUP_STATUS } from "@/lib/labels";
import type { Client, Followup, FollowupStatus } from "@/lib/types";
import { clientDisplayName, formatDateTime } from "@/lib/utils";
import { PageHeader, EmptyState } from "@/components/app/page-header";
import { FollowupStatusBadge } from "@/components/app/status-badge";
import { RecordReplyDialog } from "@/components/app/followup-timeline";
import { ReplyAssistant } from "@/components/app/reply-assistant";
import { Card } from "@/components/ui/card";
import { Input, NativeSelect } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/misc";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";

export const metadata = { title: "Historique" };

const isDate = (v?: string) => Boolean(v && /^\d{4}-\d{2}-\d{2}$/.test(v));

export default async function HistoryPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const ctx = await getSessionContext();
  const { supabase, org, entitlements } = ctx;

  const clientId = /^[0-9a-f-]{36}$/i.test(sp.client ?? "") ? sp.client! : "";
  const statut = (Object.keys(FOLLOWUP_STATUS) as FollowupStatus[]).includes(sp.statut as FollowupStatus) ? sp.statut! : "";
  const origine = sp.origine === "manual" || sp.origine === "automatic" ? sp.origine : "";
  const du = isDate(sp.du) ? sp.du! : "";
  const au = isDate(sp.au) ? sp.au! : "";

  let query = supabase
    .from("followups")
    .select("*, quote:quotes(id, reference), client:clients(id, first_name, last_name, company)")
    .eq("organization_id", org.id)
    .order("created_at", { ascending: false })
    .limit(300);
  if (clientId) query = query.eq("client_id", clientId);
  if (statut) query = query.eq("status", statut);
  if (origine) query = query.eq("trigger", origine);
  if (du) query = query.gte("created_at", `${du}T00:00:00`);
  if (au) query = query.lte("created_at", `${au}T23:59:59`);
  if (entitlements.historyDays) query = query.gte("created_at", new Date(Date.now() - entitlements.historyDays * 86_400_000).toISOString());

  const [{ data }, clients] = await Promise.all([query, clientOptions(ctx)]);
  const rows = (data ?? []) as (Followup & { quote: { id: string; reference: string } | null; client: Pick<Client, "id" | "first_name" | "last_name" | "company"> | null })[];
  const filtered = Boolean(clientId || statut || origine || du || au);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Historique" description="Toutes les relances envoyées, leur statut de livraison et les réponses de vos clients." actions={<ReplyAssistant aiAllowed={entitlements.ai} />} />
      {entitlements.historyDays && <Alert variant="info">Votre offre affiche les {entitlements.historyDays} derniers jours. L&apos;historique complet est inclus dans l&apos;offre Pro.</Alert>}

      <Card>
        <form className="grid gap-2 border-b border-border p-4 md:grid-cols-6">
          <NativeSelect name="client" defaultValue={clientId} aria-label="Client" className="md:col-span-2">
            <option value="">Tous les clients</option>
            {clients.map((c) => (
              <option key={c.id} value={c.id}>{clientDisplayName(c)}</option>
            ))}
          </NativeSelect>
          <NativeSelect name="statut" defaultValue={statut} aria-label="Statut">
            <option value="">Tous les statuts</option>
            {Object.entries(FOLLOWUP_STATUS).map(([k, v]) => (
              <option key={k} value={k}>{v.label}</option>
            ))}
          </NativeSelect>
          <NativeSelect name="origine" defaultValue={origine} aria-label="Origine">
            <option value="">Manuelles et automatiques</option>
            <option value="manual">Manuelles</option>
            <option value="automatic">Automatiques</option>
          </NativeSelect>
          <Input type="date" name="du" defaultValue={du} aria-label="Du" />
          <div className="flex gap-2">
            <Input type="date" name="au" defaultValue={au} aria-label="Au" />
            <Button type="submit" variant="secondary" size="icon" title="Filtrer"><Filter /></Button>
          </div>
        </form>

        {rows.length === 0 ? (
          <EmptyState icon={History} title={filtered ? "Aucune relance ne correspond" : "Aucune relance envoyée"} description={filtered ? "Modifiez vos filtres." : "Vos relances apparaîtront ici dès le premier envoi."} />
        ) : (
          <Table>
            <THead>
              <TR>
                <TH>Date</TH>
                <TH>Client</TH>
                <TH>Devis</TH>
                <TH>Canal</TH>
                <TH>Message</TH>
                <TH>Livraison</TH>
                <TH>Réponse du client</TH>
              </TR>
            </THead>
            <TBody>
              {rows.map((f) => (
                <TR key={f.id} className="align-top">
                  <TD className="whitespace-nowrap text-muted-foreground">
                    {formatDateTime(f.sent_at ?? f.created_at)}
                    <div className="text-xs">{f.trigger === "automatic" ? `Auto · étape ${f.step_position}` : "Manuelle"}</div>
                  </TD>
                  <TD>{f.client ? <Link href={`/app/clients/${f.client.id}`} className="hover:underline">{clientDisplayName(f.client)}</Link> : "—"}</TD>
                  <TD>{f.quote ? <Link href={`/app/devis/${f.quote.id}`} className="text-primary hover:underline">{f.quote.reference}</Link> : "—"}</TD>
                  <TD>Email</TD>
                  <TD className="max-w-xs">
                    <details>
                      <summary className="cursor-pointer truncate font-medium">{f.subject}</summary>
                      <p className="mt-2 whitespace-pre-wrap text-xs text-slate-600">{f.body}</p>
                    </details>
                  </TD>
                  <TD>
                    <FollowupStatusBadge status={f.status} />
                    {f.error && <div className="mt-1 max-w-[180px] text-xs text-danger">{f.error}</div>}
                  </TD>
                  <TD className="max-w-xs">
                    {f.client_reply ? <p className="line-clamp-3 text-xs">{f.client_reply}</p> : <span className="text-xs text-muted-foreground">Pas de réponse enregistrée</span>}
                    <RecordReplyDialog followupId={f.id} existing={f.client_reply} />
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
