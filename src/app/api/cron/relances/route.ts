import { NextResponse, type NextRequest } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { runAutomations } from "@/lib/automation-runner";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

function authorized(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const given = Buffer.from(req.headers.get("authorization") ?? "");
  const expected = Buffer.from(`Bearer ${secret}`);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

/** Appelée chaque jour par Vercel Cron (voir vercel.json). */
export async function GET(req: NextRequest) {
  if (!authorized(req)) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  try {
    const report = await runAutomations();
    console.info("[cron relances]", JSON.stringify(report));
    return NextResponse.json(report);
  } catch (e) {
    console.error("[cron relances]", e);
    return NextResponse.json({ error: "Erreur lors de l'exécution" }, { status: 500 });
  }
}
