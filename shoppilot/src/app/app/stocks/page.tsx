import Link from "next/link";
import { AlertTriangle, Boxes, PackageX, TrendingDown } from "lucide-react";
import { KpiCard } from "@/components/app/kpi-card";
import { NoShop } from "@/components/app/no-shop";
import { PageHeader } from "@/components/app/page-header";
import { Badge } from "@/components/ui/badge";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/misc";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { stockRisk, type StockRisk } from "@/lib/analytics";
import { getSessionContext } from "@/lib/session";
import { formatDateTime, formatNumber } from "@/lib/utils";

export const metadata = { title: "Gestion des stocks" };

const WINDOW_DAYS = 30;
const LEVELS: Record<StockRisk["level"], { label: string; variant: "danger" | "warning" | "success" | "neutral"; order: number }> = {
  out: { label: "Rupture", variant: "danger", order: 0 },
  critical: { label: "Risque élevé", variant: "danger", order: 1 },
  low: { label: "Stock faible", variant: "warning", order: 2 },
  ok: { label: "Suffisant", variant: "success", order: 3 },
  unknown: { label: "Ventes insuffisantes", variant: "neutral", order: 4 },
};

export default async function StocksPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const ctx = await getSessionContext();
  if (!ctx.shop) {
    return (
      <>
        <PageHeader title="Gestion des stocks" description="Suivez vos stocks et anticipez les ruptures." />
        <NoShop />
      </>
    );
  }
  const shop = ctx.shop;
  const threshold = ctx.workspace.preferences.low_stock_threshold;
  const since = new Date(Date.now() - WINDOW_DAYS * 86_400_000).toISOString();

  const [{ data: variants }, { data: recentOrders }] = await Promise.all([
    ctx.supabase
      .from("product_variants")
      .select("id, shopify_id, title, sku, inventory_quantity, product:products(id, title, status)")
      .eq("shop_id", shop.id)
      .eq("tracks_inventory", true)
      .limit(5000),
    ctx.supabase.from("orders").select("id").eq("shop_id", shop.id).gte("processed_at", since).is("cancelled_at", null).eq("is_test", false).limit(10000),
  ]);

  // Ventes par variante sur 30 jours, à partir des lignes de commande réelles.
  const sold = new Map<number, number>();
  const orderIds = (recentOrders ?? []).map((o) => o.id);
  for (let i = 0; i < orderIds.length; i += 200) {
    const { data: lines } = await ctx.supabase.from("order_line_items").select("variant_shopify_id, quantity").in("order_id", orderIds.slice(i, i + 200)).limit(10000);
    for (const l of lines ?? []) if (l.variant_shopify_id) sold.set(Number(l.variant_shopify_id), (sold.get(Number(l.variant_shopify_id)) ?? 0) + l.quantity);
  }
  const windowDays = shop.orders_synced_since ? Math.min(WINDOW_DAYS, Math.max(1, Math.round((Date.now() - new Date(shop.orders_synced_since).getTime()) / 86_400_000))) : WINDOW_DAYS;

  const rows = (variants ?? [])
    .map((v) => {
      const product = v.product as unknown as { id: string; title: string; status: string } | null;
      const units = sold.get(Number(v.shopify_id)) ?? 0;
      return { ...v, product, units, risk: stockRisk(v.inventory_quantity, units, windowDays, threshold) };
    })
    .filter((r) => r.product && r.product.status !== "archived")
    .sort((a, b) => LEVELS[a.risk.level].order - LEVELS[b.risk.level].order || (a.inventory_quantity ?? 0) - (b.inventory_quantity ?? 0));

  const filter = ["out", "critical", "low"].includes(sp.filtre ?? "") ? sp.filtre : "";
  const shown = filter ? rows.filter((r) => r.risk.level === filter || (filter === "low" && r.risk.level === "critical")) : rows;
  const out = rows.filter((r) => r.risk.level === "out").length;
  const critical = rows.filter((r) => r.risk.level === "critical").length;
  const low = rows.filter((r) => r.risk.level === "low").length;

  return (
    <>
      <PageHeader
        title="Gestion des stocks"
        description={`Niveaux synchronisés depuis Shopify${shop.last_synced_at ? ` le ${formatDateTime(shop.last_synced_at)}` : ""} · seuil d'alerte : ${threshold} unités`}
      />
      <div className="grid gap-4 sm:grid-cols-3">
        <KpiCard label="Ruptures" value={formatNumber(out)} hint="variantes à 0 ou moins" icon={PackageX} />
        <KpiCard label="Risque de rupture" value={formatNumber(critical)} hint="≤ 7 jours de stock estimés" icon={AlertTriangle} />
        <KpiCard label="Stocks faibles" value={formatNumber(low)} hint={`≤ ${threshold} unités ou ≤ 21 jours`} icon={TrendingDown} />
      </div>

      <Card className="mt-6">
        <CardHeader className="flex-row flex-wrap items-center justify-between gap-3">
          <div>
            <CardTitle>Produits à surveiller</CardTitle>
            <CardDescription>
              Estimation = stock disponible ÷ ventes quotidiennes moyennes sur {windowDays} jours. Affichée uniquement si au moins 2 unités ont été vendues.
            </CardDescription>
          </div>
          <div className="flex gap-1 text-xs">
            {[
              ["", "Tout"],
              ["out", "Ruptures"],
              ["low", "À réapprovisionner"],
            ].map(([key, label]) => (
              <Link key={key} href={key ? `/app/stocks?filtre=${key}` : "/app/stocks"} className={`rounded-md px-2.5 py-1.5 font-medium ${filter === key ? "bg-foreground text-white" : "text-muted-foreground hover:bg-muted"}`}>
                {label}
              </Link>
            ))}
          </div>
        </CardHeader>
        {shown.length === 0 ? (
          <EmptyState icon={Boxes} title={rows.length ? "Aucun produit dans cette catégorie" : "Aucun stock suivi"} description={rows.length ? undefined : "Activez le suivi des stocks dans Shopify sur vos variantes pour les voir ici."} />
        ) : (
          <Table>
            <THead>
              <TR>
                <TH>Produit</TH>
                <TH className="text-right">Disponible</TH>
                <TH className="hidden text-right sm:table-cell">Vendus ({windowDays} j)</TH>
                <TH className="hidden text-right md:table-cell">Couverture estimée</TH>
                <TH>État</TH>
              </TR>
            </THead>
            <TBody>
              {shown.slice(0, 200).map((r) => (
                <TR key={r.id}>
                  <TD>
                    <Link href={`/app/produits/${r.product!.id}`} className="font-medium hover:text-primary">
                      {r.product!.title}
                    </Link>
                    <p className="text-xs text-muted-foreground">{[r.title !== "Default Title" ? r.title : null, r.sku].filter(Boolean).join(" · ") || "—"}</p>
                  </TD>
                  <TD className="text-right font-medium tabular-nums">{formatNumber(r.inventory_quantity)}</TD>
                  <TD className="hidden text-right tabular-nums sm:table-cell">{formatNumber(r.units)}</TD>
                  <TD className="hidden text-right tabular-nums md:table-cell">
                    {r.risk.daysOfCover === null ? <span className="text-muted-foreground">—</span> : `${formatNumber(r.risk.daysOfCover)} j`}
                    {r.risk.daysOfCover !== null && r.risk.level !== "out" && <Badge variant="warning" className="ml-2 hidden lg:inline-flex">Estimation</Badge>}
                  </TD>
                  <TD>
                    <Badge variant={LEVELS[r.risk.level].variant}>{LEVELS[r.risk.level].label}</Badge>
                  </TD>
                </TR>
              ))}
            </TBody>
          </Table>
        )}
      </Card>
      <p className="mt-4 text-xs text-muted-foreground">ShopPilot ne modifie jamais vos quantités en stock. Le réapprovisionnement se fait dans Shopify ou chez votre fournisseur.</p>
    </>
  );
}
