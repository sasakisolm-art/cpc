"use server";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getSessionContext, isAdmin, ORG_COOKIE } from "@/lib/session";
import { logActivity } from "@/lib/activity";
import { createAdminClient } from "@/lib/supabase/admin";
import { publicEnv } from "@/lib/env";
import type { ActionResult } from "@/lib/types";
import { formToObject, optionalEmail, optionalText, uuid, zodFail } from "./helpers";

const orgSchema = z.object({
  name: z.string().trim().min(2, "Nom trop court").max(160),
  trade: optionalText(120),
  legal_id: optionalText(40),
  email: optionalEmail,
  phone: optionalText(40),
  address: optionalText(300),
  sender_name: optionalText(120),
  signature: optionalText(500),
});

export async function updateOrganization(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const parsed = orgSchema.safeParse(formToObject(fd));
  if (!parsed.success) return zodFail(parsed.error);
  const { supabase, org, user, role } = await getSessionContext();
  if (!isAdmin(role)) return { ok: false, error: "Seuls les administrateurs peuvent modifier l'entreprise." };
  const { error } = await supabase.from("organizations").update(parsed.data).eq("id", org.id);
  if (error) return { ok: false, error: "Enregistrement impossible." };
  await logActivity(supabase, { organizationId: org.id, actorId: user.id, type: "organization.updated" });
  revalidatePath("/app", "layout");
  return { ok: true, message: "Informations de l'entreprise enregistrées." };
}

export async function updateProfile(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const parsed = z.object({ full_name: z.string().trim().min(2, "Nom trop court").max(120) }).safeParse(formToObject(fd));
  if (!parsed.success) return zodFail(parsed.error);
  const { supabase, user } = await getSessionContext();
  const { error } = await supabase.from("profiles").update(parsed.data).eq("id", user.id);
  if (error) return { ok: false, error: "Enregistrement impossible." };
  revalidatePath("/app", "layout");
  return { ok: true, message: "Profil mis à jour." };
}

export async function switchOrganization(orgId: string) {
  if (!uuid.safeParse(orgId).success) return;
  const { organizations } = await getSessionContext();
  if (!organizations.some((o) => o.id === orgId)) return;
  (await cookies()).set(ORG_COOKIE, orgId, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 365 });
  redirect("/app");
}

/** Invitation d'un collaborateur (offre Business). Envoie un vrai email d'invitation Supabase. */
export async function inviteMember(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const parsed = z.object({ email: z.email("Adresse email invalide").trim().toLowerCase(), role: z.enum(["admin", "member"]) }).safeParse(formToObject(fd));
  if (!parsed.success) return zodFail(parsed.error);
  const { supabase, org, user, role, entitlements } = await getSessionContext();
  if (!isAdmin(role)) return { ok: false, error: "Seuls les administrateurs peuvent inviter des membres." };
  const { count } = await supabase.from("memberships").select("user_id", { count: "exact", head: true }).eq("organization_id", org.id);
  if ((count ?? 0) >= entitlements.maxMembers) return { ok: false, error: entitlements.maxMembers === 1 ? "Le travail en équipe est inclus dans l'offre Business." : `Limite de ${entitlements.maxMembers} utilisateurs atteinte.` };

  const admin = createAdminClient();
  let invitedId: string | null = null;
  const { data: invited, error } = await admin.auth.admin.inviteUserByEmail(parsed.data.email, { redirectTo: `${publicEnv.appUrl}/auth/callback?next=/reinitialiser-mot-de-passe` });
  if (invited?.user) invitedId = invited.user.id;
  else if (error) {
    // L'utilisateur existe déjà : on le retrouve via son profil
    const { data: existing } = await admin.from("profiles").select("id").eq("email", parsed.data.email).maybeSingle();
    if (!existing) return { ok: false, error: "Invitation impossible pour cette adresse." };
    invitedId = existing.id;
  }
  const { error: mErr } = await admin.from("memberships").upsert({ organization_id: org.id, user_id: invitedId, role: parsed.data.role }, { onConflict: "organization_id,user_id", ignoreDuplicates: true });
  if (mErr) return { ok: false, error: "Ajout du membre impossible." };
  await logActivity(supabase, { organizationId: org.id, actorId: user.id, type: "member.invited", payload: { email: parsed.data.email, role: parsed.data.role } });
  revalidatePath("/app/parametres");
  return { ok: true, message: `Invitation envoyée à ${parsed.data.email}.` };
}

export async function removeMember(userId: string): Promise<ActionResult> {
  if (!uuid.safeParse(userId).success) return { ok: false, error: "Requête invalide." };
  const { supabase, org, user, role } = await getSessionContext();
  if (!isAdmin(role)) return { ok: false, error: "Action réservée aux administrateurs." };
  if (userId === user.id) return { ok: false, error: "Vous ne pouvez pas vous retirer vous-même." };
  const { error } = await supabase.from("memberships").delete().eq("organization_id", org.id).eq("user_id", userId).neq("role", "owner");
  if (error) return { ok: false, error: "Retrait impossible." };
  await logActivity(supabase, { organizationId: org.id, actorId: user.id, type: "member.removed", payload: { user_id: userId } });
  revalidatePath("/app/parametres");
  return { ok: true, message: "Membre retiré." };
}

/** Suppression définitive de l'entreprise et de toutes ses données (droit à l'effacement). */
export async function deleteOrganization(confirmName: string): Promise<ActionResult> {
  const { org, role } = await getSessionContext();
  if (role !== "owner") return { ok: false, error: "Seul le propriétaire peut supprimer l'entreprise." };
  if (confirmName.trim() !== org.name) return { ok: false, error: "Le nom saisi ne correspond pas." };
  if (org.stripe_subscription_id && org.plan !== "none") return { ok: false, error: "Résiliez d'abord votre abonnement depuis la page Abonnement." };
  const admin = createAdminClient();
  const { data: files } = await admin.storage.from("quotes").list(org.id, { limit: 1000 });
  if (files?.length) await admin.storage.from("quotes").remove(files.map((f) => `${org.id}/${f.name}`));
  const { error } = await admin.from("organizations").delete().eq("id", org.id);
  if (error) return { ok: false, error: "Suppression impossible." };
  (await cookies()).delete(ORG_COOKIE);
  redirect("/onboarding");
}
