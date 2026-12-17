import { describe, expect, it } from "vitest";
import { decideNextFollowup, validateScenario, type QuoteForAutomation, type StepLike } from "@/lib/automation";
import { buildVariables, renderTemplate, findUnknownVariables } from "@/lib/templates";
import { getEntitlements } from "@/lib/plans";
import { daysBetween } from "@/lib/utils";

const steps: StepLike[] = [
  { position: 1, delay_days: 3, enabled: true, template_id: "t1" },
  { position: 2, delay_days: 7, enabled: true, template_id: "t2" },
  { position: 3, delay_days: 14, enabled: true, template_id: "t3" },
];
const base: QuoteForAutomation = {
  status: "sent",
  sent_at: "2026-12-01",
  valid_until: "2027-01-31",
  automation_enabled: true,
  client_email: "client@exemple.fr",
  client_do_not_contact: false,
};

describe("decideNextFollowup", () => {
  it("n'envoie rien avant J+3", () => {
    expect(decideNextFollowup(base, steps, [], "2026-12-03")).toEqual({ send: false, reason: "no_step_due" });
  });
  it("envoie l'étape 1 à J+3", () => {
    const d = decideNextFollowup(base, steps, [], "2026-12-04");
    expect(d.send && d.step.position).toBe(1);
  });
  it("passe à l'étape 2 à J+7 si l'étape 1 est faite", () => {
    const d = decideNextFollowup(base, steps, [{ trigger: "automatic", step_position: 1, status: "sent", created_at: "2026-12-04T08:00:00Z" }], "2026-12-08");
    expect(d.send && d.step.position).toBe(2);
  });
  it("n'envoie qu'une étape à la fois pour un devis ancien et respecte l'écart minimal", () => {
    const d1 = decideNextFollowup(base, steps, [], "2026-12-30");
    expect(d1.send && d1.step.position).toBe(1);
    const d2 = decideNextFollowup(base, steps, [{ trigger: "automatic", step_position: 1, status: "sent", created_at: "2026-12-30T08:00:00Z" }], "2026-12-31");
    expect(d2).toEqual({ send: false, reason: "too_soon_after_last_followup" });
  });
  it("tient compte d'une relance manuelle récente", () => {
    const d = decideNextFollowup(base, steps, [{ trigger: "manual", step_position: null, status: "sent", created_at: "2026-12-03T10:00:00Z" }], "2026-12-04");
    expect(d).toEqual({ send: false, reason: "too_soon_after_last_followup" });
  });
  it.each(["accepted", "refused", "cancelled", "draft", "expired"] as const)("ne relance jamais un devis %s", (status) => {
    expect(decideNextFollowup({ ...base, status }, steps, [], "2026-12-10").send).toBe(false);
  });
  it("respecte l'opposition du client", () => {
    expect(decideNextFollowup({ ...base, client_do_not_contact: true }, steps, [], "2026-12-10")).toEqual({ send: false, reason: "do_not_contact" });
  });
  it("ne relance pas un devis dont la validité est dépassée", () => {
    expect(decideNextFollowup({ ...base, valid_until: "2026-12-05" }, steps, [], "2026-12-10")).toEqual({ send: false, reason: "expired" });
  });
  it("ignore les étapes désactivées", () => {
    const s = steps.map((x) => (x.position === 1 ? { ...x, enabled: false } : x));
    expect(decideNextFollowup(base, s, [], "2026-12-05")).toEqual({ send: false, reason: "no_step_due" });
    const d = decideNextFollowup(base, s, [], "2026-12-08");
    expect(d.send && d.step.position).toBe(2);
  });
  it("s'arrête après la dernière étape", () => {
    const h = [1, 2, 3].map((p) => ({ trigger: "automatic" as const, step_position: p, status: "sent", created_at: "2026-12-15T08:00:00Z" }));
    expect(decideNextFollowup(base, steps, h, "2026-12-30")).toEqual({ send: false, reason: "no_step_due" });
  });
});

describe("validateScenario", () => {
  it("accepte J+3/J+7/J+14", () => {
    expect(validateScenario(steps)).toBeNull();
  });
  it("refuse des délais non croissants", () => {
    expect(validateScenario([{ delay_days: 7, template_id: "a", enabled: true }, { delay_days: 3, template_id: "b", enabled: true }])).toMatch(/supérieur/);
  });
  it("exige un modèle", () => {
    expect(validateScenario([{ delay_days: 3, template_id: null, enabled: true }])).toMatch(/modèle/);
  });
});

describe("templates", () => {
  it("remplace les variables", () => {
    const vars = buildVariables({
      client: { first_name: "Marie", last_name: "Durand", company: null },
      quote: { reference: "D-2026-001", title: "Rénovation salle de bain", amount: 4250.5, sent_at: "2026-12-01", valid_until: null },
      organization: { name: "Martin Rénovation", sender_name: "Paul Martin", signature: null },
    });
    const out = renderTemplate("Bonjour {{client_prenom}}, devis {{devis_reference}} de {{devis_montant}} — {{expediteur}} {{inconnue}}", vars);
    expect(out).toContain("Bonjour Marie, devis D-2026-001 de 4\u202f250,50\u00a0€ — Paul Martin");
    expect(out).toContain("{{inconnue}}");
    expect(findUnknownVariables(out)).toEqual(["inconnue"]);
  });
});

describe("entitlements", () => {
  it("fait expirer l'essai", () => {
    expect(getEntitlements({ plan: "trial", trial_ends_at: "2026-01-01T00:00:00Z" }, new Date("2026-02-01")).plan).toBe("none");
    expect(getEntitlements({ plan: "trial", trial_ends_at: "2026-01-10T00:00:00Z" }, new Date("2026-01-01")).trialDaysLeft).toBe(9);
  });
  it("limite le Starter", () => {
    const e = getEntitlements({ plan: "starter", trial_ends_at: null });
    expect(e.quotesPerMonth).toBe(30);
    expect(e.automation).toBe(false);
  });
});

describe("dates", () => {
  it("calcule les jours", () => {
    expect(daysBetween("2026-12-28", "2027-01-04")).toBe(7);
  });
});

import { computeStats } from "@/lib/stats";
describe("computeStats", () => {
  it("ne compte comme « accepté après relance » que les devis relancés avant acceptation", () => {
    const quotes = [
      { id: "a", status: "accepted" as const, amount: "1000", sent_at: "2026-11-01", status_changed_at: "2026-11-10T10:00:00Z" },
      { id: "b", status: "accepted" as const, amount: 500, sent_at: "2026-11-01", status_changed_at: "2026-11-02T10:00:00Z" },
      { id: "c", status: "sent" as const, amount: 300, sent_at: "2026-12-01", status_changed_at: "2026-12-01T10:00:00Z" },
      { id: "d", status: "draft" as const, amount: 50, sent_at: null, status_changed_at: "2026-12-01T10:00:00Z" },
    ];
    const followups = [
      { quote_id: "a", status: "delivered" as const, created_at: "2026-11-05T08:00:00Z", client_reply: null },
      { quote_id: "b", status: "sent" as const, created_at: "2026-11-05T08:00:00Z", client_reply: null },
      { quote_id: "c", status: "failed" as const, created_at: "2026-12-05T08:00:00Z", client_reply: null },
    ];
    const s = computeStats(quotes, followups, 6, new Date("2026-12-17"));
    expect(s.acceptedAfterFollowupAmount).toBe(1000);
    expect(s.acceptedAfterFollowupCount).toBe(1);
    expect(s.pendingAmount).toBe(300);
    expect(s.sentCount).toBe(3);
    expect(s.conversionRate).toBe(67);
    expect(s.followupsSent).toBe(2);
    expect(s.responseRate).toBe(50);
    expect(s.months.at(-1)?.envoyes).toBe(1);
  });
});
