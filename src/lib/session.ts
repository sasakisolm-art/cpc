import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";
import { getEntitlements, type Entitlements } from "@/lib/plans";
import type { MemberRole, Organization } from "@/lib/types";

export const ORG_COOKIE = "rp_org";

export interface SessionContext {
  supabase: Awaited<ReturnType<typeof createClient>>;
  user: { id: string; email: string | null; fullName: string };
  org: Organization;
  role: MemberRole;
  entitlements: Entitlements;
  organizations: { id: string; name: string; role: MemberRole }[];
}

/** Utilisateur connecté ou redirection vers la connexion. */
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
 * Contexte complet (utilisateur + entreprise active + droits).
 * L'entreprise active est lue dans un cookie puis vérifiée contre les adhésions réelles.
 */
export const getSessionContext = cache(async (): Promise<SessionContext> => {
  const { supabase, user } = await requireUser();
  const { data: memberships } = await supabase
    .from("memberships")
    .select("role, organization:organizations(*)")
    .eq("user_id", user.id)
    .order("created_at", { ascending: true });

  const list = (memberships ?? [])
    .map((m) => ({ role: m.role as MemberRole, org: m.organization as unknown as Organization | null }))
    .filter((m): m is { role: MemberRole; org: Organization } => Boolean(m.org));

  if (list.length === 0) redirect("/onboarding");

  const cookieStore = await cookies();
  const wanted = cookieStore.get(ORG_COOKIE)?.value;
  const active = list.find((m) => m.org.id === wanted) ?? list[0];

  const { data: profile } = await supabase.from("profiles").select("full_name").eq("id", user.id).maybeSingle();

  return {
    supabase,
    user: { id: user.id, email: user.email ?? null, fullName: profile?.full_name || user.email?.split("@")[0] || "" },
    org: active.org,
    role: active.role,
    entitlements: getEntitlements(active.org),
    organizations: list.map((m) => ({ id: m.org.id, name: m.org.name, role: m.role })),
  };
});

export function isAdmin(role: MemberRole) {
  return role === "owner" || role === "admin";
}
