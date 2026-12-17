import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";

export async function logActivity(
  supabase: SupabaseClient,
  entry: { organizationId: string; actorId: string | null; type: string; quoteId?: string | null; clientId?: string | null; payload?: Record<string, unknown> },
) {
  const { error } = await supabase.from("activity_log").insert({
    organization_id: entry.organizationId,
    actor_id: entry.actorId,
    type: entry.type,
    quote_id: entry.quoteId ?? null,
    client_id: entry.clientId ?? null,
    payload: entry.payload ?? {},
  });
  if (error) console.error("[activity_log]", entry.type, error.message);
}
