import { describe, expect, it } from "vitest";
import { legacyId, mapGqlOrder, mapGqlProduct, mapRestOrder, mapRestProduct, money } from "@/lib/shopify/mappers";

const scope = { workspace_id: "ws", shop_id: "shop" };
const now = "2026-12-17T10:00:00.000Z";

describe("utilitaires", () => {
  it("extrait l'identifiant numérique d'un GID", () => {
    expect(legacyId("gid://shopify/LineItem/123456")).toBe(123456);
    expect(legacyId("987")).toBe(987);
    expect(legacyId(null)).toBeNull();
    expect(legacyId("gid://shopify/Product/abc")).toBeNull();
  });
  it("arrondit les montants au centime", () => {
    expect(money("19.999")).toBe(20);
    expect(money("")).toBeNull();
    expect(money("abc")).toBeNull();
  });
});

describe("produits", () => {
  it("convertit un produit GraphQL", () => {
    const { product, variants } = mapGqlProduct(
      {
        legacyResourceId: "42",
        title: "Tasse",
        handle: "tasse",
        status: "ACTIVE",
        vendor: "Atelier",
        productType: "",
        descriptionHtml: "<p>Belle tasse</p>",
        tags: ["céramique"],
        createdAt: now,
        updatedAt: now,
        seo: { title: null, description: "Tasse en céramique" },
        featuredMedia: { preview: { image: { url: "https://cdn.shopify.com/x.jpg" } } },
        priceRangeV2: { minVariantPrice: { amount: "12.0" }, maxVariantPrice: { amount: "15.5" } },
        totalInventory: 7,
        tracksInventory: true,
        variants: {
          nodes: [
            { legacyResourceId: "1", title: "Bleu", sku: "T-B", price: "12.00", inventoryQuantity: 3, inventoryItem: { legacyResourceId: "11", tracked: true } },
            { legacyResourceId: "2", title: "Rouge", sku: "", price: "15.50", inventoryQuantity: 4, inventoryItem: { legacyResourceId: "12", tracked: false } },
          ],
        },
      },
      scope,
      now,
    );
    expect(product).toMatchObject({ shopify_id: 42, status: "active", product_type: null, seo_title: null, price_min: 12, price_max: 15.5, total_inventory: 7, image_url: "https://cdn.shopify.com/x.jpg" });
    expect(variants[0]).toMatchObject({ shopify_id: 1, inventory_quantity: 3, tracks_inventory: true, inventory_item_id: 11 });
    expect(variants[1]).toMatchObject({ sku: null, inventory_quantity: null, tracks_inventory: false });
  });

  it("convertit un produit de webhook REST", () => {
    const { product, variants } = mapRestProduct(
      {
        id: 42,
        title: "Tasse",
        status: "draft",
        tags: "a, b ,",
        variants: [
          { id: 1, price: "10.00", inventory_quantity: 2, inventory_management: "shopify" },
          { id: 2, price: "14.00", inventory_quantity: 5, inventory_management: "shopify" },
        ],
      },
      scope,
      now,
    );
    expect(product).toMatchObject({ status: "draft", tags: ["a", "b"], price_min: 10, price_max: 14, total_inventory: 7, tracks_inventory: true });
    expect(variants).toHaveLength(2);
  });
});

describe("commandes", () => {
  it("convertit une commande GraphQL sans donnée personnelle", () => {
    const { order, lineItems } = mapGqlOrder(
      {
        legacyResourceId: "1001",
        name: "#1001",
        processedAt: now,
        currencyCode: "EUR",
        test: false,
        cancelledAt: null,
        displayFinancialStatus: "PAID",
        displayFulfillmentStatus: "UNFULFILLED",
        updatedAt: now,
        totalPriceSet: { shopMoney: { amount: "59.90" } },
        subtotalPriceSet: { shopMoney: { amount: "54.90" } },
        totalDiscountsSet: { shopMoney: { amount: "0.00" } },
        totalRefundedSet: { shopMoney: { amount: "10.00" } },
        lineItems: {
          nodes: [{ id: "gid://shopify/LineItem/5", quantity: 2, name: "Tasse - Bleu", product: { legacyResourceId: "42" }, variant: { legacyResourceId: "1" }, discountedTotalSet: { shopMoney: { amount: "24.00" } } }],
        },
      },
      scope,
      now,
    );
    expect(order).toMatchObject({ shopify_id: 1001, total_price: 59.9, total_refunded: 10, financial_status: "paid", line_items_count: 2 });
    expect(Object.keys(order)).not.toEqual(expect.arrayContaining(["email", "customer"]));
    expect(lineItems[0]).toMatchObject({ shopify_id: 5, product_shopify_id: 42, variant_shopify_id: 1, total: 24 });
  });

  it("calcule remboursements et remises depuis un webhook REST", () => {
    const { order, lineItems } = mapRestOrder(
      {
        id: 7,
        created_at: now,
        currency: "EUR",
        total_price: "50.00",
        line_items: [{ id: 9, product_id: 42, variant_id: 1, name: "Tasse", quantity: 3, price: "12.00", total_discount: "6.00" }],
        refunds: [{ transactions: [{ kind: "refund", status: "success", amount: "5.00" }, { kind: "refund", status: "failure", amount: "99.00" }] }],
      },
      scope,
      now,
    );
    expect(order.total_refunded).toBe(5);
    expect(order.processed_at).toBe(now);
    expect(lineItems[0].total).toBe(30);
  });
});
