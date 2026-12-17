import { NextResponse, type NextRequest } from "next/server";
import { Webhook } from "svix";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

interface ResendEvent {
  type: string;
  created_at: string;
  data: { email_id?: string };
}

const STATUS_BY_EVENT: Record<string, "delivered" | "bounced" | "failed"> = {
  "email.delivered": "delivered",
  "email.bounced": "bounced",
  "email.complained": "bounced",
  "email.failed": "failed",
};

/** Statuts de délivrabilité envoyés par Resend (signés via Svix). */
export async function POST(req: NextRequest) {
  const secret = process.env.RESEND_WEBHOOK_SECRET;
  if (!secret) return NextResponse.json({ error: "Webhook non configuré" }, { status: 400 });

  const payload = await req.text();
  let event: ResendEvent;
  try {
    event = new Webhook(secret).verify(payload, {
      "svix-id": req.headers.get("svix-id") ?? "",
      "svix-timestamp": req.headers.get("svix-timestamp") ?? "",
      "svix-signature": req.headers.get("svix-signature") ?? "",
    }) as unknown as ResendEvent;
  } catch {
    return NextResponse.json({ error: "Signature invalide" }, { status: 400 });
  }

  const status = STATUS_BY_EVENT[event.type];
  const emailId = event.data?.email_id;
  if (status && emailId) {
    const db = createAdminClient();
    const update: Record<string, string> = { status };
    if (status === "delivered") update.delivered_at = event.created_at ?? new Date().toISOString();
    else update.error = event.type === "email.complained" ? "Signalé comme indésirable" : "Adresse rejetée par le serveur destinataire";
    // Un statut « delivered » ne doit pas écraser un rejet ultérieur et inversement : on ne met à jour que depuis sending/sent.
    await db.from("followups").update(update).eq("provider_message_id", emailId).in("status", ["sending", "sent", "delivered"]);
  }
  return NextResponse.json({ received: true });
}
