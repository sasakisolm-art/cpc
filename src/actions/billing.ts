"use server";
import { redirect } from "next/navigation";
import { getSessionContext, isAdmin } from "@/lib/session";
import { getStripe } from "@/lib/stripe";
import { priceIdForPlan, type PaidPlan } from "@/lib/plans";
import { syncSubscription } from "@/lib/billing";
import { createAdminClient } from "@/lib/supabase/admin";
import { publicEnv } from "@/lib/env";
import type { ActionResult } from "@/lib/types";

const PLANS: PaidPlan[] = ["starter", "pro", "business"];

async function ensureCustomer() {
  const { org, user } = await getSessionContext();
  if (org.stripe_customer_id) return org.stripe_customer_id;
  const stripe = getStripe();
  const customer = await stripe.customers.create({
    name: org.name,
    email: org.email || user.email || undefined,
    metadata: { organization_id: org.id },
  });
  await createAdminClient().from("organizations").update({ stripe_customer_id: customer.id }).eq("id", org.id);
  return customer.id;
}

export async function startCheckout(plan: PaidPlan): Promise<ActionResult> {
  if (!PLANS.includes(plan)) return { ok: false, error: "Offre inconnue." };
  const { org, role } = await getSessionContext();
  if (!isAdmin(role)) return { ok: false, error: "Seuls les administrateurs gèrent l'abonnement." };
  const price = priceIdForPlan(plan);
  if (!price || !process.env.STRIPE_SECRET_KEY) return { ok: false, error: "La facturation n'est pas encore configurée sur ce serveur." };
  if (org.stripe_subscription_id && org.plan !== "none") return changePlan(plan);

  let url: string | null = null;
  try {
    const stripe = getStripe();
    const customer = await ensureCustomer();
    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      customer,
      client_reference_id: org.id,
      line_items: [{ price, quantity: 1 }],
      allow_promotion_codes: true,
      billing_address_collection: "required",
      tax_id_collection: { enabled: true },
      customer_update: { name: "auto", address: "auto" },
      locale: "fr",
      subscription_data: { metadata: { organization_id: org.id } },
      metadata: { organization_id: org.id },
      success_url: `${publicEnv.appUrl}/app/abonnement?succes=1`,
      cancel_url: `${publicEnv.appUrl}/app/abonnement?annule=1`,
    });
    url = session.url;
  } catch (e) {
    console.error("[stripe checkout]", e);
    return { ok: false, error: "Impossible d'ouvrir le paiement. Réessayez." };
  }
  if (!url) return { ok: false, error: "Impossible d'ouvrir le paiement." };
  redirect(url);
}

/** Changement de formule immédiat (avec prorata) sur l'abonnement existant. */
export async function changePlan(plan: PaidPlan): Promise<ActionResult> {
  if (!PLANS.includes(plan)) return { ok: false, error: "Offre inconnue." };
  const { org, role } = await getSessionContext();
  if (!isAdmin(role)) return { ok: false, error: "Seuls les administrateurs gèrent l'abonnement." };
  const price = priceIdForPlan(plan);
  if (!price || !org.stripe_subscription_id) return { ok: false, error: "Aucun abonnement actif à modifier." };
  try {
    const stripe = getStripe();
    const sub = await stripe.subscriptions.retrieve(org.stripe_subscription_id);
    const item = sub.items.data[0];
    if (item.price.id === price) return { ok: false, error: "Vous êtes déjà sur cette offre." };
    const updated = await stripe.subscriptions.update(sub.id, {
      items: [{ id: item.id, price }],
      proration_behavior: "create_prorations",
      cancel_at_period_end: false,
    });
    await syncSubscription(updated);
  } catch (e) {
    console.error("[stripe change plan]", e);
    return { ok: false, error: "Le changement d'offre a échoué. Réessayez ou utilisez le portail de facturation." };
  }
  return { ok: true, message: "Votre offre a été modifiée." };
}

/** Portail client Stripe : factures, moyen de paiement, résiliation. */
export async function openBillingPortal(): Promise<ActionResult> {
  const { org, role } = await getSessionContext();
  if (!isAdmin(role)) return { ok: false, error: "Seuls les administrateurs gèrent l'abonnement." };
  if (!org.stripe_customer_id) return { ok: false, error: "Aucun compte de facturation pour l'instant." };
  let url: string;
  try {
    const session = await getStripe().billingPortal.sessions.create({ customer: org.stripe_customer_id, return_url: `${publicEnv.appUrl}/app/abonnement`, locale: "fr" });
    url = session.url;
  } catch (e) {
    console.error("[stripe portal]", e);
    return { ok: false, error: "Le portail de facturation n'est pas disponible (vérifiez sa configuration dans Stripe)." };
  }
  redirect(url);
}
