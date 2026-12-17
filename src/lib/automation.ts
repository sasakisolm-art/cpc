import { FOLLOWUP_ELIGIBLE_STATUSES } from "@/lib/labels";
import type { QuoteStatus } from "@/lib/types";
import { daysBetween } from "@/lib/utils";

/** Écart minimal (en jours) entre deux relances d'un même devis, toutes origines confondues. */
export const MIN_GAP_DAYS = 2;

export interface StepLike {
  position: number;
  delay_days: number;
  enabled: boolean;
  template_id: string | null;
}

export interface QuoteForAutomation {
  status: QuoteStatus;
  sent_at: string | null;
  valid_until: string | null;
  automation_enabled: boolean;
  client_email: string | null;
  client_do_not_contact: boolean;
}

export interface FollowupLike {
  trigger: "manual" | "automatic";
  step_position: number | null;
  status: string;
  created_at: string; // ISO
}

export type SkipReason =
  | "status_not_eligible"
  | "not_sent"
  | "automation_disabled_on_quote"
  | "do_not_contact"
  | "no_email"
  | "expired"
  | "no_step_due"
  | "too_soon_after_last_followup";

export type Decision = { send: true; step: StepLike; daysSinceSent: number } | { send: false; reason: SkipReason };

/**
 * Détermine si un devis doit recevoir une relance automatique aujourd'hui, et laquelle.
 * Règles :
 *  - jamais si le devis est accepté, refusé, annulé, brouillon ou expiré ;
 *  - jamais si le client s'est opposé aux communications ou n'a pas d'email ;
 *  - une seule étape par exécution : la première étape active non encore envoyée dont le délai est atteint ;
 *  - respect d'un écart minimal avec la dernière relance (manuelle ou automatique).
 */
export function decideNextFollowup(quote: QuoteForAutomation, steps: StepLike[], history: FollowupLike[], today: string): Decision {
  if (!FOLLOWUP_ELIGIBLE_STATUSES.includes(quote.status)) return { send: false, reason: "status_not_eligible" };
  if (!quote.sent_at) return { send: false, reason: "not_sent" };
  if (!quote.automation_enabled) return { send: false, reason: "automation_disabled_on_quote" };
  if (quote.client_do_not_contact) return { send: false, reason: "do_not_contact" };
  if (!quote.client_email) return { send: false, reason: "no_email" };
  if (quote.valid_until && quote.valid_until < today) return { send: false, reason: "expired" };

  const daysSinceSent = daysBetween(quote.sent_at, today);
  const done = new Set(history.filter((h) => h.trigger === "automatic").map((h) => h.step_position));
  const next = [...steps]
    .filter((s) => s.enabled && s.template_id)
    .sort((a, b) => a.position - b.position)
    .find((s) => !done.has(s.position));

  if (!next || daysSinceSent < next.delay_days) return { send: false, reason: "no_step_due" };

  const lastSent = history
    .filter((h) => h.status !== "failed" && h.status !== "cancelled")
    .map((h) => h.created_at.slice(0, 10))
    .sort()
    .at(-1);
  if (lastSent && daysBetween(lastSent, today) < MIN_GAP_DAYS) return { send: false, reason: "too_soon_after_last_followup" };

  return { send: true, step: next, daysSinceSent };
}

export interface StepInput {
  delay_days: number;
  template_id: string | null;
  enabled: boolean;
}

/** Valide un scénario : 1 à 10 étapes, délais strictement croissants, modèle obligatoire. */
export function validateScenario(steps: StepInput[]): string | null {
  if (steps.length === 0) return "Ajoutez au moins une étape.";
  if (steps.length > 10) return "Un scénario est limité à 10 étapes.";
  for (let i = 0; i < steps.length; i++) {
    const s = steps[i];
    if (!Number.isInteger(s.delay_days) || s.delay_days < 1 || s.delay_days > 180) return `Étape ${i + 1} : le délai doit être compris entre 1 et 180 jours.`;
    if (!s.template_id) return `Étape ${i + 1} : choisissez un modèle de message.`;
    if (i > 0 && s.delay_days <= steps[i - 1].delay_days) return `Étape ${i + 1} : le délai doit être supérieur à celui de l'étape précédente.`;
  }
  return null;
}
