# Installation et déploiement

## 1. Prérequis

- Node.js 20+ et npm
- Un compte Supabase, un compte Vercel
- Un compte Shopify Partner (ou le Dev Dashboard) et une boutique de développement
- Une clé d'API Anthropic (ou OpenAI)

## 2. Supabase

1. Créer un projet (région Union européenne, par exemple `eu-west-3`).
2. Appliquer la migration `supabase/migrations/20261217120000_shoppilot_init.sql` (éditeur SQL du tableau de bord, ou `supabase db push`).
3. **Authentication > URL Configuration** :
   - Site URL : `https://<votre-domaine>`
   - Redirect URLs : `https://<votre-domaine>/auth/callback` (et `http://localhost:3000/auth/callback` en développement)
4. **Project Settings > API** : récupérer l'URL, la clé `anon` et la clé `service_role`.

## 3. Application Shopify

1. Dans le Partner Dashboard (ou le Dev Dashboard), créer une application **non intégrée** (embedded = false).
2. URL de l'application : `https://<votre-domaine>` ; URL de redirection autorisée : `https://<votre-domaine>/api/shopify/callback`.
3. Permissions : `read_products, write_products, read_orders, read_inventory`.
4. Webhooks de conformité (obligatoires pour l'App Store) vers `https://<votre-domaine>/api/webhooks/shopify` : `customers/data_request`, `customers/redact`, `shop/redact`. Le fichier `shopify.app.toml` contient cette configuration (`shopify app deploy`).
5. **Données client protégées** : l'accès à l'objet `Order` nécessite la demande d'accès de niveau 1 (Partner Dashboard > API access). ShopPilot ne lit aucun champ personnel. Fonctionne sans validation sur les boutiques de développement.
6. Récupérer l'identifiant client (`SHOPIFY_API_KEY`) et le secret (`SHOPIFY_API_SECRET`).

Les jetons demandés sont des jetons hors ligne **expirants** (`expiring=1`), obligatoires pour les nouvelles applications : l'application les renouvelle automatiquement.

## 4. Variables d'environnement

Copier `.env.example` en `.env.local` et renseigner chaque variable. Générer la clé de chiffrement :

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

## 5. Développement local

```bash
npm install
npm run dev
```

Shopify doit pouvoir joindre l'application en HTTPS pour l'OAuth et les webhooks : utiliser un tunnel (par exemple `cloudflared tunnel --url http://localhost:3000`), puis mettre l'URL du tunnel dans `NEXT_PUBLIC_APP_URL` et dans la configuration de l'app Shopify.

## 6. Déploiement Vercel

1. Importer le dépôt dans Vercel, **Root Directory : `shoppilot`**.
2. Saisir toutes les variables de `.env.example` (Production et Preview).
3. Déployer, puis reporter l'URL finale dans `NEXT_PUBLIC_APP_URL`, dans Supabase (Auth) et dans l'app Shopify.
4. Vérifier : inscription → onboarding → connexion de la boutique de développement → synchronisation → dashboard.

La route `/api/shopify/sync` utilise jusqu'à 300 s (`maxDuration`) ; elle est disponible sur les offres Vercel qui l'autorisent (Fluid Compute).

## 7. Tests

```bash
npm run typecheck && npm run lint && npm test
npm run test:rls     # nécessite PostgreSQL local (variable PGURL)
```

`test:rls` applique la migration sur une base jetable avec un stub du schéma `auth` de Supabase, puis vérifie qu'un utilisateur ne voit pas les données d'un autre, que personne ne lit les jetons, et que l'offre ne peut pas être modifiée par un utilisateur.

## 8. Mise en production : liste de contrôle

- [ ] Pages légales complétées (mentions entre crochets) et validées
- [ ] `NEXT_PUBLIC_CONTACT_EMAIL` renseignée
- [ ] Accès « données client protégées » accordé par Shopify
- [ ] Webhooks de conformité configurés
- [ ] `TOKEN_ENCRYPTION_KEY` sauvegardée en lieu sûr (sa perte impose de reconnecter toutes les boutiques)
- [ ] Facturation (phase 8) branchée avant d'ouvrir les offres payantes
