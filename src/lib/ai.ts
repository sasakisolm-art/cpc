import "server-only";
import OpenAI from "openai";
import type { Tone } from "@/lib/types";

export class AiNotConfiguredError extends Error {
  constructor() {
    super("L'assistant IA n'est pas configuré (OPENAI_API_KEY manquante).");
  }
}

const TONE_GUIDE: Record<Tone, string> = {
  professionnel: "ton professionnel, courtois et rassurant, vouvoiement",
  amical: "ton chaleureux et amical mais respectueux, vouvoiement, phrases simples",
  direct: "ton direct et concis, va à l'essentiel, propose une action claire, vouvoiement",
};

function client() {
  const key = process.env.OPENAI_API_KEY;
  if (!key) throw new AiNotConfiguredError();
  return new OpenAI({ apiKey: key });
}

function model() {
  return process.env.OPENAI_MODEL || "gpt-4.1-mini";
}

async function completeJson(system: string, user: string): Promise<{ subject: string; body: string }> {
  const res = await client().chat.completions.create({
    model: model(),
    temperature: 0.6,
    response_format: { type: "json_object" },
    messages: [
      { role: "system", content: system },
      { role: "user", content: user },
    ],
  });
  const raw = res.choices[0]?.message?.content ?? "{}";
  let parsed: { subject?: unknown; body?: unknown };
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error("Réponse de l'IA illisible, veuillez réessayer.");
  }
  const subject = typeof parsed.subject === "string" ? parsed.subject.trim() : "";
  const body = typeof parsed.body === "string" ? parsed.body.trim() : "";
  if (!body) throw new Error("L'IA n'a pas produit de message, veuillez réessayer.");
  return { subject: subject.slice(0, 200), body: body.slice(0, 5000) };
}

const BASE_RULES = `Tu es l'assistant commercial d'un artisan ou d'une petite entreprise française.
Tu rédiges des emails en français impeccable, naturels, sans formules creuses ni emojis.
Règles strictes :
- N'invente aucun fait, prix, remise, délai ou engagement absent du contexte.
- Ne mets jamais la pression de manière agressive ou culpabilisante.
- 60 à 140 mots pour le corps du message, paragraphes courts séparés par une ligne vide.
- Termine par la signature fournie.
- Réponds uniquement en JSON : {"subject": "...", "body": "..."}.`;

export interface FollowupContext {
  tone: Tone;
  organization: { name: string; trade: string | null; signature: string };
  client: { firstName: string; lastName: string; company: string | null };
  quote: { reference: string; title: string; serviceType: string | null; amount: string; sentAt: string; validUntil: string | null; daysWithoutAnswer: number | null };
  history: { date: string; subject: string; reply: string | null }[];
  instructions?: string;
}

export async function generateFollowup(ctx: FollowupContext) {
  const history = ctx.history.length
    ? ctx.history.map((h, i) => `${i + 1}. ${h.date} — « ${h.subject} »${h.reply ? ` — réponse du client : « ${h.reply} »` : " — pas de réponse"}`).join("\n")
    : "Aucune relance précédente.";
  const user = `Rédige une relance pour un devis sans réponse.
Style : ${TONE_GUIDE[ctx.tone]}.
Entreprise : ${ctx.organization.name}${ctx.organization.trade ? ` (${ctx.organization.trade})` : ""}
Signature : ${ctx.organization.signature}
Client : ${[ctx.client.firstName, ctx.client.lastName].filter(Boolean).join(" ") || "non renseigné"}${ctx.client.company ? `, ${ctx.client.company}` : ""}
Devis : ${ctx.quote.reference} — ${ctx.quote.title}${ctx.quote.serviceType ? ` (prestation : ${ctx.quote.serviceType})` : ""}
Montant : ${ctx.quote.amount}
Envoyé le : ${ctx.quote.sentAt}${ctx.quote.daysWithoutAnswer !== null ? ` (${ctx.quote.daysWithoutAnswer} jours sans réponse)` : ""}
Validité : ${ctx.quote.validUntil ?? "non précisée"}
Historique des échanges :
${history}
${ctx.instructions ? `Consignes supplémentaires de l'utilisateur : ${ctx.instructions}` : ""}`;
  return completeJson(BASE_RULES, user);
}

export async function suggestReply(ctx: { tone: Tone; organization: { name: string; signature: string }; clientName: string; quoteSummary: string | null; incomingMessage: string; instructions?: string }) {
  const user = `Propose une réponse au message reçu d'un client.
Style : ${TONE_GUIDE[ctx.tone]}.
Entreprise : ${ctx.organization.name}
Signature : ${ctx.organization.signature}
Client : ${ctx.clientName}
${ctx.quoteSummary ? `Devis concerné : ${ctx.quoteSummary}` : ""}
Message du client :
"""
${ctx.incomingMessage.slice(0, 4000)}
"""
Si le client pose une question à laquelle le contexte ne permet pas de répondre, propose de le rappeler ou indique que tu reviens vers lui, sans inventer.
${ctx.instructions ? `Consignes supplémentaires : ${ctx.instructions}` : ""}`;
  return completeJson(BASE_RULES, user);
}
