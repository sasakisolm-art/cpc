"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getSessionContext } from "@/lib/session";
import { logActivity } from "@/lib/activity";
import type { ActionResult, QuoteStatus } from "@/lib/types";
import { todayInParis } from "@/lib/utils";
import { formToObject, optionalText, uuid, zodFail } from "./helpers";

const STATUSES = ["draft", "sent", "pending", "followed_up", "accepted", "refused", "expired", "cancelled"] as const;
const dateStr = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date invalide");
const MAX_PDF = 10 * 1024 * 1024;

const quoteSchema = z
  .object({
    id: z.string().optional(),
    client_id: uuid,
    reference: z.string().trim().min(1, "Référence obligatoire").max(60),
    title: z.string().trim().min(2, "Indiquez l'objet du devis").max(200),
    service_type: optionalText(120),
    amount: z
      .string()
      .trim()
      .transform((v) => Number(v.replace(/\s/g, "").replace(",", ".")))
      .pipe(z.number({ message: "Montant invalide" }).min(0, "Montant invalide").max(10_000_000, "Montant trop élevé")),
    issued_at: dateStr,
    valid_until: z.union([dateStr, z.literal("")]).optional().transform((v) => v || null),
    sent_at: z.union([dateStr, z.literal("")]).optional().transform((v) => v || null),
    status: z.enum(STATUSES).default("draft"),
    notes: optionalText(5000),
    automation_enabled: z.string().optional().transform((v) => v === "on"),
  })
  .refine((d) => !d.valid_until || d.valid_until >= d.issued_at, { message: "La validité doit être postérieure à l'émission", path: ["valid_until"] });

function statusEventType(status: QuoteStatus) {
  return status === "sent" ? "quote.sent" : status === "accepted" ? "quote.accepted" : status === "refused" ? "quote.refused" : "quote.status_changed";
}

async function monthlyQuotaReached(supabase: Awaited<ReturnType<typeof getSessionContext>>["supabase"], orgId: string, limit: number | null) {
  if (limit === null) return false;
  const start = `${todayInParis().slice(0, 7)}-01`;
  const { count } = await supabase.from("quotes").select("id", { count: "exact", head: true }).eq("organization_id", orgId).gte("created_at", start);
  return (count ?? 0) >= limit;
}

export async function saveQuote(_: ActionResult<{ id: string }>, fd: FormData): Promise<ActionResult<{ id: string }>> {
  const parsed = quoteSchema.safeParse(formToObject(fd));
  if (!parsed.success) return zodFail(parsed.error);
  const { supabase, org, user, entitlements } = await getSessionContext();
  const { id, ...v } = parsed.data;

  const file = fd.get("pdf");
  const pdf = file instanceof File && file.size > 0 ? file : null;
  if (pdf) {
    if (pdf.type !== "application/pdf" && !pdf.name.toLowerCase().endsWith(".pdf")) return { ok: false, error: "Seuls les fichiers PDF sont acceptés.", fieldErrors: { pdf: ["Format PDF requis"] } };
    if (pdf.size > MAX_PDF) return { ok: false, error: "Le PDF ne doit pas dépasser 10 Mo.", fieldErrors: { pdf: ["10 Mo maximum"] } };
  }

  // Le client doit appartenir à l'entreprise (également garanti par la RLS)
  const { data: client } = await supabase.from("clients").select("id").eq("id", v.client_id).eq("organization_id", org.id).maybeSingle();
  if (!client) return { ok: false, error: "Client introuvable.", fieldErrors: { client_id: ["Client introuvable"] } };

  // Un devis « envoyé » a forcément une date d'envoi
  if (["sent", "pending", "followed_up"].includes(v.status) && !v.sent_at) v.sent_at = todayInParis();

  let quoteId = id;
  let previousStatus: QuoteStatus | null = null;

  if (id) {
    const { data: prev } = await supabase.from("quotes").select("status").eq("id", id).eq("organization_id", org.id).maybeSingle();
    if (!prev) return { ok: false, error: "Devis introuvable." };
    previousStatus = prev.status as QuoteStatus;
    const { error } = await supabase.from("quotes").update(v).eq("id", id).eq("organization_id", org.id);
    if (error) return { ok: false, error: error.code === "23505" ? "Cette référence est déjà utilisée." : "Impossible d'enregistrer le devis.", fieldErrors: error.code === "23505" ? { reference: ["Référence déjà utilisée"] } : undefined };
    await logActivity(supabase, { organizationId: org.id, actorId: user.id, type: "quote.updated", quoteId: id, clientId: v.client_id, payload: { reference: v.reference } });
  } else {
    if (!entitlements.active) return { ok: false, error: "Votre abonnement n'est pas actif : choisissez une offre pour créer de nouveaux devis." };
    if (await monthlyQuotaReached(supabase, org.id, entitlements.quotesPerMonth)) {
      return { ok: false, error: `Limite de ${entitlements.quotesPerMonth} devis ce mois-ci atteinte. Passez à l'offre Pro pour des devis illimités.` };
    }
    const { data, error } = await supabase
      .from("quotes")
      .insert({ ...v, organization_id: org.id, created_by: user.id })
      .select("id")
      .single();
    if (error || !data) return { ok: false, error: error?.code === "23505" ? "Cette référence est déjà utilisée." : "Impossible de créer le devis.", fieldErrors: error?.code === "23505" ? { reference: ["Référence déjà utilisée"] } : undefined };
    quoteId = data.id;
    await logActivity(supabase, { organizationId: org.id, actorId: user.id, type: "quote.created", quoteId, clientId: v.client_id, payload: { reference: v.reference, amount: v.amount } });
  }

  if (previousStatus !== v.status && v.status !== "draft") {
    await logActivity(supabase, { organizationId: org.id, actorId: user.id, type: statusEventType(v.status), quoteId, clientId: v.client_id, payload: { reference: v.reference, from: previousStatus, to: v.status } });
  }

  if (pdf && quoteId) {
    const path = `${org.id}/${quoteId}.pdf`;
    const { error: upErr } = await supabase.storage.from("quotes").upload(path, pdf, { contentType: "application/pdf", upsert: true });
    if (upErr) return { ok: false, error: "Devis enregistré, mais l'import du PDF a échoué.", data: { id: quoteId } };
    await supabase.from("quotes").update({ pdf_path: path }).eq("id", quoteId);
  }

  revalidatePath("/app/devis");
  revalidatePath("/app");
  return { ok: true, message: id ? "Devis mis à jour." : "Devis créé.", data: { id: quoteId! } };
}

export async function updateQuoteStatus(id: string, status: QuoteStatus): Promise<ActionResult> {
  if (!uuid.safeParse(id).success || !STATUSES.includes(status)) return { ok: false, error: "Requête invalide." };
  const { supabase, org, user } = await getSessionContext();
  const { data: q } = await supabase.from("quotes").select("status, sent_at, reference, client_id").eq("id", id).eq("organization_id", org.id).maybeSingle();
  if (!q) return { ok: false, error: "Devis introuvable." };
  const patch: Record<string, unknown> = { status };
  if (["sent", "pending", "followed_up"].includes(status) && !q.sent_at) patch.sent_at = todayInParis();
  const { error } = await supabase.from("quotes").update(patch).eq("id", id).eq("organization_id", org.id);
  if (error) return { ok: false, error: "Mise à jour impossible." };
  await logActivity(supabase, { organizationId: org.id, actorId: user.id, type: statusEventType(status), quoteId: id, clientId: q.client_id, payload: { reference: q.reference, from: q.status, to: status } });
  revalidatePath("/app/devis");
  revalidatePath(`/app/devis/${id}`);
  revalidatePath("/app");
  return { ok: true, message: "Statut mis à jour." };
}

export async function toggleQuoteAutomation(id: string, enabled: boolean): Promise<ActionResult> {
  if (!uuid.safeParse(id).success) return { ok: false, error: "Requête invalide." };
  const { supabase, org } = await getSessionContext();
  const { error } = await supabase.from("quotes").update({ automation_enabled: enabled }).eq("id", id).eq("organization_id", org.id);
  if (error) return { ok: false, error: "Mise à jour impossible." };
  revalidatePath(`/app/devis/${id}`);
  return { ok: true, message: enabled ? "Relances automatiques activées pour ce devis." : "Relances automatiques suspendues pour ce devis." };
}

export async function deleteQuote(id: string): Promise<ActionResult> {
  if (!uuid.safeParse(id).success) return { ok: false, error: "Requête invalide." };
  const { supabase, org, user } = await getSessionContext();
  const { data: q } = await supabase.from("quotes").select("reference, pdf_path, client_id").eq("id", id).eq("organization_id", org.id).maybeSingle();
  if (!q) return { ok: false, error: "Devis introuvable." };
  if (q.pdf_path) await supabase.storage.from("quotes").remove([q.pdf_path]);
  const { error } = await supabase.from("quotes").delete().eq("id", id).eq("organization_id", org.id);
  if (error) return { ok: false, error: "Suppression impossible." };
  await logActivity(supabase, { organizationId: org.id, actorId: user.id, type: "quote.deleted", clientId: q.client_id, payload: { reference: q.reference } });
  revalidatePath("/app/devis");
  redirect("/app/devis?supprime=1");
}

/** Prochaine référence suggérée : D-AAAA-NNN. */
export async function suggestReference(): Promise<string> {
  const { supabase, org } = await getSessionContext();
  const year = todayInParis().slice(0, 4);
  const { count } = await supabase.from("quotes").select("id", { count: "exact", head: true }).eq("organization_id", org.id).like("reference", `D-${year}-%`);
  return `D-${year}-${String((count ?? 0) + 1).padStart(3, "0")}`;
}
