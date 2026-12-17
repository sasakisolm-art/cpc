import { History } from "lucide-react";
import { PageHeader } from "@/components/app/page-header";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/misc";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { getSessionContext } from "@/lib/session";
import { formatDateTime } from "@/lib/utils";

export const metadata = { title: "Historique" };

const CATEGORY: Record<string, { label: string; variant: "default" | "success" | "danger" | "neutral" | "warning" }> = {
  shop: { label: "Boutique", variant: "neutral" },
  sync: { label: "Synchronisation", variant: "default" },
  ai: { label: "IA", variant: "default" },
  product: { label: "Publication", variant: "success" },
  gdpr: { label: "RGPD", variant: "warning" },
};

export default async function HistoryPage() {
  const ctx = await getSessionContext();
  const [{ data: activity }, { data: runs }] = await Promise.all([
    ctx.supabase.from("activity_log").select("id, action, summary, created_at, shop_id").eq("workspace_id", ctx.workspace.id).order("created_at", { ascending: false }).limit(100),
    ctx.supabase.from("sync_runs").select("id, trigger, status, products_count, orders_count, error, started_at, finished_at, shop_id").eq("workspace_id", ctx.workspace.id).order("started_at", { ascending: false }).limit(20),
  ]);
  const shopName = (id: string | null) => ctx.shops.find((s) => s.id === id)?.name ?? "";

  return (
    <>
      <PageHeader title="Historique" description="Toutes les actions effectuées dans votre espace : connexions, synchronisations, générations et publications." />
      <Card>
        {!activity?.length ? (
          <EmptyState icon={History} title="Aucune activité" description="Les actions apparaîtront ici dès la connexion de votre boutique." />
        ) : (
          <Table>
            <THead>
              <TR>
                <TH>Date</TH>
                <TH>Type</TH>
                <TH>Action</TH>
                <TH className="hidden md:table-cell">Boutique</TH>
              </TR>
            </THead>
            <TBody>
              {activity.map((a) => {
                const prefix = a.action.split(".")[0];
                const cat = CATEGORY[prefix] ?? { label: prefix, variant: "neutral" as const };
                const isError = a.action.includes("error");
                return (
                  <TR key={a.id}>
                    <TD className="whitespace-nowrap text-muted-foreground tabular-nums">{formatDateTime(a.created_at)}</TD>
                    <TD>
                      <Badge variant={isError ? "danger" : cat.variant}>{cat.label}</Badge>
                    </TD>
                    <TD>{a.summary}</TD>
                    <TD className="hidden text-muted-foreground md:table-cell">{shopName(a.shop_id)}</TD>
                  </TR>
                );
              })}
            </TBody>
          </Table>
        )}
      </Card>

      {runs && runs.length > 0 && (
        <>
          <h2 className="mb-3 mt-8 text-base font-semibold">Synchronisations</h2>
          <Card>
            <Table>
              <THead>
                <TR>
                  <TH>Début</TH>
                  <TH>Déclenchement</TH>
                  <TH>Statut</TH>
                  <TH className="text-right">Produits</TH>
                  <TH className="text-right">Commandes</TH>
                </TR>
              </THead>
              <TBody>
                {runs.map((r) => (
                  <TR key={r.id}>
                    <TD className="whitespace-nowrap tabular-nums text-muted-foreground">{formatDateTime(r.started_at)}</TD>
                    <TD>{r.trigger === "install" ? "Installation" : r.trigger === "manual" ? "Manuel" : "Planifié"}</TD>
                    <TD>
                      <Badge variant={r.status === "success" ? "success" : r.status === "error" ? "danger" : "default"} title={r.error ?? undefined}>
                        {r.status === "success" ? "Réussie" : r.status === "error" ? "Échec" : "En cours"}
                      </Badge>
                      {r.error && <p className="mt-1 max-w-xs truncate text-xs text-danger">{r.error}</p>}
                    </TD>
                    <TD className="text-right tabular-nums">{r.products_count}</TD>
                    <TD className="text-right tabular-nums">{r.orders_count}</TD>
                  </TR>
                ))}
              </TBody>
            </Table>
          </Card>
        </>
      )}
    </>
  );
}
