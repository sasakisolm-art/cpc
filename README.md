# Relance Pro

SaaS de suivi et de relance des devis pour artisans, indépendants, TPE et PME : clients, devis (avec PDF), relances manuelles et automatiques (J+3 / J+7 / J+14…), messages générés par IA, historique, statistiques et abonnements Stripe.

**Stack** : Next.js 15 (App Router) · React 19 · TypeScript · Tailwind CSS 4 · composants de type shadcn/ui (Radix) · Supabase (PostgreSQL, Auth, Storage, RLS) · Stripe Billing · OpenAI · Resend · Vercel (hébergement + cron).

---

## 1. Démarrage rapide

```bash
npm install
cp .env.example .env.local   # puis renseigner les valeurs (voir §2)
npm run dev                  # http://localhost:3000
```

Tant que Supabase n'est pas configuré, l'espace connecté redirige vers `/configuration`, qui liste les variables manquantes.

Commandes utiles :

| Commande | Rôle |
| --- | --- |
| `npm run dev` | Serveur de développement |
| `npm run build` / `npm start` | Build et serveur de production |
| `npm test` | Tests unitaires (règles de relance, modèles, statistiques, offres) |
| `npm run typecheck` / `npm run lint` | Vérifications TypeScript / ESLint |
| `npm run stripe:setup` | Crée les produits et prix Stripe (mode test) |

---

## 2. Configuration des services

Toutes les clés secrètes restent côté serveur. Seules `NEXT_PUBLIC_*` sont envoyées au navigateur (URL et clé *anon* Supabase, protégées par la RLS).

### 2.1 Supabase (obligatoire)

1. Créez un projet sur [supabase.com](https://supabase.com) (région UE recommandée).
2. Appliquez le schéma :
   - avec la CLI : `npx supabase link --project-ref <ref>` puis `npx supabase db push` ;
   - ou collez `supabase/migrations/20261217000000_init.sql` dans **SQL Editor** et exécutez-le.
3. **Project Settings → API** : copiez `URL`, `anon key` et `service_role key` dans `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`.
4. **Authentication → URL Configuration** :
   - *Site URL* : votre `NEXT_PUBLIC_APP_URL` ;
   - *Redirect URLs* : `https://votre-domaine/auth/callback` (et `http://localhost:3000/auth/callback` en local).
5. (Recommandé) **Authentication → SMTP** : branchez Resend comme SMTP pour les emails de confirmation, et traduisez les modèles d'emails en français.

La migration crée : tables, types, index, triggers, fonctions `create_organization` / `is_org_member`, politiques RLS, le bucket privé `quotes` (PDF, 10 Mo max) et ses politiques.

### 2.2 Resend — envoi des relances

1. Créez un compte [resend.com](https://resend.com) et **vérifiez votre domaine** (SPF/DKIM).
2. `RESEND_API_KEY` = clé API ; `RESEND_FROM_EMAIL` = `"Relance Pro <relances@votre-domaine.fr>"`.
   Le nom affiché est remplacé par celui de l'entreprise de l'utilisateur ; le *Reply-To* est l'email de son entreprise.
3. Statuts de livraison : **Webhooks → Add endpoint** `https://votre-domaine/api/webhooks/resend`, événements `email.delivered`, `email.bounced`, `email.complained`, `email.failed`. Copiez le *signing secret* dans `RESEND_WEBHOOK_SECRET`.
4. `CONTACT_EMAIL` : destinataire du formulaire de contact du site.

Sans Resend, aucun envoi n'est simulé : l'application affiche « Envoi d'emails non configuré » et la relance est enregistrée en **Échec** avec le motif.

### 2.3 OpenAI — assistant IA

`OPENAI_API_KEY` (et éventuellement `OPENAI_MODEL`, défaut `gpt-4.1-mini`). Utilisé pour « Générer une relance IA » (3 tons) et « Proposer une réponse IA ». Limite de 200 générations / 24 h par entreprise. Sans clé, les boutons affichent un message explicite.

### 2.4 Stripe — abonnements (mode test)

1. Clé secrète de test dans `STRIPE_SECRET_KEY` (`sk_test_…`).
2. `npm run stripe:setup` → crée Starter 19 €, Pro 39 €, Business 79 € (HT, mensuel) et affiche les `STRIPE_PRICE_*` à reporter.
3. **Developers → Webhooks** : endpoint `https://votre-domaine/api/webhooks/stripe`, événements `checkout.session.completed`, `customer.subscription.created`, `customer.subscription.updated`, `customer.subscription.deleted`. Secret → `STRIPE_WEBHOOK_SECRET`.
   En local : `stripe listen --forward-to localhost:3000/api/webhooks/stripe`.
4. **Settings → Billing → Customer portal** : activez factures, moyen de paiement et annulation.
5. Carte de test : `4242 4242 4242 4242`, date future, CVC quelconque.

Fonctionnement : Checkout pour souscrire, changement de formule immédiat avec prorata (`subscriptions.update`), portail Stripe pour factures/annulation, synchronisation par webhook (idempotente via la table `stripe_events`). Le plan d'une entreprise ne peut être modifié que par le serveur (trigger `protect_billing_columns`).

### 2.5 Cron des relances automatiques

`vercel.json` déclare un cron quotidien (`0 7 * * *` UTC) sur `/api/cron/relances`. Définissez `CRON_SECRET` dans Vercel : Vercel l'envoie automatiquement dans l'en-tête `Authorization`. Test manuel :

```bash
curl -H "Authorization: Bearer $CRON_SECRET" https://votre-domaine/api/cron/relances
```

La réponse JSON résume l'exécution (devis expirés, relances envoyées, ignorées et pourquoi).

### 2.6 Désinscription (RGPD)

`UNSUBSCRIBE_SECRET` (32+ caractères aléatoires, ex. `openssl rand -base64 32`) signe les liens « Ne plus être contacté » présents dans chaque email (lien visible + en-têtes `List-Unsubscribe` / one-click RFC 8058).

---

## 3. Déploiement sur Vercel

1. Importez le dépôt dans Vercel (framework détecté automatiquement).
2. Saisissez toutes les variables de `.env.example` (Production + Preview), avec `NEXT_PUBLIC_APP_URL` = URL publique.
3. Déployez, puis déclarez les URL de webhooks (Stripe, Resend) et de redirection Supabase avec le domaine final.

---

## 4. Règles métier importantes

**Relances automatiques** (`src/lib/automation.ts`, testées dans `tests/`) :

- uniquement si l'automatisation est **activée et validée** par un administrateur, et incluse dans l'offre (essai, Pro, Business) ;
- uniquement pour les devis *Envoyé*, *En attente* ou *Relancé*, avec date d'envoi, relance automatique active sur le devis ;
- **jamais** pour un devis accepté, refusé, annulé, brouillon ou expiré, ni pour un client sans email ou ayant demandé à ne plus être contacté ;
- une seule étape par devis et par passage, 2 jours minimum entre deux relances (manuelles comprises) ;
- **anti-doublon** : la relance est enregistrée avant l'envoi, un index unique `(devis, étape)` empêche tout double envoi même en cas d'exécutions concurrentes, et Resend reçoit une clé d'idempotence ;
- les devis dont la validité est dépassée passent automatiquement en *Expiré*.

**Relances manuelles** : mêmes interdictions, plus un verrou de 10 minutes contre le double-clic.

**Statistiques** : uniquement calculées à partir des données saisies. « Acceptés après relance » = devis marqués acceptés après au moins une relance ; ce n'est **pas** présenté comme un encaissement.

**Offres** : Starter limité à 30 devis créés par mois (contrôle serveur), sans automatisation ni IA, historique 90 jours ; Business = jusqu'à 10 utilisateurs (invitations par email) et plusieurs entreprises par compte. Fin d'essai ou abonnement inactif : consultation seule.

---

## 5. Sécurité

- Authentification Supabase (email + mot de passe, confirmation par email, réinitialisation).
- **Isolation des données par entreprise** via Row Level Security sur toutes les tables et sur le stockage des PDF (vérifiée par des tests SQL : un utilisateur ne peut ni lire ni écrire les données d'une autre entreprise, ni s'attribuer un plan payant).
- Rôles : propriétaire / administrateur / membre (paramètres, scénario, équipe et facturation réservés aux administrateurs).
- Validation de toutes les entrées côté serveur (Zod) ; aucune clé secrète dans le code client.
- Webhooks signés (Stripe, Resend/Svix), cron protégé par secret à comparaison constante.
- Journal des actions importantes (`activity_log`), consultable dans Paramètres.
- RGPD : opposition par lien signé, export JSON, suppression complète de l'entreprise.

---

## 6. Architecture

```
src/
  actions/          Server actions (auth, clients, devis, relances, IA, modèles, automatisation, paramètres, facturation)
  app/
    (marketing)/    Site vitrine : accueil, tarifs, contact, CGU, confidentialité
    (auth)/         Connexion, inscription, mot de passe oublié / réinitialisation
    app/            Espace connecté (tableau de bord, clients, devis, relances, historique, modèles, stats, intégrations, paramètres, abonnement)
    api/            Cron, webhooks Stripe/Resend, désinscription one-click, export RGPD
    onboarding/     Création de l'entreprise
    desinscription/ Page publique d'opposition
  components/       UI (ui/), composants applicatifs (app/), site (marketing/)
  lib/              Supabase, session/entreprise active, plans, automatisation, modèles, stats, emails, IA, Stripe
supabase/migrations Schéma SQL complet + RLS
tests/              Tests unitaires (Vitest)
```

Pistes d'évolution prévues par l'architecture : connexion OAuth Gmail/Outlook (table `integrations`), canal WhatsApp Business (enum `message_channel`), rapprochement des paiements Stripe des devis, réception automatique des réponses (inbound email).

## 7. Limites connues du MVP

- Gmail, Outlook, Stripe (paiements clients), Google Calendar et WhatsApp apparaissent comme « Non connecté » : leurs connexions OAuth ne sont pas encore implémentées (aucune connexion n'est simulée).
- Les réponses des clients arrivent dans la messagerie de l'entreprise (Reply-To) et se saisissent dans l'historique ; leur import automatique viendra avec l'intégration Gmail/Outlook.
- Les pages CGU et confidentialité sont des modèles à compléter et à faire valider juridiquement.
