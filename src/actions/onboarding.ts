"use server";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { z } from "zod";
import { requireUser, ORG_COOKIE } from "@/lib/session";
import type { ActionResult } from "@/lib/types";
import { formToObject, optionalEmail, optionalText, zodFail } from "./helpers";

const schema = z.object({
  name: z.string().trim().min(2, "Indiquez le nom de votre entreprise").max(160),
  trade: optionalText(120),
  email: optionalEmail,
  phone: optionalText(40),
  address: optionalText(300),
  legal_id: optionalText(40),
});

export async function createOrganization(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const parsed = schema.safeParse(formToObject(fd));
  if (!parsed.success) return zodFail(parsed.error);
  const { supabase, user } = await requireUser();

  // Une seule entreprise par compte hors offre Business (multi-entreprises)
  const { data: existing } = await supabase.from("memberships").select("role, organization:organizations(plan)").eq("user_id", user.id);
  if (existing && existing.length > 0) {
    const hasBusiness = existing.some((m) => (m.organization as unknown as { plan: string } | null)?.plan === "business" && m.role === "owner");
    if (!hasBusiness) return { ok: false, error: "La gestion de plusieurs entreprises est incluse dans l'offre Business." };
  }

  const d = parsed.data;
  const { data: orgId, error } = await supabase.rpc("create_organization", {
    p_name: d.name,
    p_trade: d.trade,
    p_email: d.email ?? user.email,
    p_phone: d.phone,
    p_address: d.address,
    p_legal_id: d.legal_id,
  });
  if (error || !orgId) return { ok: false, error: "Impossible de créer l'entreprise. Réessayez." };

  await supabase.from("organizations").update({ onboarding_completed: true }).eq("id", orgId);
  (await cookies()).set(ORG_COOKIE, String(orgId), { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 365 });
  redirect("/app?bienvenue=1");
}
