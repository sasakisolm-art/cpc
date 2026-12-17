import { Database, Receipt, ShoppingBag, Wallet } from "lucide-react";
import { OrdersChart, ProductBarChart, RevenueChart } from "@/components/app/charts";
import { KpiCard } from "@/components/app/kpi-card";
import { NoShop } from "@/components/app/no-shop";
import { PageHeader } from "@/components/app/page-header";
import { PeriodFilter } from "@/components/app/period-filter";
import { ShopStatusAlerts } from "@/components/app/shop-status";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/misc";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { loadSalesOverview } from "@/lib/queries";
import { getSessionContext } from "@/lib/session";
import { formatMoney, formatNumber, formatPercent } from "@/lib/utils";

export const metadata = { title: "Analytics" };

export default async function AnalyticsPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const ctx = await getSessionContext();
  if (!ctx.shop) {
    return (
      <>
        <PageHeader title="Analytics" description="Vos indicateurs de vente détaillés." />
        <NoShop />
      </>
    );
  }
  const shop = ctx.shop;
  const { range, summary, top, partial, syncedSince } = await loadSalesOverview(ctx.supabase, shop, { period: sp.periode, from: sp.du, to: sp.au });
  const fmt = (n: number) => formatMoney(n, shop.currency);

  return (
    <>
      <PageHeader title="Analytics" description={`${shop.name ?? shop.shop_domain} · ${range.label}`} actions={<PeriodFilter active={range.period} from={sp.du} to={sp.au} />} />
      <ShopStatusAlerts shop={shop} partial={partial} syncedSince={syncedSince} />

      <div className="mb-4 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
        <Badge variant="success">
          <Database className="size-3" /> Données Shopify
        </Badge>
        Tous les chiffres de cette page proviennent directement de vos commandes synchronisées. Aucune estimation ni attribution n'est appliquée.
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <KpiCard label="Chiffre d'affaires net" value={fmt(summary.current.revenue)} change={summary.change.revenue} hint={`préc. : ${fmt(summary.previous.revenue)}`} icon={Wallet} />
        <KpiCard label="Commandes" value={formatNumber(summary.current.orders)} change={summary.change.orders} hint={`préc. : ${formatNumber(summary.previous.orders)}`} icon={Receipt} />
        <KpiCard label="Panier moyen" value={fmt(summary.current.aov)} change={summary.change.aov} hint={`préc. : ${fmt(summary.previous.aov)}`} icon={ShoppingBag} />
      </div>

      <Card className="mt-6">
        <CardHeader>
          <CardTitle>Chiffre d'affaires par jour</CardTitle>
          <CardDescription>Période courante et période précédente de même durée</CardDescription>
        </CardHeader>
        <CardContent>
          <RevenueChart data={summary.series} currency={shop.currency} />
        </CardContent>
      </Card>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Commandes par jour</CardTitle>
          </CardHeader>
          <CardContent>
            <OrdersChart data={summary.series} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Répartition des ventes</CardTitle>
            <CardDescription>Top 10 des produits par chiffre d'affaires</CardDescription>
          </CardHeader>
          <CardContent>
            {top.length ? <ProductBarChart data={top} currency={shop.currency} /> : <EmptyState icon={ShoppingBag} title="Aucune vente sur la période" className="py-8" />}
          </CardContent>
        </Card>
      </div>

      <Card className="mt-6">
        <CardHeader>
          <CardTitle>Performance des produits</CardTitle>
          <CardDescription>Lignes de commande de la période (remises déduites, hors annulations et commandes de test)</CardDescription>
        </CardHeader>
        {top.length === 0 ? (
          <EmptyState icon={ShoppingBag} title="Aucune donnée" description="Aucune commande sur cette période." />
        ) : (
          <Table>
            <THead>
              <TR>
                <TH>#</TH>
                <TH>Produit</TH>
                <TH className="text-right">Unités</TH>
                <TH className="text-right">Chiffre d'affaires</TH>
                <TH className="text-right">Part</TH>
              </TR>
            </THead>
            <TBody>
              {top.map((p, i) => (
                <TR key={`${p.productShopifyId}-${p.title}`}>
                  <TD className="w-10 text-muted-foreground tabular-nums">{i + 1}</TD>
                  <TD className="font-medium">{p.title}</TD>
                  <TD className="text-right tabular-nums">{formatNumber(p.quantity)}</TD>
                  <TD className="text-right tabular-nums">{fmt(p.revenue)}</TD>
                  <TD className="text-right tabular-nums text-muted-foreground">{formatPercent(p.share).replace("+", "")}</TD>
                </TR>
              ))}
            </TBody>
          </Table>
        )}
      </Card>

      <Card className="mt-6 p-5">
        <p className="text-sm font-medium">Légende des sources</p>
        <div className="mt-3 flex flex-wrap gap-2 text-xs">
          <Badge variant="success">Données Shopify</Badge>
          <Badge variant="warning">Estimations</Badge>
          <Badge variant="default">Recommandations IA</Badge>
          <Badge variant="neutral">Revenus attribués aux automatisations</Badge>
        </div>
        <p className="mt-3 text-xs text-muted-foreground">
          Chaque indicateur est étiqueté selon sa source. Les estimations, recommandations et revenus attribués apparaîtront avec les modules correspondants, toujours séparés des données Shopify.
        </p>
      </Card>
    </>
  );
}
