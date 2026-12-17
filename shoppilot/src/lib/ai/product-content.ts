import { z } from "zod";

export const TONES = [
  { id: "professional", label: "Professionnelle", hint: "claire, factuelle, rassurante" },
  { id: "premium", label: "Premium", hint: "élégante, raffinée, haut de gamme" },
  { id: "persuasive", label: "Persuasive", hint: "orientée bénéfices et passage à l'achat" },
  { id: "minimalist", label: "Minimaliste", hint: "phrases courtes, l'essentiel uniquement" },
] as const;
export type ToneId = (typeof TONES)[number]["id"];

export const LANGUAGES = [
  { id: "fr", label: "Français" },
  { id: "en", label: "Anglais" },
  { id: "es", label: "Espagnol" },
  { id: "de", label: "Allemand" },
  { id: "it", label: "Italien" },
] as const;
export type LanguageId = (typeof LANGUAGES)[number]["id"];

export const productContentSchema = z.object({
  title: z.string().min(1).max(255),
  short_description: z.string().max(400),
  description: z.string().max(6000),
  selling_points: z.array(z.string().max(200)).max(8),
  features: z.array(z.string().max(200)).max(12),
  benefits: z.array(z.string().max(200)).max(8),
  meta_title: z.string().max(70),
  meta_description: z.string().max(160),
  keywords: z.array(z.string().max(60)).max(12),
});
export type ProductContent = z.infer<typeof productContentSchema>;

export interface ProductContext {
  title: string;
  description: string;
  vendor: string | null;
  productType: string | null;
  tags: string[];
  priceMin: number | null;
  priceMax: number | null;
  currency: string;
  variants: string[];
  seoTitle: string | null;
  seoDescription: string | null;
}

export const PRODUCT_CONTENT_SYSTEM = `Tu es un rédacteur e-commerce expert du référencement (SEO) et de la conversion pour des boutiques Shopify.
Tu rédiges des fiches produits exactes, utiles et agréables à lire.

Règles impératives :
- N'invente JAMAIS de caractéristique, matière, dimension, certification, garantie, origine ou chiffre qui ne figure pas dans les informations fournies. Si une information manque, n'en parle pas.
- Les caractéristiques (features) ne reprennent que des faits présents dans les données ; si aucune n'est disponible, renvoie une liste vide.
- Pas de superlatifs trompeurs ni de promesses médicales ou légales.
- La description est en texte brut : paragraphes séparés par une ligne vide, sans HTML ni Markdown.
- meta_title : 70 caractères maximum. meta_description : 160 caractères maximum.
- Rédige entièrement dans la langue demandée, en adaptant naturellement le vocabulaire (pas de traduction mot à mot).`;

export function buildProductPrompt(ctx: ProductContext, tone: ToneId, language: LanguageId) {
  const toneDef = TONES.find((t) => t.id === tone)!;
  const languageLabel = LANGUAGES.find((l) => l.id === language)!.label;
  const price =
    ctx.priceMin === null ? "non renseigné" : ctx.priceMax && ctx.priceMax !== ctx.priceMin ? `${ctx.priceMin} à ${ctx.priceMax} ${ctx.currency}` : `${ctx.priceMin} ${ctx.currency}`;
  return `Rédige une fiche produit optimisée.

Tonalité : ${toneDef.label} (${toneDef.hint}).
Langue de rédaction : ${languageLabel}.

Informations disponibles sur le produit (seule source de vérité) :
<produit>
Titre actuel : ${ctx.title}
Marque / fournisseur : ${ctx.vendor ?? "non renseigné"}
Type de produit : ${ctx.productType ?? "non renseigné"}
Étiquettes : ${ctx.tags.length ? ctx.tags.join(", ") : "aucune"}
Prix : ${price}
Variantes : ${ctx.variants.length ? ctx.variants.join(" ; ") : "aucune"}
Titre SEO actuel : ${ctx.seoTitle ?? "aucun"}
Méta-description actuelle : ${ctx.seoDescription ?? "aucune"}
Description actuelle :
${ctx.description || "(vide)"}
</produit>

Produis : un titre optimisé, une description courte (1 à 2 phrases), une description commerciale complète, 3 à 6 arguments de vente, les caractéristiques factuelles, 3 à 5 avantages pour le client, un meta title, une meta description et 5 à 10 mots-clés pertinents.`;
}

function escapeHtml(s: string) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

/**
 * Construit le HTML publié sur Shopify à partir des champs texte validés.
 * Le HTML est généré par nous (jamais repris tel quel de l'IA) : tout est échappé.
 */
export function buildDescriptionHtml(c: Pick<ProductContent, "description" | "benefits" | "features">, labels = { benefits: "Avantages", features: "Caractéristiques" }) {
  const paragraphs = c.description
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => `<p>${escapeHtml(p).replace(/\n/g, "<br>")}</p>`);
  const list = (title: string, items: string[]) =>
    items.filter((i) => i.trim()).length
      ? `<h3>${escapeHtml(title)}</h3><ul>${items
          .filter((i) => i.trim())
          .map((i) => `<li>${escapeHtml(i.trim())}</li>`)
          .join("")}</ul>`
      : "";
  return [...paragraphs, list(labels.benefits, c.benefits), list(labels.features, c.features)].filter(Boolean).join("\n");
}

export const SECTION_LABELS: Record<LanguageId, { benefits: string; features: string }> = {
  fr: { benefits: "Avantages", features: "Caractéristiques" },
  en: { benefits: "Benefits", features: "Features" },
  es: { benefits: "Ventajas", features: "Características" },
  de: { benefits: "Vorteile", features: "Eigenschaften" },
  it: { benefits: "Vantaggi", features: "Caratteristiche" },
};
