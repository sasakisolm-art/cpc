import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

/** Redirige vers une URL signée (60 s) du PDF, après contrôle d'accès RLS. */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: quote } = await supabase.from("quotes").select("pdf_path").eq("id", id).maybeSingle();
  if (!quote?.pdf_path) return NextResponse.json({ error: "PDF introuvable" }, { status: 404 });
  const { data, error } = await supabase.storage.from("quotes").createSignedUrl(quote.pdf_path, 60);
  if (error || !data) return NextResponse.json({ error: "Accès impossible" }, { status: 403 });
  return NextResponse.redirect(data.signedUrl);
}
