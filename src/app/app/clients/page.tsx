import Link from "next/link";
import { Search, Users, ShieldOff } from "lucide-react";
import { getSessionContext } from "@/lib/session";
import type { Client } from "@/lib/types";
import { clientDisplayName, formatDate } from "@/lib/utils";
import { PageHeader, EmptyState } from "@/components/app/page-header";
import { ClientFormDialog } from "@/components/app/client-form";
import { ClientStatusBadge } from "@/components/app/status-badge";
import { Card } from "@/components/ui/card";
import { Input, NativeSelect } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert } from "@/components/ui/misc";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";

export const metadata = { title: "Mes clients" };

export default async function ClientsPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const { supabase, org } = await getSessionContext();
  const q = (sp.q ?? "").trim().slice(0, 100);
  const status = ["prospect", "active", "inactive"].includes(sp.statut ?? "") ? sp.statut : "";

  let query = supabase.from("clients").select("*, quotes(count)").eq("organization_id", org.id).order("created_at", { ascending: false }).limit(500);
  if (status) query = query.eq("status", status);
  if (q) {
    const safe = q.replace(/[%_,()]/g, " ");
    query = query.or(`first_name.ilike.%${safe}%,last_name.ilike.%${safe}%,company.ilike.%${safe}%,email.ilike.%${safe}%,phone.ilike.%${safe}%`);
  }
  const { data } = await query;
  const clients = (data ?? []) as (Client & { quotes: { count: number }[] })[];

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Mes clients" description="Tous vos clients et prospects, avec leur historique de devis et de relances." actions={<ClientFormDialog />} />
      {sp.supprime && <Alert variant="success">Le client et ses données associées ont été supprimés.</Alert>}

      <Card>
        <form className="flex flex-col gap-2 border-b border-border p-4 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input name="q" defaultValue={q} placeholder="Rechercher par nom, entreprise, email, téléphone…" className="pl-9" />
          </div>
          <NativeSelect name="statut" defaultValue={status} className="sm:w-48">
            <option value="">Tous les statuts</option>
            <option value="prospect">Prospects</option>
            <option value="active">Clients actifs</option>
            <option value="inactive">Inactifs</option>
          </NativeSelect>
          <Button type="submit" variant="secondary">
            Filtrer
          </Button>
        </form>

        {clients.length === 0 ? (
          <EmptyState
            icon={Users}
            title={q || status ? "Aucun client ne correspond" : "Aucun client pour l'instant"}
            description={q || status ? "Modifiez votre recherche ou vos filtres." : "Ajoutez votre premier client pour commencer à suivre ses devis."}
            action={!q && !status ? <ClientFormDialog /> : undefined}
          />
        ) : (
          <Table>
            <THead>
              <TR>
                <TH>Nom</TH>
                <TH>Entreprise</TH>
                <TH>Contact</TH>
                <TH>Statut</TH>
                <TH className="text-right">Devis</TH>
                <TH>Ajouté le</TH>
              </TR>
            </THead>
            <TBody>
              {clients.map((c) => (
                <TR key={c.id}>
                  <TD className="font-medium">
                    <Link href={`/app/clients/${c.id}`} className="hover:text-primary hover:underline">
                      {clientDisplayName(c)}
                    </Link>
                    {c.do_not_contact && (
                      <Badge variant="danger" className="ml-2">
                        <ShieldOff className="size-3" /> Ne pas contacter
                      </Badge>
                    )}
                  </TD>
                  <TD className="text-muted-foreground">{c.company || "—"}</TD>
                  <TD className="text-muted-foreground">
                    <div>{c.email || "—"}</div>
                    {c.phone && <div className="text-xs">{c.phone}</div>}
                  </TD>
                  <TD>
                    <ClientStatusBadge status={c.status} />
                  </TD>
                  <TD className="text-right tabular-nums">{c.quotes?.[0]?.count ?? 0}</TD>
                  <TD className="text-muted-foreground">{formatDate(c.created_at)}</TD>
                </TR>
              ))}
            </TBody>
          </Table>
        )}
      </Card>
    </div>
  );
}
