"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getSessionContext } from "@/lib/session";
import { logActivity } from "@/lib/activity";
import type { ActionResult } from "@/lib/types";
import { formToObject, optionalEmail, optionalText, uuid, zodFail } from "./helpers";

const clientSchema = z
  .object({
    id: z.string().optional(),
    first_name: z.string().trim().max(80).default(""),
    last_name: z.string().trim().max(80).default(""),
    company: optionalText(160),
    email: optionalEmail,
    phone: optionalText(40),
    address: optionalText(300),
    notes: optionalText(5000),
    status: z.enum(["prospect", "active", "inactive"]).default("prospect"),
  })
  .refine((d) => d.first_name || d.last_name || d.company, { message: "Indiquez un nom ou une entreprise", path: ["last_name"] });

export async function saveClient(_: ActionResult<{ id: string }>, fd: FormData): Promise<ActionResult<{ id: string }>> {
  const parsed = clientSchema.safeParse(formToObject(fd));
  if (!parsed.success) return zodFail(parsed.error);
  const { supabase, org, user } = await getSessionContext();
  const { id, ...values } = parsed.data;

  if (id) {
    const { error } = await supabase.from("clients").update(values).eq("id", id).eq("organization_id", org.id);
    if (error) return { ok: false, error: "Impossible d'enregistrer le client." };
    await logActivity(supabase, { organizationId: org.id, actorId: user.id, type: "client.updated", clientId: id });
    revalidatePath("/app/clients");
    revalidatePath(`/app/clients/${id}`);
    return { ok: true, message: "Client mis à jour.", data: { id } };
  }

  const { data, error } = await supabase
    .from("clients")
    .insert({ ...values, organization_id: org.id, created_by: user.id })
    .select("id")
    .single();
  if (error || !data) return { ok: false, error: "Impossible de créer le client." };
  await logActivity(supabase, {
    organizationId: org.id,
    actorId: user.id,
    type: "client.created",
    clientId: data.id,
    payload: { name: `${values.first_name} ${values.last_name}`.trim() || values.company },
  });
  revalidatePath("/app/clients");
  revalidatePath("/app");
  return { ok: true, message: "Client ajouté.", data: { id: data.id } };
}

export async function deleteClient(id: string): Promise<ActionResult> {
  if (!uuid.safeParse(id).success) return { ok: false, error: "Identifiant invalide." };
  const { supabase, org, user } = await getSessionContext();
  const { data: client } = await supabase.from("clients").select("first_name, last_name, company").eq("id", id).maybeSingle();
  const { error } = await supabase.from("clients").delete().eq("id", id).eq("organization_id", org.id);
  if (error) return { ok: false, error: "Suppression impossible." };
  await logActivity(supabase, { organizationId: org.id, actorId: user.id, type: "client.deleted", payload: { name: client ? `${client.first_name} ${client.last_name}`.trim() || client.company : null } });
  revalidatePath("/app/clients");
  redirect("/app/clients?supprime=1");
}

/** RGPD : opposition (ou levée d'opposition) aux communications. */
export async function setDoNotContact(id: string, value: boolean): Promise<ActionResult> {
  if (!uuid.safeParse(id).success) return { ok: false, error: "Identifiant invalide." };
  const { supabase, org, user } = await getSessionContext();
  const { error } = await supabase
    .from("clients")
    .update({ do_not_contact: value, do_not_contact_at: value ? new Date().toISOString() : null, do_not_contact_source: value ? "user" : null })
    .eq("id", id)
    .eq("organization_id", org.id);
  if (error) return { ok: false, error: "Mise à jour impossible." };
  await logActivity(supabase, { organizationId: org.id, actorId: user.id, type: value ? "client.opted_out" : "client.opted_in", clientId: id });
  revalidatePath(`/app/clients/${id}`);
  return { ok: true, message: value ? "Ce client ne recevra plus aucune relance." : "Les relances sont de nouveau autorisées pour ce client." };
}
