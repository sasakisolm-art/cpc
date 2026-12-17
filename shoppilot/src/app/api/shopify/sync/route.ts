import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { logActivity } from "@/lib/activity";
import { createClient } from "@/lib/supabase/server";
import { syncShop } from "@/lib/shopify/sync";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

const bodySchema = z.object({ shopId: z.uuid(), trigger: z.enum(["install", "manual"]).default("manual") });

/** Lance une synchronisation pour une boutique de l'espace de l'utilisateur. */
export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ ok: false, error: "Non authentifié." }, { status: 401 });

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ ok: false, error: "Requête invalide." }, { status: 400 });

  // La RLS garantit que la boutique appartient à un espace dont l'utilisateur est membre.
  const { data: shop } = await supabase.from("shops").select("id, workspace_id, shop_domain").eq("id", parsed.data.shopId).maybeSingle();
  if (!shop) return NextResponse.json({ ok: false, error: "Boutique introuvable." }, { status: 404 });

  const result = await syncShop(shop.id, parsed.data.trigger);
  await logActivity({
    workspaceId: shop.workspace_id,
    shopId: shop.id,
    userId: user.id,
    action: result.ok ? "sync.success" : "sync.error",
    summary: result.ok
      ? `Synchronisation terminée : ${result.products} produits, ${result.orders} commandes`
      : `Échec de la synchronisation : ${result.error}`,
  });
  return NextResponse.json(result, { status: result.ok ? 200 : 422 });
}
