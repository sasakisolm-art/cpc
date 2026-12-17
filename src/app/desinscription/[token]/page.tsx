import { XCircle } from "lucide-react";
import { Logo } from "@/components/logo";
import { verifyUnsubscribeToken } from "@/lib/unsubscribe";
import { createAdminClient } from "@/lib/supabase/admin";
import { logActivity } from "@/lib/activity";
import { UnsubscribeButton } from "./button";

export const metadata = { title: "Ne plus être contacté", robots: { index: false } };
export const dynamic = "force-dynamic";

async function optOut(token: string): Promise<boolean> {
  "use server";
  const clientId = verifyUnsubscribeToken(token);
  if (!clientId) return false;
  const db = createAdminClient();
  const { data } = await db
    .from("clients")
    .update({ do_not_contact: true, do_not_contact_at: new Date().toISOString(), do_not_contact_source: "unsubscribe_link" })
    .eq("id", clientId)
    .eq("do_not_contact", false)
    .select("organization_id")
    .maybeSingle();
  if (data) await logActivity(db, { organizationId: data.organization_id, actorId: null, type: "client.opted_out", clientId, payload: { source: "unsubscribe_link" } });
  return true;
}

/** Page publique de désinscription : confirmation par un clic (pas d'action sur simple GET, qui peut être déclenché par les antivirus). */
export default async function UnsubscribePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const valid = Boolean(verifyUnsubscribeToken(token));
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-8 px-4">
      <Logo />
      <div className="w-full max-w-md rounded-2xl border border-border bg-white p-8 text-center shadow-sm">
        {valid ? (
          <UnsubscribeButton action={optOut.bind(null, token)} />
        ) : (
          <>
            <XCircle className="mx-auto size-10 text-danger" />
            <h1 className="mt-3 text-lg font-semibold">Lien invalide</h1>
            <p className="mt-1 text-sm text-muted-foreground">Ce lien de désinscription n&apos;est pas valide. Contactez directement l&apos;entreprise qui vous a écrit.</p>
          </>
        )}
      </div>
    </div>
  );
}
