"use server";
import { z } from "zod";
import { getSessionContext } from "@/lib/session";
import { generateFollowup, suggestReply, AiNotConfiguredError } from "@/lib/ai";
import { logActivity } from "@/lib/activity";
import type { ActionResult, Client, Followup, Quote, Tone } from "@/lib/types";
import { clientDisplayName, daysBetween, formatCurrency, formatDate, todayInParis } from "@/lib/utils";
import { uuid } from "./helpers";

const DAILY_LIMIT = 200;
const tone = z.enum(["professionnel", "amical", "direct"]);

async function guard() {
  const ctx = await getSessionContext();
  if (!ctx.entitlements.ai) return { ctx, error: "La génération par IA est incluse dans les offres Pro et Business." };
  const since = new Date(Date.now() - 86_400_000).toISOString();
  const { count } = await ctx.supabase.from("activity_log").select("id", { count: "exact", head: true }).eq("organization_id", ctx.org.id).eq("type", "ai.generated").gte("created_at", since);
  if ((count ?? 0) >= DAILY_LIMIT) return { ctx, error: "Limite quotidienne de générations IA atteinte. Réessayez demain." };
  return { ctx, error: null };
}

function aiError(e: unknown): ActionResult<never> {
  if (e instanceof AiNotConfiguredError) return { ok: false, error: e.message };
  console.error("[ai]", e);
  return { ok: false, error: "L'assistant IA est momentanément indisponible. Réessayez dans un instant." };
}

export async function generateFollowupAi(input: { quoteId: string; tone: Tone; instructions?: string }): Promise<ActionResult<{ subject: string; body: string }>> {
  const parsed = z.object({ quoteId: uuid, tone, instructions: z.string().trim().max(500).optional() }).safeParse(input);
  if (!parsed.success) return { ok: false, error: "Requête invalide." };
  const { ctx, error } = await guard();
  if (error) return { ok: false, error };
  const { supabase, org, user } = ctx;

  const { data: quote } = await supabase.from("quotes").select("*, client:clients(*)").eq("id", parsed.data.quoteId).eq("organization_id", org.id).maybeSingle<Quote & { client: Client | null }>();
  if (!quote) return { ok: false, error: "Devis introuvable." };
  const { data: history } = await supabase.from("followups").select("subject, created_at, client_reply").eq("quote_id", quote.id).order("created_at").limit(10);

  try {
    const result = await generateFollowup({
      tone: parsed.data.tone,
      instructions: parsed.data.instructions,
      organization: { name: org.name, trade: org.trade, signature: org.signature || org.sender_name || org.name },
      client: { firstName: quote.client?.first_name ?? "", lastName: quote.client?.last_name ?? "", company: quote.client?.company ?? null },
      quote: {
        reference: quote.reference,
        title: quote.title,
        serviceType: quote.service_type,
        amount: formatCurrency(quote.amount),
        sentAt: formatDate(quote.sent_at ?? quote.issued_at),
        validUntil: quote.valid_until ? formatDate(quote.valid_until) : null,
        daysWithoutAnswer: quote.sent_at ? daysBetween(quote.sent_at, todayInParis()) : null,
      },
      history: ((history ?? []) as Pick<Followup, "subject" | "created_at" | "client_reply">[]).map((h) => ({ date: formatDate(h.created_at), subject: h.subject, reply: h.client_reply })),
    });
    await logActivity(supabase, { organizationId: org.id, actorId: user.id, type: "ai.generated", quoteId: quote.id, payload: { kind: "followup", tone: parsed.data.tone } });
    return { ok: true, data: result };
  } catch (e) {
    return aiError(e);
  }
}

export async function suggestReplyAi(input: { incomingMessage: string; tone: Tone; quoteId?: string; clientId?: string; instructions?: string }): Promise<ActionResult<{ subject: string; body: string }>> {
  const parsed = z
    .object({ incomingMessage: z.string().trim().min(5, "Collez le message reçu").max(4000), tone, quoteId: uuid.optional(), clientId: uuid.optional(), instructions: z.string().trim().max(500).optional() })
    .safeParse({ ...input, quoteId: input.quoteId || undefined, clientId: input.clientId || undefined });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Requête invalide." };
  const { ctx, error } = await guard();
  if (error) return { ok: false, error };
  const { supabase, org, user } = ctx;

  let clientName = "le client";
  let quoteSummary: string | null = null;
  if (parsed.data.quoteId) {
    const { data: q } = await supabase.from("quotes").select("*, client:clients(*)").eq("id", parsed.data.quoteId).eq("organization_id", org.id).maybeSingle<Quote & { client: Client | null }>();
    if (q) {
      clientName = clientDisplayName(q.client);
      quoteSummary = `${q.reference} — ${q.title} — ${formatCurrency(q.amount)}`;
    }
  } else if (parsed.data.clientId) {
    const { data: c } = await supabase.from("clients").select("*").eq("id", parsed.data.clientId).eq("organization_id", org.id).maybeSingle<Client>();
    if (c) clientName = clientDisplayName(c);
  }

  try {
    const result = await suggestReply({
      tone: parsed.data.tone,
      organization: { name: org.name, signature: org.signature || org.sender_name || org.name },
      clientName,
      quoteSummary,
      incomingMessage: parsed.data.incomingMessage,
      instructions: parsed.data.instructions,
    });
    await logActivity(supabase, { organizationId: org.id, actorId: user.id, type: "ai.generated", quoteId: parsed.data.quoteId ?? null, payload: { kind: "reply", tone: parsed.data.tone } });
    return { ok: true, data: result };
  } catch (e) {
    return aiError(e);
  }
}
