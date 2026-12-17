import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { publicEnv } from "@/lib/env";

function secret() {
  const s = process.env.UNSUBSCRIBE_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!s) throw new Error("UNSUBSCRIBE_SECRET manquant");
  return s;
}

function sign(clientId: string) {
  return createHmac("sha256", secret()).update(`unsubscribe:${clientId}`).digest("base64url").slice(0, 32);
}

/** Jeton signé, non devinable, permettant à un destinataire de s'opposer aux relances. */
export function unsubscribeToken(clientId: string) {
  return `${Buffer.from(clientId).toString("base64url")}.${sign(clientId)}`;
}

export function unsubscribeUrl(clientId: string) {
  return `${publicEnv.appUrl}/desinscription/${unsubscribeToken(clientId)}`;
}

/** URL acceptant le POST « one-click » (en-tête List-Unsubscribe-Post). */
export function oneClickUnsubscribeUrl(clientId: string) {
  return `${publicEnv.appUrl}/api/unsubscribe/${unsubscribeToken(clientId)}`;
}

export function verifyUnsubscribeToken(token: string): string | null {
  const [idPart, sig] = token.split(".");
  if (!idPart || !sig) return null;
  let clientId: string;
  try {
    clientId = Buffer.from(idPart, "base64url").toString("utf8");
  } catch {
    return null;
  }
  if (!/^[0-9a-f-]{36}$/i.test(clientId)) return null;
  const expected = Buffer.from(sign(clientId));
  const given = Buffer.from(sig);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  return clientId;
}
