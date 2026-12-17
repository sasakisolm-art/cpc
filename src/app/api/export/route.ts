import { NextResponse } from "next/server";
import { getSessionContext, isAdmin } from "@/lib/session";
import { logActivity } from "@/lib/activity";

export const dynamic = "force-dynamic";

/** Export RGPD (droit à la portabilité) de toutes les données de l'entreprise active. */
export async function GET() {
  const { supabase, org, role, user } = await getSessionContext();
  if (!isAdmin(role)) return NextResponse.json({ error: "Réservé aux administrateurs" }, { status: 403 });

  const tables = ["clients", "quotes", "followups", "message_templates", "automation_steps", "activity_log"] as const;
  const result: Record<string, unknown> = { exported_at: new Date().toISOString(), organization: org };
  for (const t of tables) {
    const { data } = await supabase.from(t).select("*").eq("organization_id", org.id);
    result[t] = data ?? [];
  }
  await logActivity(supabase, { organizationId: org.id, actorId: user.id, type: "data.exported" });
  return new NextResponse(JSON.stringify(result, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="relance-pro-export-${new Date().toISOString().slice(0, 10)}.json"`,
    },
  });
}
