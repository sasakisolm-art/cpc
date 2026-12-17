import { NextResponse } from "next/server";
import { verifyUnsubscribeToken } from "@/lib/unsubscribe";
import { createAdminClient } from "@/lib/supabase/admin";
import { logActivity } from "@/lib/activity";

/** Désinscription « en un clic » (RFC 8058) déclenchée par les messageries (Gmail, Outlook…). */
export async function POST(_req: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const clientId = verifyUnsubscribeToken(token);
  if (!clientId) return NextResponse.json({ error: "Lien invalide" }, { status: 400 });
  const db = createAdminClient();
  const { data } = await db
    .from("clients")
    .update({ do_not_contact: true, do_not_contact_at: new Date().toISOString(), do_not_contact_source: "unsubscribe_link" })
    .eq("id", clientId)
    .eq("do_not_contact", false)
    .select("organization_id")
    .maybeSingle();
  if (data) await logActivity(db, { organizationId: data.organization_id, actorId: null, type: "client.opted_out", clientId, payload: { source: "one_click" } });
  return NextResponse.json({ ok: true });
}

export async function GET(req: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  return NextResponse.redirect(new URL(`/desinscription/${encodeURIComponent(token)}`, req.url));
}
