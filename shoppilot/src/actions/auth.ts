"use server";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { publicEnv } from "@/lib/env";
import type { ActionResult } from "@/lib/types";
import { formToObject, safeRedirectPath, zodFail } from "./helpers";

const credentials = z.object({
  email: z.email("Adresse email invalide").trim().toLowerCase(),
  password: z.string().min(8, "8 caractères minimum").max(72),
});

function translateAuthError(message: string) {
  if (/invalid login credentials/i.test(message)) return "Email ou mot de passe incorrect.";
  if (/email not confirmed/i.test(message)) return "Veuillez confirmer votre adresse email (lien reçu par email).";
  if (/already registered|already exists/i.test(message)) return "Un compte existe déjà avec cette adresse.";
  if (/rate limit|too many/i.test(message)) return "Trop de tentatives. Réessayez dans quelques minutes.";
  if (/password/i.test(message)) return "Mot de passe trop faible : utilisez au moins 8 caractères variés.";
  return "Une erreur est survenue. Veuillez réessayer.";
}

async function origin() {
  const h = await headers();
  return h.get("origin") || publicEnv.appUrl;
}

export async function signIn(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const parsed = credentials.safeParse(formToObject(fd));
  if (!parsed.success) return zodFail(parsed.error);
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) return { ok: false, error: translateAuthError(error.message) };
  redirect(safeRedirectPath(fd.get("redirect")));
}

export async function signUp(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const schema = credentials.extend({
    full_name: z.string().trim().min(2, "Indiquez votre nom").max(120),
    company: z.string().trim().max(120).optional(),
    terms: z.literal("on", { message: "Vous devez accepter les conditions générales" }),
  });
  const parsed = schema.safeParse(formToObject(fd));
  if (!parsed.success) return zodFail(parsed.error);
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      data: { full_name: parsed.data.full_name, company: parsed.data.company || "" },
      emailRedirectTo: `${await origin()}/auth/callback?next=/onboarding`,
    },
  });
  if (error) return { ok: false, error: translateAuthError(error.message) };
  if (data.session) redirect("/onboarding");
  return { ok: true, message: "Compte créé ! Consultez votre boîte mail pour confirmer votre adresse, puis connectez-vous." };
}

export async function forgotPassword(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const parsed = z.object({ email: z.email("Adresse email invalide").trim().toLowerCase() }).safeParse(formToObject(fd));
  if (!parsed.success) return zodFail(parsed.error);
  const supabase = await createClient();
  await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${await origin()}/auth/callback?next=/reinitialiser-mot-de-passe`,
  });
  // Réponse identique que le compte existe ou non (pas d'énumération).
  return { ok: true, message: "Si un compte existe pour cette adresse, un lien de réinitialisation vient d'être envoyé." };
}

export async function updatePassword(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const parsed = z
    .object({ password: z.string().min(8, "8 caractères minimum").max(72), confirm: z.string() })
    .refine((d) => d.password === d.confirm, { message: "Les mots de passe ne correspondent pas", path: ["confirm"] })
    .safeParse(formToObject(fd));
  if (!parsed.success) return zodFail(parsed.error);
  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) return { ok: false, error: translateAuthError(error.message) };
  redirect("/app?password=updated");
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/connexion");
}

/** Déconnecte toutes les sessions de l'utilisateur (tous les appareils). */
export async function signOutEverywhere() {
  const supabase = await createClient();
  await supabase.auth.signOut({ scope: "global" });
  redirect("/connexion");
}
