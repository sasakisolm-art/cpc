import "server-only";
import { Resend } from "resend";
import { oneClickUnsubscribeUrl, unsubscribeUrl } from "@/lib/unsubscribe";

export class EmailNotConfiguredError extends Error {
  constructor() {
    super("L'envoi d'emails n'est pas configuré (RESEND_API_KEY / RESEND_FROM_EMAIL).");
  }
}

function escapeHtml(s: string) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

/** Extrait l'adresse de « Nom <adresse> » ou renvoie la chaîne telle quelle. */
function addressOf(from: string) {
  const m = from.match(/<([^>]+)>/);
  return (m ? m[1] : from).trim();
}

export function renderFollowupHtml(body: string, opts: { unsubscribeLink: string; organizationName: string }) {
  const paragraphs = escapeHtml(body)
    .split(/\n{2,}/)
    .map((p) => `<p style="margin:0 0 14px">${p.replace(/\n/g, "<br>")}</p>`)
    .join("");
  return `<!doctype html><html lang="fr"><body style="margin:0;padding:24px;background:#f8fafc;font-family:Inter,Arial,sans-serif;color:#0f172a;font-size:15px;line-height:1.6">
<div style="max-width:560px;margin:0 auto;background:#fff;border:1px solid #e2e8f0;border-radius:12px;padding:28px">${paragraphs}</div>
<p style="max-width:560px;margin:16px auto 0;font-size:12px;color:#64748b;text-align:center">Message envoyé par ${escapeHtml(opts.organizationName)}.
Vous ne souhaitez plus recevoir de relances concernant ce devis ? <a href="${opts.unsubscribeLink}" style="color:#4f46e5">Ne plus être contacté</a>.</p>
</body></html>`;
}

export interface SendFollowupInput {
  to: string;
  subject: string;
  body: string;
  clientId: string;
  organization: { name: string; sender_name: string | null; email: string | null };
  replyTo?: string | null;
  idempotencyKey?: string;
}

/** Envoi réel via Resend. Lève une erreur explicite si le service n'est pas configuré. */
export async function sendFollowupEmail(input: SendFollowupInput): Promise<{ id: string }> {
  const apiKey = process.env.RESEND_API_KEY;
  const fromEnv = process.env.RESEND_FROM_EMAIL;
  if (!apiKey || !fromEnv) throw new EmailNotConfiguredError();

  const resend = new Resend(apiKey);
  const displayName = (input.organization.sender_name || input.organization.name).replace(/[<>"]/g, "");
  const link = unsubscribeUrl(input.clientId);
  const replyTo = input.replyTo || input.organization.email || undefined;

  const { data, error } = await resend.emails.send(
    {
      from: `${displayName} <${addressOf(fromEnv)}>`,
      to: [input.to],
      subject: input.subject,
      text: `${input.body}\n\n—\nPour ne plus recevoir de relances : ${link}`,
      html: renderFollowupHtml(input.body, { unsubscribeLink: link, organizationName: input.organization.name }),
      replyTo,
      headers: {
        "List-Unsubscribe": `<${oneClickUnsubscribeUrl(input.clientId)}>`,
        "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
      },
    },
    input.idempotencyKey ? { idempotencyKey: input.idempotencyKey } : undefined,
  );
  if (error || !data) throw new Error(error?.message || "Échec de l'envoi de l'email");
  return { id: data.id };
}

/** Email transactionnel simple (formulaire de contact, invitations…). */
export async function sendPlainEmail(opts: { to: string; subject: string; text: string; replyTo?: string }) {
  const apiKey = process.env.RESEND_API_KEY;
  const fromEnv = process.env.RESEND_FROM_EMAIL;
  if (!apiKey || !fromEnv) throw new EmailNotConfiguredError();
  const resend = new Resend(apiKey);
  const { error } = await resend.emails.send({ from: fromEnv, to: [opts.to], subject: opts.subject, text: opts.text, replyTo: opts.replyTo });
  if (error) throw new Error(error.message);
}
