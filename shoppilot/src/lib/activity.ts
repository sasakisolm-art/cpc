import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";

/** Journal d'activité (page Historique). Écrit par le serveur uniquement. */
export async function logActivity(entry: {
  workspaceId: string;
  shopId?: string | null;
  userId?: string | null;
  action: string;
  summary: string;
  details?: Record<string, unknown>;
}) {
  try {
    const admin = createAdminClient();
    const { error } = await admin.from("activity_log").insert({
      workspace_id: entry.workspaceId,
      shop_id: entry.shopId ?? null,
      user_id: entry.userId ?? null,
      action: entry.action,
      summary: entry.summary,
      details: entry.details ?? {},
    });
    if (error) console.error("[activity] insertion impossible", error.message);
  } catch (e) {
    // Le journal ne doit jamais faire échouer l'action principale, mais l'erreur est tracée.
    console.error("[activity] erreur", e);
  }
}
