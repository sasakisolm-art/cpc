import { formatCurrency, formatDate } from "@/lib/utils";

export const TEMPLATE_VARIABLES: { key: string; description: string }[] = [
  { key: "client_prenom", description: "Prénom du client" },
  { key: "client_nom", description: "Nom du client" },
  { key: "client_entreprise", description: "Entreprise du client" },
  { key: "devis_reference", description: "Référence du devis" },
  { key: "devis_titre", description: "Objet du devis" },
  { key: "devis_montant", description: "Montant TTC formaté" },
  { key: "devis_date_envoi", description: "Date d'envoi" },
  { key: "devis_date_validite", description: "Date de fin de validité" },
  { key: "entreprise", description: "Nom de votre entreprise" },
  { key: "expediteur", description: "Votre nom / signature" },
];

export interface TemplateContext {
  client: { first_name?: string | null; last_name?: string | null; company?: string | null };
  quote: { reference: string; title: string; amount: number | string; sent_at?: string | null; issued_at?: string | null; valid_until?: string | null };
  organization: { name: string; sender_name?: string | null; signature?: string | null };
}

export function buildVariables(ctx: TemplateContext): Record<string, string> {
  const firstName = ctx.client.first_name?.trim();
  const lastName = ctx.client.last_name?.trim();
  return {
    client_prenom: firstName || lastName || ctx.client.company || "Madame, Monsieur",
    client_nom: lastName || "",
    client_entreprise: ctx.client.company || "",
    devis_reference: ctx.quote.reference,
    devis_titre: ctx.quote.title,
    devis_montant: formatCurrency(ctx.quote.amount),
    devis_date_envoi: formatDate(ctx.quote.sent_at ?? ctx.quote.issued_at ?? null, { day: "numeric", month: "long", year: "numeric" }),
    devis_date_validite: ctx.quote.valid_until ? formatDate(ctx.quote.valid_until, { day: "numeric", month: "long", year: "numeric" }) : "la date indiquée sur le devis",
    entreprise: ctx.organization.name,
    expediteur: ctx.organization.signature?.trim() || ctx.organization.sender_name?.trim() || ctx.organization.name,
  };
}

/** Remplace les variables {{nom}} ; les variables inconnues sont laissées telles quelles. */
export function renderTemplate(text: string, vars: Record<string, string>) {
  return text.replace(/\{\{\s*([a-z_]+)\s*\}\}/gi, (match, key: string) => (key in vars ? vars[key] : match));
}

export function findUnknownVariables(text: string) {
  const known = new Set(TEMPLATE_VARIABLES.map((v) => v.key));
  const unknown = new Set<string>();
  for (const m of text.matchAll(/\{\{\s*([a-z_]+)\s*\}\}/gi)) if (!known.has(m[1])) unknown.add(m[1]);
  return [...unknown];
}
