import { describe, expect, it } from "vitest";
import { buildDescriptionHtml, buildProductPrompt, productContentSchema } from "@/lib/ai/product-content";
import { getEntitlements, quotaWindowStart } from "@/lib/plans";

describe("droits par offre", () => {
  const now = new Date("2026-12-17T10:00:00Z");
  it("essai actif puis expiré", () => {
    expect(getEntitlements({ plan: "trial", plan_status: "trialing", trial_ends_at: "2026-12-20T00:00:00Z" }, now)).toMatchObject({ active: true, trialExpired: false });
    expect(getEntitlements({ plan: "trial", plan_status: "trialing", trial_ends_at: "2026-12-01T00:00:00Z" }, now)).toMatchObject({ active: false, trialExpired: true });
  });
  it("limites Business", () => {
    const e = getEntitlements({ plan: "business", plan_status: "active", trial_ends_at: now.toISOString() }, now);
    expect(e.limits.shops).toBe(5);
    expect(e.limits.aiGenerationsPerMonth).toBe(1000);
  });
  it("abonnement annulé = inactif", () => {
    expect(getEntitlements({ plan: "pro", plan_status: "canceled", trial_ends_at: now.toISOString() }, now).active).toBe(false);
  });
  it("le quota se compte depuis le 1er du mois", () => {
    expect(quotaWindowStart(now)).toBe("2026-12-01T00:00:00.000Z");
  });
});

describe("contenu produit", () => {
  it("échappe tout le HTML publié sur Shopify", () => {
    const html = buildDescriptionHtml({ description: "Ligne <script>alert(1)</script>\n\nSecond paragraphe & fin", benefits: ["Solide <b>"], features: [] });
    expect(html).not.toContain("<script>");
    expect(html).toContain("&lt;script&gt;");
    expect(html).toContain("<p>Second paragraphe &amp; fin</p>");
    expect(html).toContain("<li>Solide &lt;b&gt;</li>");
    expect(html).not.toContain("Caractéristiques");
  });

  it("impose les longueurs SEO", () => {
    const base = { title: "T", short_description: "", description: "", selling_points: [], features: [], benefits: [], meta_title: "x".repeat(70), meta_description: "y".repeat(160), keywords: [] };
    expect(productContentSchema.safeParse(base).success).toBe(true);
    expect(productContentSchema.safeParse({ ...base, meta_title: "x".repeat(71) }).success).toBe(false);
  });

  it("le prompt ne contient que les données du produit et la consigne de ne rien inventer", () => {
    const prompt = buildProductPrompt(
      { title: "Tasse", description: "350 ml", vendor: null, productType: null, tags: [], priceMin: 12, priceMax: 12, currency: "EUR", variants: [], seoTitle: null, seoDescription: null },
      "premium",
      "en",
    );
    expect(prompt).toContain("Anglais");
    expect(prompt).toContain("12 EUR");
    expect(prompt).toContain("seule source de vérité");
  });
});
