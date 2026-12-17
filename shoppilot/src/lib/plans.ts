/**
 * Offres ShopPilot AI et droits associés.
 * Les quotas IA servent à maîtriser les coûts : ils sont vérifiés côté serveur
 * avant chaque génération.
 */
export type PlanId = "trial" | "starter" | "pro" | "business";

export interface PlanDefinition {
  id: Exclude<PlanId, "trial">;
  name: string;
  priceMonthly: number;
  tagline: string;
  features: string[];
  limits: PlanLimits;
  highlighted?: boolean;
}

export interface PlanLimits {
  shops: number;
  aiGenerationsPerMonth: number;
  advancedAi: boolean;
  automations: boolean;
  recommendations: boolean;
  advancedAnalytics: boolean;
  prioritySupport: boolean;
}

export const PLANS: PlanDefinition[] = [
  {
    id: "starter",
    name: "Starter",
    priceMonthly: 19,
    tagline: "Pour lancer l'optimisation de votre boutique.",
    features: ["1 boutique Shopify", "Dashboard et analytics de base", "30 fiches produits IA par mois", "Suivi des stocks"],
    limits: { shops: 1, aiGenerationsPerMonth: 30, advancedAi: false, automations: false, recommendations: false, advancedAnalytics: false, prioritySupport: false },
  },
  {
    id: "pro",
    name: "Pro",
    priceMonthly: 49,
    tagline: "Pour les boutiques qui veulent accélérer.",
    features: ["Tout Starter", "Génération IA avancée (200 / mois)", "Automatisations", "Recommandations IA", "Analytics avancées"],
    limits: { shops: 1, aiGenerationsPerMonth: 200, advancedAi: true, automations: true, recommendations: true, advancedAnalytics: true, prioritySupport: false },
    highlighted: true,
  },
  {
    id: "business",
    name: "Business",
    priceMonthly: 99,
    tagline: "Pour piloter plusieurs boutiques.",
    features: ["Tout Pro", "Jusqu'à 5 boutiques", "Automatisations avancées", "1 000 générations IA / mois", "Support prioritaire"],
    limits: { shops: 5, aiGenerationsPerMonth: 1000, advancedAi: true, automations: true, recommendations: true, advancedAnalytics: true, prioritySupport: true },
  },
];

/** Période d'essai : limites de l'offre Starter, sans engagement. */
export const TRIAL_LIMITS: PlanLimits = { ...PLANS[0].limits, aiGenerationsPerMonth: 15 };

export function planLabel(plan: PlanId) {
  return plan === "trial" ? "Essai gratuit" : PLANS.find((p) => p.id === plan)?.name ?? plan;
}

export interface WorkspacePlanInfo {
  plan: PlanId;
  plan_status: "trialing" | "active" | "past_due" | "canceled";
  trial_ends_at: string;
}

export interface Entitlements {
  plan: PlanId;
  active: boolean;
  trialExpired: boolean;
  limits: PlanLimits;
}

export function getEntitlements(ws: WorkspacePlanInfo, now: Date = new Date()): Entitlements {
  if (ws.plan === "trial") {
    const trialExpired = new Date(ws.trial_ends_at).getTime() < now.getTime();
    return { plan: "trial", active: !trialExpired, trialExpired, limits: TRIAL_LIMITS };
  }
  const def = PLANS.find((p) => p.id === ws.plan) ?? PLANS[0];
  const active = ws.plan_status === "active" || ws.plan_status === "trialing";
  return { plan: ws.plan, active, trialExpired: false, limits: def.limits };
}

/** Début du mois courant (UTC) : fenêtre du quota de générations. */
export function quotaWindowStart(now: Date = new Date()) {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)).toISOString();
}
