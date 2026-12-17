/**
 * Calcul des indicateurs à partir des commandes réellement synchronisées.
 * Fonctions pures (testées) : aucune donnée n'est inventée ou extrapolée.
 *
 * Définitions :
 *  - Chiffre d'affaires = total des commandes − remboursements, hors commandes annulées et de test.
 *  - Panier moyen = chiffre d'affaires / nombre de commandes.
 *  - Les jours sont comptés dans le fuseau horaire de la boutique.
 */

export type PeriodKey = "today" | "7d" | "30d" | "90d" | "custom";

export const PERIODS: { key: Exclude<PeriodKey, "custom">; label: string; short: string; days: number }[] = [
  { key: "today", label: "Aujourd'hui", short: "Auj.", days: 1 },
  { key: "7d", label: "7 jours", short: "7 j", days: 7 },
  { key: "30d", label: "30 jours", short: "30 j", days: 30 },
  { key: "90d", label: "90 jours", short: "90 j", days: 90 },
];

export interface OrderLite {
  id: string;
  processed_at: string;
  total_price: number | string;
  total_refunded: number | string | null;
  cancelled_at: string | null;
  is_test: boolean;
}

export interface DateRange {
  period: PeriodKey;
  label: string;
  /** Jours de la période courante (YYYY-MM-DD, fuseau boutique). */
  days: string[];
  /** Jours de la période précédente de même durée. */
  previousDays: string[];
  /** Borne basse (UTC, large) pour interroger la base. */
  queryFrom: string;
}

const DAY_MS = 86_400_000;

export function dayKey(iso: string | Date, timeZone: string) {
  const d = typeof iso === "string" ? new Date(iso) : iso;
  return new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
}

function shiftKey(key: string, deltaDays: number) {
  const t = Date.UTC(+key.slice(0, 4), +key.slice(5, 7) - 1, +key.slice(8, 10)) + deltaDays * DAY_MS;
  return new Date(t).toISOString().slice(0, 10);
}

function keysBetween(from: string, to: string) {
  const out: string[] = [];
  for (let k = from; k <= to && out.length < 400; k = shiftKey(k, 1)) out.push(k);
  return out;
}

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function resolveRange(
  input: { period?: string | null; from?: string | null; to?: string | null },
  timeZone: string,
  now: Date = new Date(),
): DateRange {
  const today = dayKey(now, timeZone);
  let period: PeriodKey = (["today", "7d", "30d", "90d", "custom"] as const).find((p) => p === input.period) ?? "30d";
  let days: string[];
  let label: string;

  if (period === "custom" && input.from && input.to && DATE_RE.test(input.from) && DATE_RE.test(input.to)) {
    const from = input.from <= input.to ? input.from : input.to;
    const to = (input.from <= input.to ? input.to : input.from) > today ? today : input.from <= input.to ? input.to : input.from;
    days = keysBetween(from, to).slice(0, 366);
    label = `Du ${formatKey(days[0])} au ${formatKey(days[days.length - 1])}`;
  } else {
    if (period === "custom") period = "30d";
    const def = PERIODS.find((p) => p.key === period)!;
    days = keysBetween(shiftKey(today, -(def.days - 1)), today);
    label = def.key === "today" ? "Aujourd'hui" : `${def.days} derniers jours`;
  }
  if (!days.length) days = [today];

  const previousDays = keysBetween(shiftKey(days[0], -days.length), shiftKey(days[0], -1));
  // Marge d'un jour de chaque côté pour couvrir tous les fuseaux horaires.
  const queryFrom = new Date(Date.UTC(+previousDays[0].slice(0, 4), +previousDays[0].slice(5, 7) - 1, +previousDays[0].slice(8, 10)) - DAY_MS).toISOString();
  return { period, label, days, previousDays, queryFrom };
}

export function formatKey(key: string) {
  return new Intl.DateTimeFormat("fr-FR", { day: "2-digit", month: "short", timeZone: "UTC" }).format(new Date(`${key}T12:00:00Z`));
}

const num = (v: number | string | null | undefined) => {
  const n = typeof v === "string" ? Number(v) : v ?? 0;
  return Number.isFinite(n) ? n : 0;
};

export function countsTowardRevenue(o: OrderLite) {
  return !o.cancelled_at && !o.is_test;
}

export function netRevenue(o: OrderLite) {
  return Math.max(0, num(o.total_price) - num(o.total_refunded));
}

export interface PeriodTotals {
  revenue: number;
  orders: number;
  aov: number;
}

export interface SalesSummary {
  current: PeriodTotals;
  previous: PeriodTotals;
  change: { revenue: number | null; orders: number | null; aov: number | null };
  series: { day: string; label: string; revenue: number; orders: number; previousRevenue: number }[];
  currentOrderIds: string[];
}

function totals(orders: OrderLite[]): PeriodTotals {
  const revenue = round2(orders.reduce((s, o) => s + netRevenue(o), 0));
  const count = orders.length;
  return { revenue, orders: count, aov: count ? round2(revenue / count) : 0 };
}

export function percentChange(current: number, previous: number): number | null {
  if (previous === 0) return current === 0 ? 0 : null;
  return round1(((current - previous) / previous) * 100);
}

export function summarizeSales(orders: OrderLite[], range: DateRange, timeZone: string): SalesSummary {
  const currentSet = new Set(range.days);
  const previousSet = new Set(range.previousDays);
  const byDay = new Map<string, { revenue: number; orders: number }>();
  const current: OrderLite[] = [];
  const previous: OrderLite[] = [];

  for (const o of orders) {
    if (!countsTowardRevenue(o)) continue;
    const key = dayKey(o.processed_at, timeZone);
    if (currentSet.has(key)) current.push(o);
    else if (previousSet.has(key)) previous.push(o);
    else continue;
    const bucket = byDay.get(key) ?? { revenue: 0, orders: 0 };
    bucket.revenue += netRevenue(o);
    bucket.orders += 1;
    byDay.set(key, bucket);
  }

  const cur = totals(current);
  const prev = totals(previous);
  return {
    current: cur,
    previous: prev,
    change: {
      revenue: percentChange(cur.revenue, prev.revenue),
      orders: percentChange(cur.orders, prev.orders),
      aov: percentChange(cur.aov, prev.aov),
    },
    series: range.days.map((day, i) => ({
      day,
      label: formatKey(day),
      revenue: round2(byDay.get(day)?.revenue ?? 0),
      orders: byDay.get(day)?.orders ?? 0,
      previousRevenue: round2(byDay.get(range.previousDays[i])?.revenue ?? 0),
    })),
    currentOrderIds: current.map((o) => o.id),
  };
}

export interface LineLite {
  product_shopify_id: number | string | null;
  title: string;
  quantity: number;
  total: number | string;
}

export interface ProductPerformance {
  productShopifyId: number | null;
  title: string;
  quantity: number;
  revenue: number;
  share: number;
}

export function productPerformance(lines: LineLite[], limit = 10): ProductPerformance[] {
  const map = new Map<string, ProductPerformance>();
  let total = 0;
  for (const l of lines) {
    const id = l.product_shopify_id === null ? null : Number(l.product_shopify_id);
    const key = id === null ? `title:${l.title}` : String(id);
    const entry = map.get(key) ?? { productShopifyId: id, title: l.title, quantity: 0, revenue: 0, share: 0 };
    entry.quantity += l.quantity;
    entry.revenue += num(l.total);
    total += num(l.total);
    map.set(key, entry);
  }
  return [...map.values()]
    .map((e) => ({ ...e, revenue: round2(e.revenue), share: total ? round1((e.revenue / total) * 100) : 0 }))
    .sort((a, b) => b.revenue - a.revenue || b.quantity - a.quantity)
    .slice(0, limit);
}

export interface Insight {
  tone: "positive" | "negative" | "neutral";
  text: string;
}

/**
 * Constats calculés uniquement à partir des chiffres réels.
 * Aucune cause n'est affirmée sans donnée pour l'appuyer.
 */
export function buildInsights(summary: SalesSummary, top: ProductPerformance[], fmt: (n: number) => string, periodLabel: string): Insight[] {
  const out: Insight[] = [];
  const { current, previous, change } = summary;

  if (current.orders === 0 && previous.orders === 0) {
    return [{ tone: "neutral", text: `Aucune commande enregistrée sur la période (${periodLabel.toLowerCase()}) ni sur la période précédente.` }];
  }

  if (change.revenue !== null && change.revenue !== 0) {
    out.push({
      tone: change.revenue > 0 ? "positive" : "negative",
      text: `Votre chiffre d'affaires a ${change.revenue > 0 ? "augmenté" : "diminué"} de ${Math.abs(change.revenue).toLocaleString("fr-FR")} % (${fmt(current.revenue)} contre ${fmt(previous.revenue)} sur la période précédente).`,
    });
  } else if (change.revenue === null) {
    out.push({ tone: "positive", text: `${fmt(current.revenue)} de chiffre d'affaires, contre aucune vente sur la période précédente.` });
  }

  if (change.aov !== null && Math.abs(change.aov) >= 5 && previous.orders > 0 && current.orders > 0) {
    out.push({
      tone: change.aov > 0 ? "positive" : "negative",
      text: `Le panier moyen ${change.aov > 0 ? "progresse" : "recule"} de ${Math.abs(change.aov).toLocaleString("fr-FR")} % (${fmt(current.aov)}).`,
    });
  }

  if (top[0] && top[0].share >= 30 && current.orders >= 3) {
    out.push({
      tone: "neutral",
      text: `« ${top[0].title} » représente ${top[0].share.toLocaleString("fr-FR")} % des ventes de la période : une forte dépendance à un seul produit.`,
    });
  }

  const best = [...summary.series].sort((a, b) => b.revenue - a.revenue)[0];
  if (best && best.revenue > 0 && summary.series.length > 1) {
    out.push({ tone: "neutral", text: `Meilleure journée : ${best.label}, avec ${fmt(best.revenue)} sur ${best.orders} commande${best.orders > 1 ? "s" : ""}.` });
  }
  return out;
}

export interface StockRisk {
  daysOfCover: number | null;
  level: "out" | "critical" | "low" | "ok" | "unknown";
}

/**
 * Estimation du risque de rupture : stock disponible / ventes quotidiennes moyennes
 * sur la fenêtre observée. Renvoie « unknown » si les ventes sont insuffisantes.
 */
export function stockRisk(available: number | null, unitsSold: number, windowDays: number, threshold: number): StockRisk {
  if (available === null) return { daysOfCover: null, level: "unknown" };
  if (available <= 0) return { daysOfCover: 0, level: "out" };
  if (unitsSold < 2 || windowDays <= 0) return { daysOfCover: null, level: available <= threshold ? "low" : "unknown" };
  const perDay = unitsSold / windowDays;
  const cover = Math.floor(available / perDay);
  if (cover <= 7) return { daysOfCover: cover, level: "critical" };
  if (cover <= 21 || available <= threshold) return { daysOfCover: cover, level: "low" };
  return { daysOfCover: cover, level: "ok" };
}

function round2(n: number) {
  return Math.round(n * 100) / 100;
}
function round1(n: number) {
  return Math.round(n * 10) / 10;
}
