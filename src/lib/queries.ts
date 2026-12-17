import "server-only";
import type { SessionContext } from "@/lib/session";

/** Modèles (id + nom) pour les sélecteurs. */
export async function templateOptions(ctx: SessionContext) {
  const { data } = await ctx.supabase.from("message_templates").select("id, name").eq("organization_id", ctx.org.id).order("created_at");
  return (data ?? []) as { id: string; name: string }[];
}

export async function clientOptions(ctx: SessionContext) {
  const { data } = await ctx.supabase.from("clients").select("id, first_name, last_name, company").eq("organization_id", ctx.org.id).order("last_name").limit(2000);
  return (data ?? []) as { id: string; first_name: string; last_name: string; company: string | null }[];
}
