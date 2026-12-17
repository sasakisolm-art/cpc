import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { buildInsights, productPerformance, resolveRange, summarizeSales, type LineLite, type OrderLite } from "@/lib/analytics";
import type { Shop } from "@/lib/types";
import { formatMoney } from "@/lib/utils";

const PAGE = 1000;

/** Lit toutes les lignes d'une requête paginée (limite Supabase de 1 000 lignes par appel). */
async function fetchAll<T>(build: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: { message: string } | null }>, max = 50_000) {
  const out: T[] = [];
  for (let from = 0; from < max; from += PAGE) {
    const { data, error } = await build(from, from + PAGE - 1);
    if (error) throw new Error(error.message);
    out.push(...(data ?? []));
    if (!data || data.length < PAGE) break;
  }
  return out;
}

export async function loadOrders(supabase: SupabaseClient, shopId: string, fromIso: string) {
  return fetchAll<OrderLite>((from, to) =>
    supabase
      .from("orders")
      .select("id, processed_at, total_price, total_refunded, cancelled_at, is_test")
      .eq("shop_id", shopId)
      .gte("processed_at", fromIso)
      .order("processed_at", { ascending: true })
      .range(from, to),
  );
}

export async function loadLineItems(supabase: SupabaseClient, orderIds: string[]) {
  const out: LineLite[] = [];
  for (let i = 0; i < orderIds.length; i += 200) {
    const chunk = orderIds.slice(i, i + 200);
    const rows = await fetchAll<LineLite>((from, to) =>
      supabase.from("order_line_items").select("product_shopify_id, title, quantity, total").in("order_id", chunk).range(from, to),
    );
    out.push(...rows);
  }
  return out;
}

export async function loadSalesOverview(supabase: SupabaseClient, shop: Shop, params: { period?: string | null; from?: string | null; to?: string | null }) {
  const range = resolveRange(params, shop.timezone);
  const orders = await loadOrders(supabase, shop.id, range.queryFrom);
  const summary = summarizeSales(orders, range, shop.timezone);
  const lines = await loadLineItems(supabase, summary.currentOrderIds);
  const top = productPerformance(lines, 10);
  const fmt = (n: number) => formatMoney(n, shop.currency);
  const insights = buildInsights(summary, top, fmt, range.label);

  // Données incomplètes si la période demande des commandes antérieures à la synchronisation.
  const syncedSince = shop.orders_synced_since ? shop.orders_synced_since.slice(0, 10) : null;
  const partial = Boolean(syncedSince && range.previousDays[0] < syncedSince);
  return { range, summary, top, insights, partial, syncedSince };
}

export async function countProducts(supabase: SupabaseClient, shopId: string) {
  const { count } = await supabase.from("products").select("id", { count: "exact", head: true }).eq("shop_id", shopId);
  return count ?? 0;
}
