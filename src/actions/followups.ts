"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getSessionContext } from "@/lib/session";
import { recordAndSendFollowup } from "@/lib/followups";
import { logActivity } from "@/lib/activity";
import { buildVariables, renderTemplate } from "@/lib/templates";
import { FOLLOWUP_FORBIDDEN_STATUSES } from "@/lib/labels";
import type { ActionResult, Client, Quote } from "@/lib/types";
import { uuid } from "./helpers";

const ANTI_DOUBLE_SEND_MINUTES = 10;

const sendSchema = z.object({
  quoteId: uuid,
  subject: z.string().trim().min(2, "Objet trop court").max(200),
  body: z.string().trim().min(10, "Message trop court").max(5000),
});

export async function sendManualFollowup(input: { quoteId: string; subject: string; body: string }): Promise<ActionResult> {
  const parsed = sendSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Requête invalide." };
  const { supabase, org, user, entitlements } = await getSessionContext();
  if (!entitlements.active) return { ok: false, error: "Votre abonnement n'est pas actif : les envois sont suspendus." };

  const { data: quote } = await supabase
    .from("quotes")
    .select("*, client:clients(*)")
    .eq("id", parsed.data.quoteId)
    .eq("organization_id", org.id)
    .maybeSingle<Quote & { client: Client | null }>();
  if (!quote || !quote.client) return { ok: false, error: "Devis introuvable." };
  if (FOLLOWUP_FORBIDDEN_STATUSES.includes(quote.status)) return { ok: false, error: "Ce devis ne peut pas être relancé (accepté, refusé, annulé ou brouillon)." };
  if (quote.client.do_not_contact) return { ok: false, error: "Ce client a demandé à ne plus être contacté." };
  if (!quote.client.email) return { ok: false, error: "Ajoutez une adresse email au client pour pouvoir le relancer." };

  const since = new Date(Date.now() - ANTI_DOUBLE_SEND_MINUTES * 60_000).toISOString();
  const { count } = await supabase.from("followups").select("id", { count: "exact", head: true }).eq("quote_id", quote.id).in("status", ["sending", "sent", "delivered"]).gte("created_at", since);
  if ((count ?? 0) > 0) return { ok: false, error: `Une relance vient déjà d'être envoyée pour ce devis. Patientez ${ANTI_DOUBLE_SEND_MINUTES} minutes.` };

  const result = await recordAndSendFollowup(supabase, {
    org,
    quote,
    client: quote.client,
    subject: parsed.data.subject,
    body: parsed.data.body,
    trigger: "manual",
    actorId: user.id,
    replyTo: org.email || user.email,
  });
  revalidatePath("/app");
  revalidatePath(`/app/devis/${quote.id}`);
  revalidatePath("/app/historique");
  if (result.status === "sent") return { ok: true, message: `Relance envoyée à ${quote.client.email}.` };
  return { ok: false, error: result.error ?? "L'envoi a échoué." };
}

/** Rendu d'un modèle pour un devis donné (prévisualisation avant envoi). */
export async function renderTemplateForQuote(quoteId: string, templateId: string): Promise<ActionResult<{ subject: string; body: string }>> {
  if (!uuid.safeParse(quoteId).success || !uuid.safeParse(templateId).success) return { ok: false, error: "Requête invalide." };
  const { supabase, org } = await getSessionContext();
  const [{ data: quote }, { data: tpl }] = await Promise.all([
    supabase.from("quotes").select("*, client:clients(*)").eq("id", quoteId).eq("organization_id", org.id).maybeSingle<Quote & { client: Client | null }>(),
    supabase.from("message_templates").select("subject, body").eq("id", templateId).eq("organization_id", org.id).maybeSingle(),
  ]);
  if (!quote || !tpl) return { ok: false, error: "Modèle ou devis introuvable." };
  const vars = buildVariables({ client: quote.client ?? {}, quote, organization: org });
  return { ok: true, data: { subject: renderTemplate(tpl.subject, vars), body: renderTemplate(tpl.body, vars) } };
}

export async function recordClientReply(followupId: string, reply: string): Promise<ActionResult> {
  const parsed = z.object({ id: uuid, reply: z.string().trim().min(1, "Saisissez la réponse").max(5000) }).safeParse({ id: followupId, reply });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message };
  const { supabase, org, user } = await getSessionContext();
  const { data: f, error } = await supabase
    .from("followups")
    .update({ client_reply: parsed.data.reply, replied_at: new Date().toISOString() })
    .eq("id", parsed.data.id)
    .eq("organization_id", org.id)
    .select("quote_id, client_id")
    .single();
  if (error || !f) return { ok: false, error: "Enregistrement impossible." };
  await logActivity(supabase, { organizationId: org.id, actorId: user.id, type: "followup.reply_recorded", quoteId: f.quote_id, clientId: f.client_id });
  revalidatePath("/app/historique");
  revalidatePath(`/app/devis/${f.quote_id}`);
  return { ok: true, message: "Réponse du client enregistrée." };
}
