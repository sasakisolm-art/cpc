import type { BadgeVariant } from "@/components/ui/badge";
import type { ClientStatus, FollowupStatus, QuoteStatus, TemplateKind } from "@/lib/types";

export const QUOTE_STATUS: Record<QuoteStatus, { label: string; variant: BadgeVariant }> = {
  draft: { label: "Brouillon", variant: "neutral" },
  sent: { label: "Envoyé", variant: "default" },
  pending: { label: "En attente", variant: "warning" },
  followed_up: { label: "Relancé", variant: "warning" },
  accepted: { label: "Accepté", variant: "success" },
  refused: { label: "Refusé", variant: "danger" },
  expired: { label: "Expiré", variant: "danger" },
  cancelled: { label: "Annulé", variant: "neutral" },
};

/** Statuts proposés à l'utilisateur dans les formulaires (cahier des charges). */
export const QUOTE_STATUS_OPTIONS: QuoteStatus[] = ["draft", "sent", "pending", "followed_up", "accepted", "refused", "expired", "cancelled"];

/** Statuts pour lesquels un devis peut encore être relancé. */
export const FOLLOWUP_ELIGIBLE_STATUSES: QuoteStatus[] = ["sent", "pending", "followed_up"];
/** Statuts pour lesquels aucune relance (même manuelle) n'est autorisée. */
export const FOLLOWUP_FORBIDDEN_STATUSES: QuoteStatus[] = ["accepted", "refused", "cancelled", "draft"];

export const CLIENT_STATUS: Record<ClientStatus, { label: string; variant: BadgeVariant }> = {
  prospect: { label: "Prospect", variant: "default" },
  active: { label: "Client actif", variant: "success" },
  inactive: { label: "Inactif", variant: "neutral" },
};

export const FOLLOWUP_STATUS: Record<FollowupStatus, { label: string; variant: BadgeVariant }> = {
  scheduled: { label: "Programmée", variant: "neutral" },
  sending: { label: "Envoi en cours", variant: "neutral" },
  sent: { label: "Envoyée", variant: "default" },
  delivered: { label: "Délivrée", variant: "success" },
  bounced: { label: "Rejetée", variant: "danger" },
  failed: { label: "Échec", variant: "danger" },
  cancelled: { label: "Annulée", variant: "neutral" },
};

export const TEMPLATE_KIND: Record<TemplateKind, string> = {
  first_followup: "Première relance",
  second_followup: "Deuxième relance",
  last_followup: "Dernière relance",
  after_expiry: "Après expiration",
  reply_interested: "Réponse client intéressé",
  custom: "Personnalisé",
};

export const ROLE_LABEL = { owner: "Propriétaire", admin: "Administrateur", member: "Membre" } as const;

export const ACTIVITY_LABEL: Record<string, string> = {
  "organization.created": "Entreprise créée",
  "organization.updated": "Paramètres de l'entreprise modifiés",
  "client.created": "Nouveau client ajouté",
  "client.updated": "Fiche client modifiée",
  "client.deleted": "Client supprimé",
  "client.opted_out": "Client opposé aux relances",
  "client.opted_in": "Opposition client levée",
  "quote.created": "Nouveau devis créé",
  "quote.updated": "Devis modifié",
  "quote.deleted": "Devis supprimé",
  "quote.status_changed": "Statut de devis modifié",
  "quote.sent": "Devis envoyé",
  "quote.accepted": "Devis accepté",
  "quote.refused": "Devis refusé",
  "quote.expired": "Devis expiré",
  "followup.sent": "Relance effectuée",
  "followup.failed": "Échec d'envoi d'une relance",
  "followup.reply_recorded": "Réponse du client enregistrée",
  "automation.updated": "Scénario de relance modifié",
  "automation.enabled": "Relances automatiques activées",
  "automation.disabled": "Relances automatiques désactivées",
  "template.created": "Modèle créé",
  "template.updated": "Modèle modifié",
  "template.deleted": "Modèle supprimé",
  "billing.updated": "Abonnement mis à jour",
  "member.invited": "Membre invité",
  "member.removed": "Membre retiré",
  "ai.generated": "Message généré par l'IA",
  "data.exported": "Export des données",
};
