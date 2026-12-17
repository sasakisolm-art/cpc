/** Requêtes Admin GraphQL (validées contre le schéma 2026-10). */

export const SHOP_INFO_QUERY = /* GraphQL */ `
  query ShopInfo {
    shop { name email currencyCode ianaTimezone myshopifyDomain plan { publicDisplayName } }
  }
`;

// Coût estimé : 25 produits × 30 variantes ≈ 800 points, sous la limite de 1 000 par requête.
export const PRODUCTS_PAGE_QUERY = /* GraphQL */ `
  query ProductsPage($cursor: String) {
    products(first: 25, after: $cursor) {
      pageInfo { hasNextPage endCursor }
      nodes {
        legacyResourceId title handle status vendor productType descriptionHtml tags createdAt updatedAt
        seo { title description }
        featuredMedia { preview { image { url } } }
        priceRangeV2 { minVariantPrice { amount } maxVariantPrice { amount } }
        totalInventory tracksInventory
        variants(first: 30) {
          pageInfo { hasNextPage }
          nodes { legacyResourceId title sku price inventoryQuantity inventoryItem { legacyResourceId tracked } }
        }
      }
    }
  }
`;

export const ORDERS_PAGE_QUERY = /* GraphQL */ `
  query OrdersPage($cursor: String, $q: String) {
    orders(first: 20, after: $cursor, query: $q, sortKey: PROCESSED_AT) {
      pageInfo { hasNextPage endCursor }
      nodes {
        legacyResourceId name processedAt currencyCode test cancelledAt displayFinancialStatus displayFulfillmentStatus updatedAt
        totalPriceSet { shopMoney { amount } }
        subtotalPriceSet { shopMoney { amount } }
        totalDiscountsSet { shopMoney { amount } }
        totalRefundedSet { shopMoney { amount } }
        lineItems(first: 30) {
          pageInfo { hasNextPage }
          nodes {
            id quantity name
            product { legacyResourceId }
            variant { legacyResourceId }
            discountedTotalSet { shopMoney { amount } }
          }
        }
      }
    }
  }
`;

export const WEBHOOK_CREATE_MUTATION = /* GraphQL */ `
  mutation WebhookCreate($topic: WebhookSubscriptionTopic!, $sub: WebhookSubscriptionInput!) {
    webhookSubscriptionCreate(topic: $topic, webhookSubscription: $sub) {
      webhookSubscription { id }
      userErrors { field message }
    }
  }
`;

export const PRODUCT_UPDATE_MUTATION = /* GraphQL */ `
  mutation ProductContentUpdate($product: ProductUpdateInput!) {
    productUpdate(product: $product) {
      product { id title descriptionHtml updatedAt seo { title description } }
      userErrors { field message }
    }
  }
`;

/** Sujets de webhooks enregistrés à l'installation. */
export const WEBHOOK_TOPICS = [
  "APP_UNINSTALLED",
  "ORDERS_CREATE",
  "ORDERS_UPDATED",
  "PRODUCTS_CREATE",
  "PRODUCTS_UPDATE",
  "PRODUCTS_DELETE",
] as const;
