"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getSessionContext, isAdmin } from "@/lib/session";
import { logActivity } from "@/lib/activity";
import { validateScenario } from "@/lib/automation";
import type { ActionResult } from "@/lib/types";

const stepsSchema = z
  .array(
    z.object({
      delay_days: z.number().int(),
      template_id: z.uuid().nullable(),
      enabled: z.boolean(),
    }),
  )
  .max(10);

/**
 * Enregistre le scénario. L'enregistrement vaut validation explicite par l'utilisateur
 * (confirmation demandée dans l'interface) et est horodaté.
 */
export async function saveScenario(steps: { delay_days: number; template_id: string | null; enabled: boolean }[]): Promise<ActionResult> {
  const parsed = stepsSchema.safeParse(steps);
  if (!parsed.success) return { ok: false, error: "Scénario invalide." };
  const problem = validateScenario(parsed.data);
  if (problem) return { ok: false, error: problem };

  const { supabase, org, user, role } = await getSessionContext();
  if (!isAdmin(role)) return { ok: false, error: "Seuls les administrateurs peuvent modifier le scénario." };

  // Les modèles doivent appartenir à l'entreprise
  const ids = [...new Set(parsed.data.map((s) => s.template_id).filter(Boolean))] as string[];
  const { data: tpls } = await supabase.from("message_templates").select("id").eq("organization_id", org.id).in("id", ids);
  if ((tpls?.length ?? 0) !== ids.length) return { ok: false, error: "Un des modèles sélectionnés est introuvable." };

  const { error: delErr } = await supabase.from("automation_steps").delete().eq("organization_id", org.id);
  if (delErr) return { ok: false, error: "Enregistrement impossible." };
  const { error } = await supabase.from("automation_steps").insert(
    parsed.data.map((s, i) => ({ organization_id: org.id, position: i + 1, delay_days: s.delay_days, template_id: s.template_id, enabled: s.enabled })),
  );
  if (error) return { ok: false, error: "Enregistrement impossible." };

  await supabase.from("automation_settings").update({ validated_at: new Date().toISOString(), validated_by: user.id, updated_at: new Date().toISOString() }).eq("organization_id", org.id);
  await logActivity(supabase, { organizationId: org.id, actorId: user.id, type: "automation.updated", payload: { steps: parsed.data.map((s) => s.delay_days) } });
  revalidatePath("/app/relances");
  return { ok: true, message: "Scénario enregistré et validé." };
}

export async function setAutomationEnabled(enabled: boolean): Promise<ActionResult> {
  const { supabase, org, user, role, entitlements } = await getSessionContext();
  if (!isAdmin(role)) return { ok: false, error: "Seuls les administrateurs peuvent modifier l'automatisation." };
  if (enabled && !entitlements.automation) return { ok: false, error: "Les relances automatiques sont incluses dans les offres Pro et Business." };

  if (enabled) {
    const { data: steps } = await supabase.from("automation_steps").select("delay_days, template_id, enabled").eq("organization_id", org.id).order("position");
    const problem = validateScenario(steps ?? []);
    if (problem) return { ok: false, error: `Scénario incomplet : ${problem}` };
  }

  const patch: Record<string, unknown> = { enabled, updated_at: new Date().toISOString() };
  if (enabled) {
    patch.validated_at = new Date().toISOString();
    patch.validated_by = user.id;
  }
  const { error } = await supabase.from("automation_settings").update(patch).eq("organization_id", org.id);
  if (error) return { ok: false, error: "Mise à jour impossible." };
  await logActivity(supabase, { organizationId: org.id, actorId: user.id, type: enabled ? "automation.enabled" : "automation.disabled" });
  revalidatePath("/app/relances");
  revalidatePath("/app");
  return { ok: true, message: enabled ? "Relances automatiques activées. Le prochain passage a lieu chaque matin." : "Relances automatiques désactivées." };
}
