import type { Organization, PlanTier } from "@/lib/types";

export type PaidPlan = "starter" | "pro" | "business";

export interface PlanDefinition {
  id: PaidPlan;
  name: string;
  price: number;
  tagline: string;
  features: string[];
  highlighted?: boolean;
}

export const PLANS: PlanDefinition[] = [
  {
    id: "starter",
    name: "Starter",
    price: 19,
    tagline: "Pour démarrer et ne plus oublier un devis.",
    features: ["Jusqu'à 30 devis par mois", "Gestion des clients", "Relances manuelles", "Modèles de messages", "Tableau de bord"],
  },
  {
    id: "pro",
    name: "Pro",
    price: 39,
    tagline: "L'automatisation complète des relances.",
    highlighted: true,
    features: [
      "Devis illimités (usage raisonnable)",
      "Relances automatiques",
      "Génération de messages par IA",
      "Statistiques avancées",
      "Historique complet",
    ],
  },
  {
    id: "business",
    name: "Business",
    price: 79,
    tagline: "Pour les équipes et les groupes.",
    features: ["Toutes les fonctionnalités Pro", "Plusieurs utilisateurs", "Gestion multi-entreprises", "Intégrations avancées", "Support prioritaire"],
  },
];

export const COMPARISON: { label: string; values: Record<PaidPlan, string | boolean> }[] = [
  { label: "Devis par mois", values: { starter: "30", pro: "Illimités*", business: "Illimités*" } },
  { label: "Gestion des clients", values: { starter: true, pro: true, business: true } },
  { label: "Relances manuelles", values: { starter: true, pro: true, business: true } },
  { label: "Modèles de messages", values: { starter: true, pro: true, business: true } },
  { label: "Tableau de bord", values: { starter: true, pro: true, business: true } },
  { label: "Relances automatiques", values: { starter: false, pro: true, business: true } },
  { label: "Messages générés par IA", values: { starter: false, pro: true, business: true } },
  { label: "Statistiques avancées", values: { starter: false, pro: true, business: true } },
  { label: "Historique complet", values: { starter: "90 jours", pro: true, business: true } },
  { label: "Utilisateurs", values: { starter: "1", pro: "1", business: "Jusqu'à 10" } },
  { label: "Multi-entreprises", values: { starter: false, pro: false, business: true } },
  { label: "Support prioritaire", values: { starter: false, pro: false, business: true } },
];

export interface Entitlements {
  /** Plan effectif après prise en compte de la fin d'essai. */
  plan: PlanTier;
  label: string;
  active: boolean;
  quotesPerMonth: number | null;
  automation: boolean;
  ai: boolean;
  advancedStats: boolean;
  historyDays: number | null;
  maxMembers: number;
  multiOrg: boolean;
  trialDaysLeft: number | null;
}

const FAIR_USE_QUOTES = 1000;

export function getEntitlements(org: Pick<Organization, "plan" | "trial_ends_at">, now = new Date()): Entitlements {
  let plan = org.plan;
  let trialDaysLeft: number | null = null;
  if (plan === "trial") {
    const end = org.trial_ends_at ? new Date(org.trial_ends_at) : null;
    if (!end || end.getTime() <= now.getTime()) plan = "none";
    else trialDaysLeft = Math.max(0, Math.ceil((end.getTime() - now.getTime()) / 86_400_000));
  }
  switch (plan) {
    case "trial":
      return { plan, label: "Essai gratuit", active: true, quotesPerMonth: FAIR_USE_QUOTES, automation: true, ai: true, advancedStats: true, historyDays: null, maxMembers: 1, multiOrg: false, trialDaysLeft };
    case "starter":
      return { plan, label: "Starter", active: true, quotesPerMonth: 30, automation: false, ai: false, advancedStats: false, historyDays: 90, maxMembers: 1, multiOrg: false, trialDaysLeft };
    case "pro":
      return { plan, label: "Pro", active: true, quotesPerMonth: FAIR_USE_QUOTES, automation: true, ai: true, advancedStats: true, historyDays: null, maxMembers: 1, multiOrg: false, trialDaysLeft };
    case "business":
      return { plan, label: "Business", active: true, quotesPerMonth: FAIR_USE_QUOTES * 5, automation: true, ai: true, advancedStats: true, historyDays: null, maxMembers: 10, multiOrg: true, trialDaysLeft };
    default:
      return { plan: "none", label: "Aucun abonnement actif", active: false, quotesPerMonth: 0, automation: false, ai: false, advancedStats: false, historyDays: 30, maxMembers: 1, multiOrg: false, trialDaysLeft };
  }
}

export function priceIdForPlan(plan: PaidPlan) {
  const map: Record<PaidPlan, string | undefined> = {
    starter: process.env.STRIPE_PRICE_STARTER,
    pro: process.env.STRIPE_PRICE_PRO,
    business: process.env.STRIPE_PRICE_BUSINESS,
  };
  return map[plan];
}

export function planForPriceId(priceId: string | null | undefined): PaidPlan | null {
  if (!priceId) return null;
  if (priceId === process.env.STRIPE_PRICE_STARTER) return "starter";
  if (priceId === process.env.STRIPE_PRICE_PRO) return "pro";
  if (priceId === process.env.STRIPE_PRICE_BUSINESS) return "business";
  return null;
}
