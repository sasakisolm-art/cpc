# Architecture

## Vue d'ensemble

```
Navigateur ──► Next.js (App Router, Server Components, Server Actions)
                 │  session Supabase (cookies httpOnly)
                 ├──► Supabase Postgres (RLS)        ← lecture des données par l'utilisateur
                 ├──► Shopify Admin GraphQL 2026-10  ← serveur uniquement, jeton déchiffré à la volée
                 └──► Fournisseur IA (Anthropic / OpenAI) ← serveur uniquement
Shopify ──webhooks signés──► /api/webhooks/shopify ──► Supabase (service role)
```

## Arborescence

```
src/
  app/
    (marketing)/        site vitrine, tarifs, pages légales, contact
    (auth)/             connexion, inscription, mot de passe
    onboarding/         parcours en 5 étapes
    app/                application (layout protégé + une page par module)
    api/shopify/        install (début OAuth), callback (fin OAuth), sync
    api/webhooks/       réception des webhooks Shopify
  actions/              Server Actions (auth, espace de travail, produits IA)
  components/ui/        design system (button, card, badge, input, dialog…)
  components/app/       composants applicatifs (sidebar, topbar, KPI, graphiques, studio IA…)
  lib/
    shopify/            oauth, client GraphQL, requêtes, conversion, synchronisation, webhooks
    ai/                 interface fournisseur + Anthropic + OpenAI + contenu produit
    analytics.ts        calculs purs (périodes, CA, panier moyen, insights, risque de rupture)
    plans.ts            offres, droits, quotas
    session.ts          contexte utilisateur / espace / boutique active
    crypto.ts           AES-256-GCM, HMAC, comparaison à temps constant
supabase/migrations/    schéma, fonctions, politiques RLS
supabase/tests/         scénario de test RLS
tests/                  tests unitaires (Vitest)
```

## Multi-tenant

- `workspaces` = tenant. Chaque utilisateur reçoit un espace à l'inscription (trigger `handle_new_user`).
- Toutes les tables métier portent `workspace_id` ; les politiques RLS s'appuient sur `is_workspace_member()` (security definer, sans récursion).
- Les données Shopify sont en **lecture seule** pour les utilisateurs : seules les routes serveur (après vérification OAuth/HMAC) écrivent via le service role.
- `shop_credentials`, `oauth_states` et `webhook_events` ont la RLS activée **sans aucune politique** : inaccessibles depuis le client.
- Les colonnes d'offre (`plan`, `plan_status`, `trial_ends_at`) sont protégées par trigger contre toute modification par un utilisateur.

## Sécurité Shopify

| Risque | Mesure |
| --- | --- |
| Requête OAuth falsifiée | Vérification HMAC hexadécimale des paramètres, comparaison à temps constant |
| CSRF sur le callback | `state` aléatoire à usage unique, stocké en base (10 min) **et** en cookie httpOnly, lié à l'utilisateur |
| Domaine malveillant | Validation stricte `*.myshopify.com` |
| Fuite de jeton | Jetons chiffrés AES-256-GCM, jamais envoyés au navigateur |
| Jetons permanents | Jetons hors ligne expirants (`expiring=1`, obligatoires depuis 2026), renouvelés 5 min avant expiration, rotation du refresh token |
| Webhook falsifié | HMAC base64 sur le corps brut, sinon 401 |
| Webhook rejoué | Déduplication par `X-Shopify-Webhook-Id` ; un échec de traitement renvoie 500 pour que Shopify réessaie |
| Permissions excessives | 4 scopes : `read_products`, `write_products`, `read_orders`, `read_inventory` |
| Données personnelles | Aucune donnée client (nom, email, adresse) n'est demandée ni stockée |
| Modification non désirée | Publication d'une fiche uniquement via un dialogue de confirmation (`confirmed: true` vérifié côté serveur), réservée aux administrateurs ; les stocks ne sont jamais modifiés |

## Synchronisation

- Première synchronisation et synchronisation manuelle : `POST /api/shopify/sync` (300 s max). Verrou anti-doublon par boutique (verrou périmé après 10 min).
- Produits : pages de 25 produits × 30 variantes (≈ 800 points de coût GraphQL). Les produits supprimés dans Shopify sont retirés à la fin d'une synchronisation complète.
- Commandes : 60 derniers jours (limite Shopify sans `read_all_orders`). Le dashboard signale quand une période dépasse les données disponibles.
- Reprise automatique sur limitation de débit (`THROTTLED`, 429) et erreurs réseau, avec attente calculée à partir du `throttleStatus`.
- En continu : webhooks `orders/create`, `orders/updated`, `products/*`, `app/uninstalled` ; conformité `customers/data_request`, `customers/redact`, `shop/redact`.

## Indicateurs

- **Chiffre d'affaires** = total des commandes − remboursements, hors commandes annulées et de test.
- **Panier moyen** = CA / nombre de commandes.
- Jours comptés dans le fuseau horaire de la boutique ; comparaison avec la période précédente de même durée.
- Les insights sont des phrases construites à partir de ces seuls chiffres : aucune cause n'est affirmée sans donnée.
- Couverture de stock = stock ÷ ventes quotidiennes moyennes (30 j), affichée seulement si ≥ 2 unités vendues, étiquetée « Estimation ».

## IA

- Interface `AIProvider` (`lib/ai/provider.ts`) : `AI_PROVIDER=anthropic|openai`.
- Anthropic : `claude-opus-5-5` par défaut, sorties structurées validées par un schéma Zod, effort `medium`, repli serveur automatique en cas de refus du modèle.
- Le prompt interdit d'inventer des caractéristiques ; le HTML publié est construit et échappé par l'application, jamais repris tel quel du modèle.
- Quota mensuel par espace (15 en essai, 30 / 200 / 1 000 selon l'offre), vérifié avant chaque appel.

## Internationalisation

Interface en français. Les textes sont regroupés par module et `profiles.locale` / `preferences.insights_language` existent déjà ; l'ajout de l'anglais passera par l'extraction des chaînes dans des dictionnaires (`fr`, `en`).
