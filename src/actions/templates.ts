"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getSessionContext } from "@/lib/session";
import { logActivity } from "@/lib/activity";
import type { ActionResult } from "@/lib/types";
import { formToObject, uuid, zodFail } from "./helpers";

const schema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(2, "Nom trop court").max(120),
  kind: z.enum(["first_followup", "second_followup", "last_followup", "after_expiry", "reply_interested", "custom"]),
  subject: z.string().trim().min(2, "Objet trop court").max(200),
  body: z.string().trim().min(10, "Message trop court").max(5000),
});

export async function saveTemplate(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const parsed = schema.safeParse(formToObject(fd));
  if (!parsed.success) return zodFail(parsed.error);
  const { supabase, org, user } = await getSessionContext();
  const { id, ...values } = parsed.data;
  if (id) {
    const { error } = await supabase.from("message_templates").update(values).eq("id", id).eq("organization_id", org.id);
    if (error) return { ok: false, error: "Enregistrement impossible." };
    await logActivity(supabase, { organizationId: org.id, actorId: user.id, type: "template.updated", payload: { name: values.name } });
  } else {
    const { error } = await supabase.from("message_templates").insert({ ...values, organization_id: org.id });
    if (error) return { ok: false, error: "Création impossible." };
    await logActivity(supabase, { organizationId: org.id, actorId: user.id, type: "template.created", payload: { name: values.name } });
  }
  revalidatePath("/app/modeles");
  return { ok: true, message: id ? "Modèle mis à jour." : "Modèle créé." };
}

export async function deleteTemplate(id: string): Promise<ActionResult> {
  if (!uuid.safeParse(id).success) return { ok: false, error: "Requête invalide." };
  const { supabase, org, user } = await getSessionContext();
  const { count } = await supabase.from("automation_steps").select("id", { count: "exact", head: true }).eq("template_id", id).eq("enabled", true);
  if ((count ?? 0) > 0) return { ok: false, error: "Ce modèle est utilisé par votre scénario de relance. Remplacez-le d'abord dans « Relances automatiques »." };
  const { data, error } = await supabase.from("message_templates").delete().eq("id", id).eq("organization_id", org.id).select("name").single();
  if (error) return { ok: false, error: "Suppression impossible." };
  await logActivity(supabase, { organizationId: org.id, actorId: user.id, type: "template.deleted", payload: { name: data?.name } });
  revalidatePath("/app/modeles");
  return { ok: true, message: "Modèle supprimé." };
}
