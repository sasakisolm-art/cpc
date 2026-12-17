import "server-only";
import { cookies } from "next/headers";
import type { SupabaseClient } from "@supabase/supabase-js";
import { WORKSPACE_COOKIE } from "@/lib/session";
import type { MemberRole } from "@/lib/types";

/** Espace de travail actif de l'utilisateur pour une route API (vérifié par la RLS). */
export async function resolveWorkspace(supabase: SupabaseClient, userId: string) {
  const { data } = await supabase
    .from("workspace_members")
    .select("workspace_id, role, workspace:workspaces(id, plan, plan_status, trial_ends_at)")
    .eq("user_id", userId)
    .order("created_at", { ascending: true });
  const list = data ?? [];
  if (!list.length) return null;
  const wanted = (await cookies()).get(WORKSPACE_COOKIE)?.value;
  const m = list.find((x) => x.workspace_id === wanted) ?? list[0];
  return {
    id: m.workspace_id as string,
    role: m.role as MemberRole,
    workspace: m.workspace as unknown as { id: string; plan: "trial" | "starter" | "pro" | "business"; plan_status: "trialing" | "active" | "past_due" | "canceled"; trial_ends_at: string },
  };
}
