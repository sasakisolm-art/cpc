import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { logActivity } from "@/lib/activity";
import { sendFollowupEmail } from "@/lib/email";
import type { Client, Organization, Quote } from "@/lib/types";

export interface SendResult {
  status: "sent" | "failed" | "duplicate";
  followupId?: string;
  error?: string;
}

/**
 * Enregistre puis envoie réellement une relance.
 * 1. La ligne est insérée AVANT l'envoi (statut « sending ») : l'index unique
 *    (devis, étape) empêche tout doublon d'une relance automatique, même en cas
 *    d'exécutions concurrentes.
 * 2. L'email part via Resend avec une clé d'idempotence = id de la relance.
 * 3. Le statut est mis à jour (sent / failed) et l'action journalisée.
 */
export async function recordAndSendFollowup(
  db: SupabaseClient,
  params: {
    org: Pick<Organization, "id" | "name" | "sender_name" | "email">;
    quote: Pick<Quote, "id" | "status" | "reference">;
    client: Pick<Client, "id" | "email">;
    subject: string;
    body: string;
    trigger: "manual" | "automatic";
    stepPosition?: number | null;
    actorId: string | null;
    replyTo?: string | null;
  },
): Promise<SendResult> {
  const { org, quote, client } = params;
  if (!client.email) return { status: "failed", error: "Le client n'a pas d'adresse email." };

  const { data: row, error: insertError } = await db
    .from("followups")
    .insert({
      organization_id: org.id,
      quote_id: quote.id,
      client_id: client.id,
      step_position: params.stepPosition ?? null,
      trigger: params.trigger,
      channel: "email",
      recipient: client.email,
      subject: params.subject,
      body: params.body,
      status: "sending",
      created_by: params.actorId,
    })
    .select("id")
    .single();

  if (insertError) {
    if (insertError.code === "23505") return { status: "duplicate" };
    return { status: "failed", error: insertError.message };
  }

  try {
    const { id: providerId } = await sendFollowupEmail({
      to: client.email,
      subject: params.subject,
      body: params.body,
      clientId: client.id,
      organization: org,
      replyTo: params.replyTo,
      idempotencyKey: `followup-${row.id}`,
    });
    await db.from("followups").update({ status: "sent", provider_message_id: providerId, sent_at: new Date().toISOString() }).eq("id", row.id);
    if (quote.status === "sent" || quote.status === "pending") {
      await db.from("quotes").update({ status: "followed_up" }).eq("id", quote.id);
    }
    await logActivity(db, {
      organizationId: org.id,
      actorId: params.actorId,
      type: "followup.sent",
      quoteId: quote.id,
      clientId: client.id,
      payload: { reference: quote.reference, trigger: params.trigger, step: params.stepPosition ?? null },
    });
    return { status: "sent", followupId: row.id };
  } catch (e) {
    const message = e instanceof Error ? e.message : "Erreur inconnue";
    await db.from("followups").update({ status: "failed", error: message.slice(0, 500) }).eq("id", row.id);
    await logActivity(db, {
      organizationId: org.id,
      actorId: params.actorId,
      type: "followup.failed",
      quoteId: quote.id,
      clientId: client.id,
      payload: { reference: quote.reference, error: message.slice(0, 200) },
    });
    return { status: "failed", followupId: row.id, error: message };
  }
}
