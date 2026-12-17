import { describe, expect, it } from "vitest";
import { buildInsights, dayKey, percentChange, productPerformance, resolveRange, stockRisk, summarizeSales, type OrderLite } from "@/lib/analytics";

const TZ = "Europe/Paris";
const NOW = new Date("2026-12-17T10:00:00Z");

function order(id: string, iso: string, total: number, extra: Partial<OrderLite> = {}): OrderLite {
  return { id, processed_at: iso, total_price: total, total_refunded: 0, cancelled_at: null, is_test: false, ...extra };
}

describe("périodes", () => {
  it("7 jours = 7 jours courants + 7 jours précédents", () => {
    const r = resolveRange({ period: "7d" }, TZ, NOW);
    expect(r.days).toHaveLength(7);
    expect(r.days.at(-1)).toBe("2026-12-17");
    expect(r.previousDays).toEqual(["2026-12-04", "2026-12-05", "2026-12-06", "2026-12-07", "2026-12-08", "2026-12-09", "2026-12-10"]);
  });

  it("période par défaut : 30 jours", () => {
    expect(resolveRange({}, TZ, NOW).days).toHaveLength(30);
  });

  it("période personnalisée bornée à aujourd'hui et remise dans l'ordre", () => {
    const r = resolveRange({ period: "custom", from: "2026-12-20", to: "2026-12-15" }, TZ, NOW);
    expect(r.days).toEqual(["2026-12-15", "2026-12-16", "2026-12-17"]);
  });

  it("compte les jours dans le fuseau de la boutique", () => {
    // 23h30 UTC le 16 = 00h30 le 17 à Paris
    expect(dayKey("2026-12-16T23:30:00Z", TZ)).toBe("2026-12-17");
    expect(dayKey("2026-12-16T23:30:00Z", "America/New_York")).toBe("2026-12-16");
  });
});

describe("synthèse des ventes", () => {
  const range = resolveRange({ period: "7d" }, TZ, NOW);
  const orders = [
    order("a", "2026-12-16T10:00:00Z", 100),
    order("b", "2026-12-17T08:00:00Z", 50, { total_refunded: 20 }),
    order("c", "2026-12-15T08:00:00Z", 999, { cancelled_at: "2026-12-15T09:00:00Z" }),
    order("d", "2026-12-15T08:00:00Z", 999, { is_test: true }),
    order("e", "2026-12-05T08:00:00Z", 65),
    order("f", "2026-11-01T08:00:00Z", 500),
  ];
  const s = summarizeSales(orders, range, TZ);

  it("exclut annulations et commandes de test, déduit les remboursements", () => {
    expect(s.current).toEqual({ revenue: 130, orders: 2, aov: 65 });
    expect(s.previous).toEqual({ revenue: 65, orders: 1, aov: 65 });
    expect(s.currentOrderIds.sort()).toEqual(["a", "b"]);
  });

  it("calcule les variations", () => {
    expect(s.change.revenue).toBe(100);
    expect(s.change.orders).toBe(100);
    expect(s.change.aov).toBe(0);
  });

  it("produit une série quotidienne complète", () => {
    expect(s.series).toHaveLength(7);
    expect(s.series.at(-1)).toMatchObject({ day: "2026-12-17", revenue: 30, orders: 1 });
    expect(s.series[0].previousRevenue).toBe(0);
  });

  it("variation indéfinie quand la période précédente est vide", () => {
    expect(percentChange(10, 0)).toBeNull();
    expect(percentChange(0, 0)).toBe(0);
  });
});

describe("performance produits et insights", () => {
  it("agrège par produit et calcule la part", () => {
    const top = productPerformance([
      { product_shopify_id: 1, title: "A", quantity: 2, total: 30 },
      { product_shopify_id: 1, title: "A", quantity: 1, total: 15 },
      { product_shopify_id: 2, title: "B", quantity: 5, total: 55 },
      { product_shopify_id: null, title: "Pourboire", quantity: 1, total: 0 },
    ]);
    expect(top[0]).toMatchObject({ title: "B", revenue: 55, share: 55 });
    expect(top[1]).toMatchObject({ title: "A", quantity: 3, revenue: 45, share: 45 });
  });

  it("n'affirme rien sans données", () => {
    const range = resolveRange({ period: "7d" }, TZ, NOW);
    const s = summarizeSales([], range, TZ);
    const insights = buildInsights(s, [], (n) => `${n} €`, range.label);
    expect(insights).toHaveLength(1);
    expect(insights[0].text).toContain("Aucune commande");
  });

  it("formule une baisse avec les chiffres réels", () => {
    const range = resolveRange({ period: "7d" }, TZ, NOW);
    const s = summarizeSales([order("a", "2026-12-16T10:00:00Z", 88), order("b", "2026-12-05T10:00:00Z", 100)], range, TZ);
    const text = buildInsights(s, [], (n) => `${n} €`, range.label)[0].text;
    expect(text).toContain("diminué de 12 %");
    expect(text).toContain("88 €");
  });
});

describe("risque de rupture", () => {
  it.each([
    [null, 10, 30, 5, "unknown", null],
    [0, 10, 30, 5, "out", 0],
    [10, 1, 30, 5, "unknown", null],
    [3, 1, 30, 5, "low", null],
    [10, 60, 30, 5, "critical", 5],
    [30, 60, 30, 5, "low", 15],
    [100, 30, 30, 5, "ok", 100],
  ] as const)("stock %s, %s vendus en %s j (seuil %s) → %s", (available, sold, days, threshold, level, cover) => {
    expect(stockRisk(available, sold, days, threshold)).toEqual({ level, daysOfCover: cover });
  });
});
