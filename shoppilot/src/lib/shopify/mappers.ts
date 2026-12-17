/**
 * Conversion des données Shopify (GraphQL et webhooks REST) vers nos tables.
 * Fonctions pures, testées unitairement. Aucune donnée personnelle client
 * (nom, email, adresse) n'est conservée.
 */

export function legacyId(value: string | number | null | undefined): number | null {
  if (value === null || value === undefined || value === "") return null;
  if (typeof value === "number") return Number.isSafeInteger(value) ? value : null;
  const match = /(\d+)(?:\?.*)?$/.exec(value);
  if (!match) return null;
  const n = Number(match[1]);
  return Number.isSafeInteger(n) ? n : null;
}

export function money(value: string | number | null | undefined): number | null {
  if (value === null || value === undefined || value === "") return null;
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) ? Math.round(n * 100) / 100 : null;
}

interface Scope {
  workspace_id: string;
  shop_id: string;
}

// ---------------------------------------------------------------------------
// Produits
// ---------------------------------------------------------------------------

export interface GqlProduct {
  legacyResourceId: string;
  title: string;
  handle: string;
  status: string;
  vendor: string | null;
  productType: string | null;
  descriptionHtml: string | null;
  tags: string[];
  createdAt: string;
  updatedAt: string;
  seo: { title: string | null; description: string | null };
  featuredMedia: { preview: { image: { url: string } | null } | null } | null;
  priceRangeV2: { minVariantPrice: { amount: string }; maxVariantPrice: { amount: string } };
  totalInventory: number | null;
  tracksInventory: boolean;
  variants: {
    nodes: {
      legacyResourceId: string;
      title: string;
      sku: string | null;
      price: string;
      inventoryQuantity: number | null;
      inventoryItem: { legacyResourceId: string; tracked: boolean } | null;
    }[];
  };
}

export interface ProductRow extends Scope {
  shopify_id: number;
  title: string;
  handle: string | null;
  status: string;
  vendor: string | null;
  product_type: string | null;
  description_html: string | null;
  seo_title: string | null;
  seo_description: string | null;
  tags: string[];
  image_url: string | null;
  price_min: number | null;
  price_max: number | null;
  total_inventory: number | null;
  tracks_inventory: boolean;
  shopify_created_at: string | null;
  shopify_updated_at: string | null;
  synced_at: string;
}

export interface VariantRow extends Scope {
  shopify_id: number;
  title: string | null;
  sku: string | null;
  price: number | null;
  inventory_quantity: number | null;
  inventory_item_id: number | null;
  tracks_inventory: boolean;
  synced_at: string;
}

export function mapGqlProduct(p: GqlProduct, scope: Scope, now: string): { product: ProductRow; variants: VariantRow[] } {
  const shopifyId = legacyId(p.legacyResourceId);
  if (shopifyId === null) throw new Error(`Identifiant produit invalide : ${p.legacyResourceId}`);
  return {
    product: {
      ...scope,
      shopify_id: shopifyId,
      title: p.title,
      handle: p.handle,
      status: p.status.toLowerCase(),
      vendor: p.vendor || null,
      product_type: p.productType || null,
      description_html: p.descriptionHtml || null,
      seo_title: p.seo?.title || null,
      seo_description: p.seo?.description || null,
      tags: p.tags ?? [],
      image_url: p.featuredMedia?.preview?.image?.url ?? null,
      price_min: money(p.priceRangeV2?.minVariantPrice?.amount),
      price_max: money(p.priceRangeV2?.maxVariantPrice?.amount),
      total_inventory: p.tracksInventory ? p.totalInventory : null,
      tracks_inventory: p.tracksInventory,
      shopify_created_at: p.createdAt,
      shopify_updated_at: p.updatedAt,
      synced_at: now,
    },
    variants: p.variants.nodes.flatMap((v) => {
      const id = legacyId(v.legacyResourceId);
      if (id === null) return [];
      const tracked = Boolean(v.inventoryItem?.tracked);
      return [
        {
          ...scope,
          shopify_id: id,
          title: v.title,
          sku: v.sku || null,
          price: money(v.price),
          inventory_quantity: tracked ? v.inventoryQuantity : null,
          inventory_item_id: legacyId(v.inventoryItem?.legacyResourceId),
          tracks_inventory: tracked,
          synced_at: now,
        },
      ];
    }),
  };
}

/** Payload REST des webhooks products/create et products/update. */
export interface RestProduct {
  id: number;
  title: string;
  handle?: string;
  status?: string;
  vendor?: string | null;
  product_type?: string | null;
  body_html?: string | null;
  tags?: string;
  created_at?: string;
  updated_at?: string;
  image?: { src: string } | null;
  images?: { src: string }[];
  variants?: {
    id: number;
    title?: string;
    sku?: string | null;
    price?: string;
    inventory_quantity?: number | null;
    inventory_item_id?: number | null;
    inventory_management?: string | null;
  }[];
}

export function mapRestProduct(p: RestProduct, scope: Scope, now: string): { product: Omit<ProductRow, "seo_title" | "seo_description">; variants: VariantRow[] } {
  const variants = (p.variants ?? []).map((v) => {
    const tracked = Boolean(v.inventory_management);
    return {
      ...scope,
      shopify_id: v.id,
      title: v.title ?? null,
      sku: v.sku || null,
      price: money(v.price),
      inventory_quantity: tracked ? v.inventory_quantity ?? null : null,
      inventory_item_id: v.inventory_item_id ?? null,
      tracks_inventory: tracked,
      synced_at: now,
    };
  });
  const prices = variants.map((v) => v.price).filter((x): x is number => x !== null);
  const tracked = variants.filter((v) => v.tracks_inventory);
  return {
    product: {
      ...scope,
      shopify_id: p.id,
      title: p.title,
      handle: p.handle ?? null,
      status: (p.status ?? "active").toLowerCase(),
      vendor: p.vendor || null,
      product_type: p.product_type || null,
      description_html: p.body_html || null,
      tags: (p.tags ?? "")
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean),
      image_url: p.image?.src ?? p.images?.[0]?.src ?? null,
      price_min: prices.length ? Math.min(...prices) : null,
      price_max: prices.length ? Math.max(...prices) : null,
      total_inventory: tracked.length ? tracked.reduce((s, v) => s + (v.inventory_quantity ?? 0), 0) : null,
      tracks_inventory: tracked.length > 0,
      shopify_created_at: p.created_at ?? null,
      shopify_updated_at: p.updated_at ?? null,
      synced_at: now,
    },
    variants,
  };
}

// ---------------------------------------------------------------------------
// Commandes
// ---------------------------------------------------------------------------

interface MoneySet {
  shopMoney: { amount: string };
}

export interface GqlOrder {
  legacyResourceId: string;
  name: string;
  processedAt: string;
  currencyCode: string;
  test: boolean;
  cancelledAt: string | null;
  displayFinancialStatus: string | null;
  displayFulfillmentStatus: string | null;
  updatedAt: string;
  totalPriceSet: MoneySet;
  subtotalPriceSet: MoneySet | null;
  totalDiscountsSet: MoneySet | null;
  totalRefundedSet: MoneySet | null;
  lineItems: {
    nodes: {
      id: string;
      quantity: number;
      name: string;
      product: { legacyResourceId: string } | null;
      variant: { legacyResourceId: string } | null;
      discountedTotalSet: MoneySet;
    }[];
  };
}

export interface OrderRow extends Scope {
  shopify_id: number;
  name: string | null;
  processed_at: string;
  currency: string;
  total_price: number;
  subtotal_price: number | null;
  total_discounts: number | null;
  total_refunded: number;
  financial_status: string | null;
  fulfillment_status: string | null;
  cancelled_at: string | null;
  is_test: boolean;
  line_items_count: number;
  shopify_updated_at: string | null;
  synced_at: string;
}

export interface LineItemRow extends Scope {
  shopify_id: number;
  product_shopify_id: number | null;
  variant_shopify_id: number | null;
  title: string;
  quantity: number;
  total: number;
}

export function mapGqlOrder(o: GqlOrder, scope: Scope, now: string): { order: OrderRow; lineItems: LineItemRow[] } {
  const id = legacyId(o.legacyResourceId);
  if (id === null) throw new Error(`Identifiant commande invalide : ${o.legacyResourceId}`);
  const lineItems = o.lineItems.nodes.flatMap((li) => {
    const liId = legacyId(li.id);
    if (liId === null) return [];
    return [
      {
        ...scope,
        shopify_id: liId,
        product_shopify_id: legacyId(li.product?.legacyResourceId),
        variant_shopify_id: legacyId(li.variant?.legacyResourceId),
        title: li.name,
        quantity: li.quantity,
        total: money(li.discountedTotalSet?.shopMoney?.amount) ?? 0,
      },
    ];
  });
  return {
    order: {
      ...scope,
      shopify_id: id,
      name: o.name,
      processed_at: o.processedAt,
      currency: o.currencyCode,
      total_price: money(o.totalPriceSet?.shopMoney?.amount) ?? 0,
      subtotal_price: money(o.subtotalPriceSet?.shopMoney?.amount),
      total_discounts: money(o.totalDiscountsSet?.shopMoney?.amount),
      total_refunded: money(o.totalRefundedSet?.shopMoney?.amount) ?? 0,
      financial_status: o.displayFinancialStatus?.toLowerCase() ?? null,
      fulfillment_status: o.displayFulfillmentStatus?.toLowerCase() ?? null,
      cancelled_at: o.cancelledAt,
      is_test: o.test,
      line_items_count: lineItems.reduce((s, li) => s + li.quantity, 0),
      shopify_updated_at: o.updatedAt,
      synced_at: now,
    },
    lineItems,
  };
}

/** Payload REST des webhooks orders/create et orders/updated. */
export interface RestOrder {
  id: number;
  name?: string;
  processed_at?: string | null;
  created_at: string;
  updated_at?: string;
  currency: string;
  total_price: string;
  subtotal_price?: string;
  total_discounts?: string;
  financial_status?: string | null;
  fulfillment_status?: string | null;
  cancelled_at?: string | null;
  test?: boolean;
  line_items?: {
    id: number;
    product_id?: number | null;
    variant_id?: number | null;
    title?: string;
    name?: string;
    quantity: number;
    price: string;
    total_discount?: string;
  }[];
  refunds?: { transactions?: { kind?: string; status?: string; amount?: string }[] }[];
}

export function mapRestOrder(o: RestOrder, scope: Scope, now: string): { order: OrderRow; lineItems: LineItemRow[] } {
  const lineItems = (o.line_items ?? []).map((li) => ({
    ...scope,
    shopify_id: li.id,
    product_shopify_id: li.product_id ?? null,
    variant_shopify_id: li.variant_id ?? null,
    title: li.name || li.title || "Article",
    quantity: li.quantity,
    total: Math.round(((money(li.price) ?? 0) * li.quantity - (money(li.total_discount) ?? 0)) * 100) / 100,
  }));
  const refunded = (o.refunds ?? [])
    .flatMap((r) => r.transactions ?? [])
    .filter((t) => t.kind === "refund" && t.status === "success")
    .reduce((s, t) => s + (money(t.amount) ?? 0), 0);
  return {
    order: {
      ...scope,
      shopify_id: o.id,
      name: o.name ?? null,
      processed_at: o.processed_at || o.created_at,
      currency: o.currency,
      total_price: money(o.total_price) ?? 0,
      subtotal_price: money(o.subtotal_price),
      total_discounts: money(o.total_discounts),
      total_refunded: Math.round(refunded * 100) / 100,
      financial_status: o.financial_status ?? null,
      fulfillment_status: o.fulfillment_status ?? null,
      cancelled_at: o.cancelled_at ?? null,
      is_test: Boolean(o.test),
      line_items_count: lineItems.reduce((s, li) => s + li.quantity, 0),
      shopify_updated_at: o.updated_at ?? null,
      synced_at: now,
    },
    lineItems,
  };
}
