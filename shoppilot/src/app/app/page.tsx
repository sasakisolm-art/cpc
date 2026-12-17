import Link from "next/link";
import { ArrowRight, Package, Receipt, ShoppingBag, ShoppingCart, Wallet, Workflow } from "lucide-react";
import { RevenueChart, OrdersChart } from "@/components/app/charts";
import { InsightsCard } from "@/components/app/insights-card";
import { KpiCard } from "@/components/app/kpi-card";
import { NoShop } from "@/components/app/no-shop";
import { PageHeader } from "@/components/app/page-header";
import { PeriodFilter } from "@/components/app/period-filter";
import { ShopStatusAlerts } from "@/components/app/shop-status";
import { SyncButton } from "@/components/app/sync-button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, EmptyState } from "@/components/ui/misc";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { countProducts, loadSalesOverview } from "@/lib/queries";
import { getSessionContext } from "@/lib/session";
import { formatDateTime, formatMoney, formatNumber } from "@/lib/utils";

export const metadata = { title: "Vue d'ensemble" };

export default async function DashboardPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const ctx = await getSessionContext();

  if (!ctx.shop) {
    return (
      <>
        <PageHeader title={`Bonjour ${ctx.user.fullName.split(" ")[0]}`} description="Bienvenue sur ShopPilot AI." />
        <NoShop />
      </>
    );
  }

  const shop = ctx.shop;
  const [overview, productCount] = await Promise.all([
    loadSalesOverview(ctx.supabase, shop, { period: sp.periode, from: sp.du, to: sp.au }),
    countProducts(ctx.supabase, shop.id),
  ]);
  const { range, summary, top, insights, partial, syncedSince } = overview;
  const fmt = (n: number) => formatMoney(n, shop.currency);

  return (
    <>
      {sp.bienvenue && (
        <Alert variant="success" title="Votre espace est prêt" className="mb-6">
          Vos données Shopify sont synchronisées. Elles restent à jour automatiquement grâce aux webhooks.
        </Alert>
      )}
      <PageHeader
        title="Vue d'ensemble"
        description={
          <>
            {shop.name ?? shop.shop_domain} · {range.label}
            {shop.last_synced_at && <span className="hidden sm:inline"> · synchronisé le {formatDateTime(shop.last_synced_at)}</span>}
          </>
        }
        actions={
          <>
            <PeriodFilter active={range.period} from={sp.du} to={sp.au} />
            {shop.status === "active" && <SyncButton shopId={shop.id} size="sm" label="Actualiser" />}
          </>
        }
      />
      <ShopStatusAlerts shop={shop} partial={partial} syncedSince={syncedSince} />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label="Chiffre d'affaires" value={fmt(summary.current.revenue)} change={summary.change.revenue} hint="vs période préc." icon={Wallet} />
        <KpiCard label="Commandes" value={formatNumber(summary.current.orders)} change={summary.change.orders} hint="vs période préc." icon={Receipt} />
        <KpiCard label="Panier moyen" value={fmt(summary.current.aov)} change={summary.change.aov} hint="vs période préc." icon={ShoppingBag} />
        <KpiCard label="Produits" value={formatNumber(productCount)} hint="dans le catalogue" icon={Package} />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader className="flex-row items-start justify-between">
            <div>
              <CardTitle>Évolution du chiffre d'affaires</CardTitle>
              <CardDescription>Comparée à la période précédente (pointillés)</CardDescription>
            </div>
            <p className="text-right text-lg font-semibold tabular-nums">{fmt(summary.current.revenue)}</p>
          </CardHeader>
          <CardContent>
            <RevenueChart data={summary.series} currency={shop.currency} />
          </CardContent>
        </Card>
        <InsightsCard insights={insights} />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader className="flex-row items-center justify-between">
            <div>
              <CardTitle>Produits les plus vendus</CardTitle>
              <CardDescription>Classés par chiffre d'affaires sur la période</CardDescription>
            </div>
            <Link href="/app/analytics" className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline">
              Analytics <ArrowRight className="size-3.5" />
            </Link>
          </CardHeader>
          {top.length === 0 ? (
            <EmptyState icon={Package} title="Aucune vente sur la période" description="Les produits vendus apparaîtront ici dès les premières commandes." />
          ) : (
            <Table>
              <THead>
                <TR>
                  <TH>Produit</TH>
                  <TH className="text-right">Quantité</TH>
                  <TH className="text-right">CA</TH>
                  <TH className="hidden text-right sm:table-cell">Part</TH>
                </TR>
              </THead>
              <TBody>
                {top.slice(0, 6).map((p) => (
                  <TR key={`${p.productShopifyId}-${p.title}`}>
                    <TD className="max-w-[260px] truncate font-medium">{p.title}</TD>
                    <TD className="text-right tabular-nums">{formatNumber(p.quantity)}</TD>
                    <TD className="text-right tabular-nums">{fmt(p.revenue)}</TD>
                    <TD className="hidden text-right sm:table-cell">
                      <div className="ml-auto flex w-28 items-center gap-2">
                        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                          <div className="h-full rounded-full bg-primary" style={{ width: `${Math.min(100, p.share)}%` }} />
                        </div>
                        <span className="w-10 text-right text-xs tabular-nums text-muted-foreground">{p.share.toLocaleString("fr-FR")} %</span>
                      </div>
                    </TD>
                  </TR>
                ))}
              </TBody>
            </Table>
          )}
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Commandes par jour</CardTitle>
            <CardDescription>{formatNumber(summary.current.orders)} sur la période</CardDescription>
          </CardHeader>
          <CardContent>
            <OrdersChart data={summary.series} />
          </CardContent>
        </Card>
      </div>

      <div className="mt-6 grid gap-6 md:grid-cols-2">
        <Card className="p-5">
          <div className="flex items-start gap-4">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
              <ShoppingCart className="size-4" />
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <p className="font-medium">Paniers abandonnés</p>
                <Badge variant="neutral">Bientôt</Badge>
              </div>
              <p className="mt-1 text-sm text-muted-foreground">Le suivi des checkouts abandonnés exposés par Shopify sera affiché ici. Aucun chiffre n'est estimé en attendant.</p>
            </div>
          </div>
        </Card>
        <Card className="p-5">
          <div className="flex items-start gap-4">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
              <Workflow className="size-4" />
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <p className="font-medium">Automatisations</p>
                <Badge variant="neutral">Bientôt</Badge>
              </div>
              <p className="mt-1 text-sm text-muted-foreground">Les performances de vos automatisations apparaîtront ici lorsqu'elles seront actives.</p>
            </div>
          </div>
        </Card>
      </div>
    </>
  );
}
