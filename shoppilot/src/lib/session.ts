import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";
import { getEntitlements, type Entitlements } from "@/lib/plans";
import { DEFAULT_PREFERENCES, type MemberRole, type Shop, type Workspace } from "@/lib/types";

export const WORKSPACE_COOKIE = "sp_ws";
export const SHOP_COOKIE = "sp_shop";

export interface SessionContext {
  supabase: Awaited<ReturnType<typeof createClient>>;
  user: { id: string; email: string | null; fullName: string; onboarded: boolean };
  workspace: Workspace;
  role: MemberRole;
  entitlements: Entitlements;
  workspaces: { id: string; name: string; role: MemberRole }[];
  shops: Shop[];
  /** Boutique active (sélecteur de boutique), ou null si aucune n'est connectée. */
  shop: Shop | null;
}

export const requireUser = cache(async () => {
  if (!isSupabaseConfigured()) redirect("/configuration");
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/connexion");
  return { supabase, user };
});

/**
 * Contexte complet : utilisateur, espace actif, boutiques et droits.
 * Les identifiants lus dans les cookies sont toujours revérifiés contre les
 * adhésions réelles (RLS), jamais crus sur parole.
 */
export const getSessionContext = cache(async (): Promise<SessionContext> => {
  const { supabase, user } = await requireUser();

  const [{ data: memberships }, { data: profile }] = await Promise.all([
    supabase
      .from("workspace_members")
      .select("role, workspace:workspaces(id, name, plan, plan_status, trial_ends_at, preferences, created_at)")
      .eq("user_id", user.id)
      .order("created_at", { ascending: true }),
    supabase.from("profiles").select("full_name, onboarding_completed_at").eq("id", user.id).maybeSingle(),
  ]);

  const list = (memberships ?? [])
    .map((m) => ({ role: m.role as MemberRole, ws: m.workspace as unknown as Workspace | null }))
    .filter((m): m is { role: MemberRole; ws: Workspace } => Boolean(m.ws));

  if (list.length === 0) {
    throw new Error("Aucun espace de travail associé à ce compte. Vérifiez que la migration Supabase a bien été appliquée.");
  }

  const cookieStore = await cookies();
  const wantedWs = cookieStore.get(WORKSPACE_COOKIE)?.value;
  const active = list.find((m) => m.ws.id === wantedWs) ?? list[0];
  const workspace = { ...active.ws, preferences: { ...DEFAULT_PREFERENCES, ...(active.ws.preferences ?? {}) } };

  const { data: shopRows } = await supabase
    .from("shops")
    .select("id, workspace_id, shop_domain, name, currency, timezone, shopify_plan, scopes, status, sync_status, sync_error, last_synced_at, orders_synced_since, installed_at")
    .eq("workspace_id", workspace.id)
    .neq("status", "uninstalled")
    .order("installed_at", { ascending: true });
  const shops = (shopRows ?? []) as Shop[];
  const wantedShop = cookieStore.get(SHOP_COOKIE)?.value;
  const shop = shops.find((s) => s.id === wantedShop) ?? shops[0] ?? null;

  return {
    supabase,
    user: {
      id: user.id,
      email: user.email ?? null,
      fullName: profile?.full_name || user.email?.split("@")[0] || "",
      onboarded: Boolean(profile?.onboarding_completed_at),
    },
    workspace,
    role: active.role,
    entitlements: getEntitlements(workspace),
    workspaces: list.map((m) => ({ id: m.ws.id, name: m.ws.name, role: m.role })),
    shops,
    shop,
  };
});

export function isAdmin(role: MemberRole) {
  return role === "owner" || role === "admin";
}
