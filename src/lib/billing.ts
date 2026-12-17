import "server-only";
import type Stripe from "stripe";
import { createAdminClient } from "@/lib/supabase/admin";
import { planForPriceId } from "@/lib/plans";
import { logActivity } from "@/lib/activity";

const ACTIVE = new Set(["active", "trialing", "past_due"]);

/** Synchronise l'abonnement Stripe vers l'entreprise (source de vérité = Stripe). */
export async function syncSubscription(sub: Stripe.Subscription) {
  const db = createAdminClient();
  const customerId = typeof sub.customer === "string" ? sub.customer : sub.customer.id;

  let orgId = sub.metadata?.organization_id as string | undefined;
  if (!orgId) {
    const { data } = await db.from("organizations").select("id").eq("stripe_customer_id", customerId).maybeSingle();
    orgId = data?.id;
  }
  if (!orgId) {
    console.warn("[stripe] abonnement sans entreprise associée", sub.id);
    return;
  }

  const item = sub.items.data[0];
  const priceId = item?.price?.id ?? null;
  const paidPlan = planForPriceId(priceId);
  const plan = ACTIVE.has(sub.status) && paidPlan ? paidPlan : "none";
  const periodEnd = item?.current_period_end ? new Date(item.current_period_end * 1000).toISOString() : null;

  const { error } = await db
    .from("organizations")
    .update({
      plan,
      stripe_customer_id: customerId,
      stripe_subscription_id: sub.status === "canceled" ? null : sub.id,
      stripe_price_id: priceId,
      subscription_status: sub.status,
      current_period_end: periodEnd,
      cancel_at_period_end: Boolean(sub.cancel_at_period_end || sub.cancel_at),
    })
    .eq("id", orgId);
  if (error) throw new Error(error.message);

  await logActivity(db, { organizationId: orgId, actorId: null, type: "billing.updated", payload: { plan, status: sub.status } });
}
