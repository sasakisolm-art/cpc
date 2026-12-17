import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, FileText, Mail, MapPin, Phone, ShieldCheck, ShieldOff, Trash2, Building2, History } from "lucide-react";
import { getSessionContext } from "@/lib/session";
import { templateOptions } from "@/lib/queries";
import type { Client, Followup, Quote } from "@/lib/types";
import { clientDisplayName, formatCurrency, formatDate, formatDateTime } from "@/lib/utils";
import { deleteClient, setDoNotContact } from "@/actions/clients";
import { suggestReference } from "@/actions/quotes";
import { PageHeader, EmptyState } from "@/components/app/page-header";
import { ClientFormDialog } from "@/components/app/client-form";
import { QuoteFormDialog } from "@/components/app/quote-form";
import { ClientStatusBadge, FollowupStatusBadge, QuoteStatusBadge } from "@/components/app/status-badge";
import { ConfirmButton } from "@/components/app/confirm-button";
import { FollowupDialog } from "@/components/app/followup-dialog";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/misc";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { FOLLOWUP_ELIGIBLE_STATUSES } from "@/lib/labels";

export default async function ClientDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const ctx = await getSessionContext();
  const { supabase, org, entitlements } = ctx;

  const { data: client } = await supabase.from("clients").select("*").eq("id", id).eq("organization_id", org.id).maybeSingle<Client>();
  if (!client) notFound();

  const [{ data: quotes }, { data: followups }, templates, reference] = await Promise.all([
    supabase.from("quotes").select("*").eq("client_id", id).order("issued_at", { ascending: false }),
    supabase.from("followups").select("*, quote:quotes(reference)").eq("client_id", id).order("created_at", { ascending: false }),
    templateOptions(ctx),
    suggestReference(),
  ]);
  const name = clientDisplayName(client);
  const clientOpt = [{ id: client.id, first_name: client.first_name, last_name: client.last_name, company: client.company }];

  return (
    <div className="flex flex-col gap-6">
      <Link href="/app/clients" className="flex w-fit items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> Mes clients
      </Link>
      <PageHeader
        title={name}
        description={<span className="flex items-center gap-2">{client.company && <>{client.company} ·</>} <ClientStatusBadge status={client.status} /></span>}
        actions={
          <>
            <ClientFormDialog client={client} trigger={<Button variant="secondary">Modifier</Button>} />
            <QuoteFormDialog clients={clientOpt} defaultClientId={client.id} suggestedReference={reference} />
          </>
        }
      />

      {client.do_not_contact && (
        <Alert variant="danger" title="Ce client s'est opposé aux relances">
          Depuis le {formatDate(client.do_not_contact_at)} ({client.do_not_contact_source === "unsubscribe_link" ? "via le lien de désinscription" : "saisi par votre équipe"}). Aucune relance, automatique ou manuelle, ne lui sera envoyée.
        </Alert>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="flex flex-col gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Coordonnées</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-3 text-sm">
              <p className="flex items-center gap-2"><Mail className="size-4 text-muted-foreground" /> {client.email ? <a href={`mailto:${client.email}`} className="text-primary hover:underline">{client.email}</a> : <span className="text-muted-foreground">Aucun email</span>}</p>
              <p className="flex items-center gap-2"><Phone className="size-4 text-muted-foreground" /> {client.phone ? <a href={`tel:${client.phone}`} className="hover:underline">{client.phone}</a> : <span className="text-muted-foreground">—</span>}</p>
              <p className="flex items-center gap-2"><Building2 className="size-4 text-muted-foreground" /> {client.company || <span className="text-muted-foreground">—</span>}</p>
              <p className="flex items-start gap-2"><MapPin className="mt-0.5 size-4 text-muted-foreground" /> {client.address || <span className="text-muted-foreground">—</span>}</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Notes internes</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="whitespace-pre-wrap text-sm text-slate-700">{client.notes || <span className="text-muted-foreground">Aucune note.</span>}</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Consentement (RGPD)</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              <p className="text-sm text-muted-foreground">
                {client.do_not_contact ? "Le client a demandé à ne plus recevoir de relances." : "Le client peut recevoir des relances concernant ses devis. Chaque email contient un lien d'opposition."}
              </p>
              {client.do_not_contact ? (
                <ConfirmButton variant="secondary" title="Autoriser à nouveau les relances ?" description="Ne levez l'opposition que si le client vous l'a expressément demandé." confirmLabel="Autoriser" action={setDoNotContact.bind(null, client.id, false)}>
                  <ShieldCheck /> Lever l&apos;opposition
                </ConfirmButton>
              ) : (
                <ConfirmButton variant="secondary" title="Bloquer toutes les relances ?" description="Plus aucune relance (automatique ou manuelle) ne sera envoyée à ce client." confirmLabel="Bloquer" action={setDoNotContact.bind(null, client.id, true)}>
                  <ShieldOff /> Ne plus contacter
                </ConfirmButton>
              )}
              <ConfirmButton
                variant="ghost"
                className="text-danger hover:bg-danger-soft"
                destructive
                title={`Supprimer ${name} ?`}
                description="Le client, ses devis, PDF et historique de relances seront définitivement supprimés."
                confirmLabel="Supprimer définitivement"
                action={deleteClient.bind(null, client.id)}
              >
                <Trash2 /> Supprimer le client
              </ConfirmButton>
            </CardContent>
          </Card>
        </div>

        <div className="flex flex-col gap-6 lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>Historique des devis</CardTitle>
            </CardHeader>
            {(quotes ?? []).length === 0 ? (
              <EmptyState icon={FileText} title="Aucun devis" description="Enregistrez un devis pour ce client afin de suivre sa réponse." />
            ) : (
              <Table>
                <THead>
                  <TR>
                    <TH>Référence</TH>
                    <TH>Objet</TH>
                    <TH className="text-right">Montant</TH>
                    <TH className="whitespace-nowrap">Émis le</TH>
                    <TH>Statut</TH>
                    <TH />
                  </TR>
                </THead>
                <TBody>
                  {(quotes as Quote[]).map((q) => (
                    <TR key={q.id}>
                      <TD className="whitespace-nowrap"><Link href={`/app/devis/${q.id}`} className="font-medium text-primary hover:underline">{q.reference}</Link></TD>
                      <TD className="max-w-[220px] truncate">{q.title}</TD>
                      <TD className="whitespace-nowrap text-right tabular-nums">{formatCurrency(q.amount)}</TD>
                      <TD className="whitespace-nowrap text-muted-foreground">{formatDate(q.issued_at)}</TD>
                      <TD><QuoteStatusBadge status={q.status} /></TD>
                      <TD className="text-right">
                        {FOLLOWUP_ELIGIBLE_STATUSES.includes(q.status) && (
                          <FollowupDialog quote={{ id: q.id, reference: q.reference, clientName: name, clientEmail: client.email, doNotContact: client.do_not_contact }} templates={templates} aiAllowed={entitlements.ai} />
                        )}
                      </TD>
                    </TR>
                  ))}
                </TBody>
              </Table>
            )}
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Historique des relances</CardTitle>
            </CardHeader>
            {(followups ?? []).length === 0 ? (
              <EmptyState icon={History} title="Aucune relance envoyée" />
            ) : (
              <CardContent>
                <ul className="flex flex-col divide-y divide-border">
                  {(followups as (Followup & { quote: { reference: string } | null })[]).map((f) => (
                    <li key={f.id} className="flex flex-col gap-1 py-3 text-sm">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-medium">{f.subject}</span>
                        <FollowupStatusBadge status={f.status} />
                        <span className="text-xs text-muted-foreground">{f.trigger === "automatic" ? `Automatique · étape ${f.step_position}` : "Manuelle"}</span>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {formatDateTime(f.created_at)} · devis {f.quote?.reference ?? "—"}
                      </p>
                      {f.client_reply && <p className="mt-1 rounded-md bg-success-soft/50 p-2 text-xs text-green-900">Réponse : {f.client_reply}</p>}
                    </li>
                  ))}
                </ul>
              </CardContent>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
