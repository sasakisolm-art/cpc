import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { decideNextFollowup, type StepLike } from "@/lib/automation";
import { recordAndSendFollowup } from "@/lib/followups";
import { getEntitlements } from "@/lib/plans";
import { buildVariables, renderTemplate } from "@/lib/templates";
import { logActivity } from "@/lib/activity";
import type { Client, Followup, MessageTemplate, Organization, Quote } from "@/lib/types";
import { todayInParis } from "@/lib/utils";

export interface RunReport {
  date: string;
  organizations: number;
  expired: number;
  sent: number;
  failed: number;
  skipped: Record<string, number>;
}

/**
 * Exécution quotidienne (cron Vercel) :
 *  1. passe en « Expiré » les devis dont la date de validité est dépassée ;
 *  2. pour chaque entreprise dont l'automatisation est activée ET validée ET autorisée
 *     par l'abonnement, envoie au plus une relance par devis éligible.
 */
export async function runAutomations(now = new Date()): Promise<RunReport> {
  const db = createAdminClient();
  const today = todayInParis(now);
  const report: RunReport = { date: today, organizations: 0, expired: 0, sent: 0, failed: 0, skipped: {} };
  const skip = (reason: string) => (report.skipped[reason] = (report.skipped[reason] ?? 0) + 1);

  // 1. Expiration
  const { data: expired } = await db
    .from("quotes")
    .update({ status: "expired" })
    .in("status", ["sent", "pending", "followed_up"])
    .lt("valid_until", today)
    .select("id, organization_id, client_id, reference");
  for (const q of expired ?? []) {
    report.expired++;
    await logActivity(db, { organizationId: q.organization_id, actorId: null, type: "quote.expired", quoteId: q.id, clientId: q.client_id, payload: { reference: q.reference } });
  }

  // 2. Relances
  const { data: settings } = await db.from("automation_settings").select("organization_id").eq("enabled", true).not("validated_at", "is", null);
  for (const s of settings ?? []) {
    const { data: org } = await db.from("organizations").select("*").eq("id", s.organization_id).single<Organization>();
    if (!org) continue;
    if (!getEntitlements(org, now).automation) {
      skip("plan_without_automation");
      continue;
    }
    report.organizations++;

    const [{ data: steps }, { data: templates }, { data: quotes }] = await Promise.all([
      db.from("automation_steps").select("*").eq("organization_id", org.id).order("position"),
      db.from("message_templates").select("*").eq("organization_id", org.id),
      db
        .from("quotes")
        .select("*, client:clients(*)")
        .eq("organization_id", org.id)
        .in("status", ["sent", "pending", "followed_up"])
        .eq("automation_enabled", true)
        .not("sent_at", "is", null),
    ]);
    if (!steps?.length || !quotes?.length) continue;

    const quoteIds = quotes.map((q) => q.id);
    const { data: history } = await db.from("followups").select("quote_id, trigger, step_position, status, created_at").in("quote_id", quoteIds);
    const tplById = new Map((templates as MessageTemplate[] | null)?.map((t) => [t.id, t]) ?? []);

    for (const q of quotes as (Quote & { client: Client | null })[]) {
      if (!q.client) continue;
      const decision = decideNextFollowup(
        {
          status: q.status,
          sent_at: q.sent_at,
          valid_until: q.valid_until,
          automation_enabled: q.automation_enabled,
          client_email: q.client.email,
          client_do_not_contact: q.client.do_not_contact,
        },
        steps as StepLike[],
        ((history ?? []) as (Pick<Followup, "quote_id" | "trigger" | "step_position" | "status" | "created_at">)[]).filter((h) => h.quote_id === q.id),
        today,
      );
      if (!decision.send) {
        skip(decision.reason);
        continue;
      }
      const tpl = decision.step.template_id ? tplById.get(decision.step.template_id) : undefined;
      if (!tpl) {
        skip("missing_template");
        continue;
      }
      const vars = buildVariables({ client: q.client, quote: q, organization: org });
      const result = await recordAndSendFollowup(db, {
        org,
        quote: q,
        client: q.client,
        subject: renderTemplate(tpl.subject, vars),
        body: renderTemplate(tpl.body, vars),
        trigger: "automatic",
        stepPosition: decision.step.position,
        actorId: null,
      });
      if (result.status === "sent") report.sent++;
      else if (result.status === "duplicate") skip("duplicate");
      else report.failed++;
    }
  }
  return report;
}
