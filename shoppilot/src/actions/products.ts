"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { logActivity } from "@/lib/activity";
import { AIError, getAIProvider } from "@/lib/ai/provider";
import {
  buildDescriptionHtml,
  buildProductPrompt,
  LANGUAGES,
  PRODUCT_CONTENT_SYSTEM,
  productContentSchema,
  SECTION_LABELS,
  TONES,
  type LanguageId,
  type ProductContent,
} from "@/lib/ai/product-content";
import { serverConfig } from "@/lib/env";
import { quotaWindowStart } from "@/lib/plans";
import { getSessionContext, isAdmin } from "@/lib/session";
import { createAdminClient } from "@/lib/supabase/admin";
import { shopifyGraphQL, ShopifyApiError } from "@/lib/shopify/client";
import { PRODUCT_UPDATE_MUTATION } from "@/lib/shopify/queries";
import type { ActionResult } from "@/lib/types";
import { stripHtml } from "@/lib/utils";

const generateSchema = z.object({
  productId: z.uuid(),
  tone: z.enum(TONES.map((t) => t.id) as [string, ...string[]]),
  language: z.enum(LANGUAGES.map((l) => l.id) as [string, ...string[]]),
});

export interface GenerationPayload {
  id: string;
  content: ProductContent;
  remaining: number;
  model: string;
}

export async function getQuotaUsage() {
  const ctx = await getSessionContext();
  const { count } = await ctx.supabase
    .from("ai_generations")
    .select("id", { count: "exact", head: true })
    .eq("workspace_id", ctx.workspace.id)
    .gte("created_at", quotaWindowStart());
  return { used: count ?? 0, limit: ctx.entitlements.limits.aiGenerationsPerMonth };
}

/** Génère une proposition de fiche produit. Rien n'est publié sur Shopify à ce stade. */
export async function generateProductContent(input: z.input<typeof generateSchema>): Promise<ActionResult<GenerationPayload>> {
  const parsed = generateSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Paramètres invalides." };
  if (!serverConfig.ai) return { ok: false, error: "Le service d'IA n'est pas configuré (clé d'API manquante)." };

  const ctx = await getSessionContext();
  if (!ctx.entitlements.active) return { ok: false, error: "Votre période d'essai est terminée. Choisissez une offre pour continuer." };

  const { used, limit } = await getQuotaUsage();
  if (used >= limit) return { ok: false, error: `Quota mensuel atteint (${limit} générations). Il se réinitialise le 1er du mois.` };

  const { data: product } = await ctx.supabase
    .from("products")
    .select("id, shop_id, workspace_id, title, description_html, vendor, product_type, tags, price_min, price_max, seo_title, seo_description, shops(currency)")
    .eq("id", parsed.data.productId)
    .eq("workspace_id", ctx.workspace.id)
    .maybeSingle();
  if (!product) return { ok: false, error: "Produit introuvable." };

  const { data: variants } = await ctx.supabase.from("product_variants").select("title, sku").eq("product_id", product.id).limit(30);
  const currency = (product.shops as unknown as { currency: string } | null)?.currency ?? "EUR";

  try {
    const ai = await getAIProvider();
    const result = await ai.generateStructured({
      system: PRODUCT_CONTENT_SYSTEM,
      prompt: buildProductPrompt(
        {
          title: product.title,
          description: stripHtml(product.description_html).slice(0, 8000),
          vendor: product.vendor,
          productType: product.product_type,
          tags: product.tags ?? [],
          priceMin: product.price_min === null ? null : Number(product.price_min),
          priceMax: product.price_max === null ? null : Number(product.price_max),
          currency,
          variants: (variants ?? []).map((v) => v.title).filter((t): t is string => Boolean(t && t !== "Default Title")),
          seoTitle: product.seo_title,
          seoDescription: product.seo_description,
        },
        parsed.data.tone as (typeof TONES)[number]["id"],
        parsed.data.language as LanguageId,
      ),
      schema: productContentSchema,
      schemaName: "product_content",
    });

    const { data: gen, error } = await ctx.supabase
      .from("ai_generations")
      .insert({
        workspace_id: ctx.workspace.id,
        shop_id: product.shop_id,
        product_id: product.id,
        user_id: ctx.user.id,
        tone: parsed.data.tone,
        language: parsed.data.language,
        output: result.data,
        provider: result.provider,
        model: result.model,
        input_tokens: result.inputTokens,
        output_tokens: result.outputTokens,
      })
      .select("id")
      .single();
    if (error || !gen) return { ok: false, error: "La génération a réussi mais n'a pas pu être enregistrée." };

    await logActivity({
      workspaceId: ctx.workspace.id,
      shopId: product.shop_id,
      userId: ctx.user.id,
      action: "ai.product_generated",
      summary: `Fiche IA générée pour « ${product.title} »`,
      details: { generation_id: gen.id, tone: parsed.data.tone, language: parsed.data.language },
    });
    return { ok: true, data: { id: gen.id, content: result.data, remaining: Math.max(0, limit - used - 1), model: result.model } };
  } catch (e) {
    if (e instanceof AIError) return { ok: false, error: e.message };
    console.error("[ai] génération", e);
    return { ok: false, error: "La génération a échoué. Réessayez." };
  }
}

const saveSchema = z.object({ generationId: z.uuid(), content: productContentSchema });

/** Enregistre la version modifiée par l'utilisateur (brouillon ShopPilot, pas Shopify). */
export async function saveGeneration(input: z.input<typeof saveSchema>): Promise<ActionResult> {
  const parsed = saveSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Contenu invalide : vérifiez les longueurs (meta title 70, meta description 160 caractères)." };
  const ctx = await getSessionContext();
  const { data, error } = await ctx.supabase
    .from("ai_generations")
    .update({ output: parsed.data.content, status: "saved" })
    .eq("id", parsed.data.generationId)
    .eq("workspace_id", ctx.workspace.id)
    .neq("status", "published")
    .select("id");
  if (error || !data?.length) return { ok: false, error: "Enregistrement impossible." };
  return { ok: true, message: "Brouillon enregistré dans ShopPilot." };
}

const publishSchema = z.object({
  generationId: z.uuid(),
  content: productContentSchema,
  fields: z.object({ title: z.boolean(), description: z.boolean(), seo: z.boolean() }),
  confirmed: z.literal(true),
});

/**
 * Publie la fiche sur Shopify. Appelée uniquement après confirmation explicite
 * de l'utilisateur (dialogue récapitulatif) : `confirmed` doit valoir true.
 */
export async function publishGeneration(input: z.input<typeof publishSchema>): Promise<ActionResult> {
  const parsed = publishSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Publication non confirmée ou contenu invalide." };
  const { fields, content } = parsed.data;
  if (!fields.title && !fields.description && !fields.seo) return { ok: false, error: "Sélectionnez au moins un élément à publier." };

  const ctx = await getSessionContext();
  if (!isAdmin(ctx.role)) return { ok: false, error: "Seuls les administrateurs peuvent publier sur Shopify." };

  const { data: gen } = await ctx.supabase
    .from("ai_generations")
    .select("id, language, product_id, shop_id, products(id, shopify_id, title, description_html, seo_title, seo_description)")
    .eq("id", parsed.data.generationId)
    .eq("workspace_id", ctx.workspace.id)
    .maybeSingle();
  const product = gen?.products as unknown as {
    id: string;
    shopify_id: number;
    title: string;
    description_html: string | null;
    seo_title: string | null;
    seo_description: string | null;
  } | null;
  if (!gen || !product) return { ok: false, error: "Génération ou produit introuvable." };
  const shop = ctx.shops.find((s) => s.id === gen.shop_id);
  if (!shop || shop.status !== "active") return { ok: false, error: "La boutique doit être connectée pour publier." };

  const update: Record<string, unknown> = { id: `gid://shopify/Product/${product.shopify_id}` };
  const descriptionHtml = buildDescriptionHtml(content, SECTION_LABELS[(gen.language as LanguageId) ?? "fr"] ?? SECTION_LABELS.fr);
  if (fields.title) update.title = content.title;
  if (fields.description) update.descriptionHtml = descriptionHtml;
  if (fields.seo) update.seo = { title: content.meta_title, description: content.meta_description };

  try {
    const data: { productUpdate: { product: { updatedAt: string } | null; userErrors: { field: string[] | null; message: string }[] } } = await shopifyGraphQL(
      shop,
      PRODUCT_UPDATE_MUTATION,
      { product: update },
    );
    if (data.productUpdate.userErrors.length) {
      return { ok: false, error: `Shopify a refusé la mise à jour : ${data.productUpdate.userErrors.map((e) => e.message).join(", ")}` };
    }

    const admin = createAdminClient();
    await admin
      .from("products")
      .update({
        ...(fields.title ? { title: content.title } : {}),
        ...(fields.description ? { description_html: descriptionHtml } : {}),
        ...(fields.seo ? { seo_title: content.meta_title, seo_description: content.meta_description } : {}),
        shopify_updated_at: data.productUpdate.product?.updatedAt ?? new Date().toISOString(),
      })
      .eq("id", product.id);
    await ctx.supabase.from("ai_generations").update({ output: content, status: "published", published_at: new Date().toISOString() }).eq("id", gen.id);

    await logActivity({
      workspaceId: ctx.workspace.id,
      shopId: shop.id,
      userId: ctx.user.id,
      action: "product.published",
      summary: `Fiche « ${fields.title ? content.title : product.title} » publiée sur Shopify`,
      details: {
        generation_id: gen.id,
        fields,
        before: { title: product.title, description_html: product.description_html, seo_title: product.seo_title, seo_description: product.seo_description },
      },
    });
    revalidatePath(`/app/produits/${product.id}`);
    revalidatePath("/app/produits");
    return { ok: true, message: "Fiche publiée sur Shopify." };
  } catch (e) {
    if (e instanceof ShopifyApiError) return { ok: false, error: e.message };
    console.error("[products] publication", e);
    return { ok: false, error: "Publication impossible pour le moment." };
  }
}
