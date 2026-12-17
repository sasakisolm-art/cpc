#!/usr/bin/env node
/**
 * Crée (une seule fois) les produits et prix Relance Pro dans Stripe — à lancer en mode test :
 *   STRIPE_SECRET_KEY=sk_test_... npm run stripe:setup
 * Affiche les variables STRIPE_PRICE_* à copier dans .env.local / Vercel.
 * Idempotent : réutilise les prix existants grâce à leur lookup_key.
 */
import Stripe from "stripe";

const key = process.env.STRIPE_SECRET_KEY;
if (!key) {
  console.error("STRIPE_SECRET_KEY manquante");
  process.exit(1);
}
if (!key.startsWith("sk_test_")) console.warn("⚠️  Clé de production détectée : vérifiez que c'est bien voulu.");
const stripe = new Stripe(key);

const PLANS = [
  { id: "starter", name: "Relance Pro — Starter", amount: 1900 },
  { id: "pro", name: "Relance Pro — Pro", amount: 3900 },
  { id: "business", name: "Relance Pro — Business", amount: 7900 },
];

for (const p of PLANS) {
  const lookup = `relance_pro_${p.id}_monthly`;
  const existing = await stripe.prices.list({ lookup_keys: [lookup], limit: 1 });
  let price = existing.data[0];
  if (!price) {
    const product = await stripe.products.create({ name: p.name, metadata: { plan: p.id } });
    price = await stripe.prices.create({
      product: product.id,
      currency: "eur",
      unit_amount: p.amount,
      recurring: { interval: "month" },
      tax_behavior: "exclusive",
      lookup_key: lookup,
      metadata: { plan: p.id },
    });
  }
  console.log(`STRIPE_PRICE_${p.id.toUpperCase()}=${price.id}`);
}
console.log("\nPensez à activer le portail client : https://dashboard.stripe.com/test/settings/billing/portal");
