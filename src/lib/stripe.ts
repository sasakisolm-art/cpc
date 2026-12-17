import "server-only";
import Stripe from "stripe";

let instance: Stripe | null = null;

export function getStripe() {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) throw new Error("Stripe n'est pas configuré (STRIPE_SECRET_KEY manquante).");
  if (!instance) instance = new Stripe(key, { typescript: true });
  return instance;
}
