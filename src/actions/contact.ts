"use server";
import { z } from "zod";
import { sendPlainEmail, EmailNotConfiguredError } from "@/lib/email";
import type { ActionResult } from "@/lib/types";
import { formToObject, zodFail } from "./helpers";

const schema = z.object({
  name: z.string().trim().min(2, "Indiquez votre nom").max(120),
  email: z.email("Adresse email invalide").trim(),
  subject: z.string().trim().min(2, "Indiquez un objet").max(150),
  message: z.string().trim().min(10, "Message trop court").max(5000),
  website: z.string().max(0).optional(), // pot de miel anti-spam
});

export async function sendContactMessage(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const parsed = schema.safeParse(formToObject(fd));
  if (!parsed.success) return zodFail(parsed.error);
  const to = process.env.CONTACT_EMAIL;
  if (!to) return { ok: false, error: "Le formulaire n'est pas encore configuré. Écrivez-nous directement par email." };
  try {
    await sendPlainEmail({
      to,
      subject: `[Contact Relance Pro] ${parsed.data.subject}`,
      text: `De : ${parsed.data.name} <${parsed.data.email}>\n\n${parsed.data.message}`,
      replyTo: parsed.data.email,
    });
  } catch (e) {
    if (e instanceof EmailNotConfiguredError) return { ok: false, error: "L'envoi d'emails n'est pas encore configuré." };
    return { ok: false, error: "L'envoi a échoué, réessayez dans un instant." };
  }
  return { ok: true, message: "Merci ! Votre message a bien été envoyé, nous vous répondons rapidement." };
}
