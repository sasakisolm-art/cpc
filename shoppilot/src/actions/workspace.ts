"use server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { logActivity } from "@/lib/activity";
import { getSessionContext, isAdmin, SHOP_COOKIE, WORKSPACE_COOKIE } from "@/lib/session";
import { createAdminClient } from "@/lib/supabase/admin";
import type { ActionResult } from "@/lib/types";
import { formToObject, zodFail } from "./helpers";

const cookieOpts = { httpOnly: true, sameSite: "lax" as const, secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 365 };

/** Sélecteur de boutique : la boutique doit appartenir à l'espace actif. */
export async function selectShop(shopId: string) {
  const ctx = await getSessionContext();
  if (!ctx.shops.some((s) => s.id === shopId)) return;
  (await cookies()).set(SHOP_COOKIE, shopId, cookieOpts);
  revalidatePath("/app", "layout");
}

export async function selectWorkspace(workspaceId: string) {
  const ctx = await getSessionContext();
  if (!ctx.workspaces.some((w) => w.id === workspaceId)) return;
  const store = await cookies();
  store.set(WORKSPACE_COOKIE, workspaceId, cookieOpts);
  store.delete(SHOP_COOKIE);
  revalidatePath("/app", "layout");
}

export async function updateProfile(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const parsed = z.object({ full_name: z.string().trim().min(2, "Indiquez votre nom").max(120) }).safeParse(formToObject(fd));
  if (!parsed.success) return zodFail(parsed.error);
  const ctx = await getSessionContext();
  const { error } = await ctx.supabase.from("profiles").update({ full_name: parsed.data.full_name }).eq("id", ctx.user.id);
  if (error) return { ok: false, error: "Enregistrement impossible." };
  revalidatePath("/app", "layout");
  return { ok: true, message: "Profil mis à jour." };
}

export async function updateWorkspace(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const parsed = z.object({ name: z.string().trim().min(1, "Nom requis").max(120) }).safeParse(formToObject(fd));
  if (!parsed.success) return zodFail(parsed.error);
  const ctx = await getSessionContext();
  if (!isAdmin(ctx.role)) return { ok: false, error: "Seuls les administrateurs peuvent modifier l'entreprise." };
  const { error } = await ctx.supabase.from("workspaces").update({ name: parsed.data.name }).eq("id", ctx.workspace.id);
  if (error) return { ok: false, error: "Enregistrement impossible." };
  revalidatePath("/app", "layout");
  return { ok: true, message: "Entreprise mise à jour." };
}

const preferencesSchema = z.object({
  low_stock_threshold: z.coerce.number().int().min(0, "Valeur positive").max(10000),
  insights_language: z.enum(["fr", "en"]),
  weekly_report: z.enum(["on", "off"]).optional(),
});

export async function updatePreferences(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const parsed = preferencesSchema.safeParse(formToObject(fd));
  if (!parsed.success) return zodFail(parsed.error);
  const ctx = await getSessionContext();
  if (!isAdmin(ctx.role)) return { ok: false, error: "Seuls les administrateurs peuvent modifier les préférences." };
  const preferences = {
    ...ctx.workspace.preferences,
    low_stock_threshold: parsed.data.low_stock_threshold,
    insights_language: parsed.data.insights_language,
    weekly_report: parsed.data.weekly_report === "on",
  };
  const { error } = await ctx.supabase.from("workspaces").update({ preferences }).eq("id", ctx.workspace.id);
  if (error) return { ok: false, error: "Enregistrement impossible." };
  revalidatePath("/app", "layout");
  return { ok: true, message: "Préférences enregistrées." };
}

/** Fin de l'onboarding (étape 4 → 5). */
export async function completeOnboarding(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const parsed = preferencesSchema.safeParse(formToObject(fd));
  if (!parsed.success) return zodFail(parsed.error);
  const ctx = await getSessionContext();
  if (isAdmin(ctx.role)) {
    await ctx.supabase
      .from("workspaces")
      .update({
        preferences: {
          ...ctx.workspace.preferences,
          low_stock_threshold: parsed.data.low_stock_threshold,
          insights_language: parsed.data.insights_language,
          weekly_report: parsed.data.weekly_report === "on",
        },
      })
      .eq("id", ctx.workspace.id);
  }
  const { error } = await ctx.supabase.from("profiles").update({ onboarding_completed_at: new Date().toISOString() }).eq("id", ctx.user.id);
  if (error) return { ok: false, error: "Enregistrement impossible." };
  redirect("/app?bienvenue=1");
}

/**
 * Déconnexion d'une boutique : suppression du jeton chiffré côté ShopPilot.
 * Les données synchronisées sont conservées jusqu'à la désinstallation de l'app
 * (le webhook shop/redact les efface alors définitivement).
 */
export async function disconnectShop(shopId: string): Promise<ActionResult> {
  const ctx = await getSessionContext();
  if (!isAdmin(ctx.role)) return { ok: false, error: "Seuls les administrateurs peuvent déconnecter une boutique." };
  const shop = ctx.shops.find((s) => s.id === shopId);
  if (!shop) return { ok: false, error: "Boutique introuvable." };
  const admin = createAdminClient();
  await admin.from("shop_credentials").delete().eq("shop_id", shop.id);
  const { error } = await admin.from("shops").update({ status: "needs_reauth", sync_error: "Boutique déconnectée manuellement." }).eq("id", shop.id);
  if (error) return { ok: false, error: "Déconnexion impossible." };
  await logActivity({ workspaceId: ctx.workspace.id, shopId: shop.id, userId: ctx.user.id, action: "shop.disconnected", summary: `Boutique ${shop.shop_domain} déconnectée` });
  revalidatePath("/app", "layout");
  return { ok: true, message: "Boutique déconnectée. Pour supprimer l'accès côté Shopify, désinstallez aussi l'application depuis votre admin Shopify." };
}

/** Suppression des données synchronisées d'une boutique (RGPD / gestion des données). */
export async function deleteShopData(shopId: string): Promise<ActionResult> {
  const ctx = await getSessionContext();
  if (ctx.role !== "owner") return { ok: false, error: "Seul le propriétaire peut supprimer les données." };
  const shop = ctx.shops.find((s) => s.id === shopId);
  if (!shop) return { ok: false, error: "Boutique introuvable." };
  const admin = createAdminClient();
  const { error } = await admin.from("shops").delete().eq("id", shop.id).eq("workspace_id", ctx.workspace.id);
  if (error) return { ok: false, error: "Suppression impossible." };
  await logActivity({ workspaceId: ctx.workspace.id, userId: ctx.user.id, action: "shop.data_deleted", summary: `Données de ${shop.shop_domain} supprimées` });
  (await cookies()).delete(SHOP_COOKIE);
  revalidatePath("/app", "layout");
  return { ok: true, message: "Les données de la boutique ont été supprimées." };
}

/** Suppression définitive du compte (et des espaces dont l'utilisateur est seul propriétaire). */
export async function deleteAccount(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const ctx = await getSessionContext();
  if (String(fd.get("confirm") ?? "").trim().toUpperCase() !== "SUPPRIMER") {
    return { ok: false, error: "Tapez SUPPRIMER pour confirmer." };
  }
  const admin = createAdminClient();
  const { data: owned } = await admin.from("workspace_members").select("workspace_id").eq("user_id", ctx.user.id).eq("role", "owner");
  for (const row of owned ?? []) {
    const { count } = await admin.from("workspace_members").select("user_id", { count: "exact", head: true }).eq("workspace_id", row.workspace_id).eq("role", "owner");
    if ((count ?? 0) <= 1) await admin.from("workspaces").delete().eq("id", row.workspace_id);
  }
  const { error } = await admin.auth.admin.deleteUser(ctx.user.id);
  if (error) return { ok: false, error: "Suppression impossible. Contactez le support." };
  await ctx.supabase.auth.signOut();
  redirect("/?compte=supprime");
}
