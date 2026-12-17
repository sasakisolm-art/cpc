# ShopPilot AI

> Pilote ta boutique Shopify, optimise tes ventes et automatise ton activité grâce à l'intelligence artificielle.

Application SaaS pour marchands Shopify : Next.js 15, TypeScript strict, Tailwind CSS 4, Supabase (PostgreSQL, Auth, RLS), Shopify Admin GraphQL API 2026-10, Claude (Anthropic) ou OpenAI.

## État d'avancement

| Module | État | Détail |
| --- | --- | --- |
| Design system, navigation, responsive | ✅ Livré | Jetons de couleur en variables CSS (thème sombre prêt), composants réutilisables |
| Site vitrine, tarifs, pages légales, contact | ✅ Livré | Pages légales à compléter (mentions entre crochets) |
| Authentification | ✅ Livré | Inscription, connexion, déconnexion (appareil / tous), mot de passe oublié, profil |
| Onboarding en 5 étapes | ✅ Livré | Présentation → boutique → synchronisation → préférences → dashboard |
| Connexion Shopify | ✅ Livré | OAuth réel, HMAC, état anti-CSRF, jetons expirants chiffrés (AES-256-GCM) avec renouvellement |
| Synchronisation | ✅ Livré | Produits, variantes, stocks, commandes (60 j), webhooks avec déduplication, RGPD |
| Dashboard et Analytics | ✅ Livré | KPI, graphiques, comparaison de périodes, filtres, insights calculés |
| Fiches produits IA | ✅ Livré | 4 tonalités, 5 langues, édition, avant/après, publication après confirmation, quotas |
| Gestion des stocks | ✅ Livré | Ruptures, stocks faibles, estimation de couverture à partir des ventes réelles |
| Historique, notifications, intégrations, paramètres | ✅ Livré | Journal d'activité réel, suppression des données et du compte |
| Assistant IA conversationnel | 🕓 Phase 6 | Architecture IA prête (fournisseur interchangeable) |
| Recommandations | 🕓 Phase 6 | |
| Paniers abandonnés, automatisations | 🕓 Phase 7 | Contraintes Shopify documentées dans l'interface |
| Paiement des abonnements | 🕓 Phase 8 | Offres et quotas actifs, essai de 14 jours ; Shopify Billing à brancher |

Les modules non livrés sont signalés comme tels dans l'interface, sans bouton factice ni donnée simulée.

## Démarrage rapide

```bash
cd shoppilot
npm install
cp .env.example .env.local   # puis renseigner les variables
npm run dev
```

Guide complet (Supabase, application Shopify, Vercel) : [docs/INSTALLATION.md](docs/INSTALLATION.md).
Architecture et choix de sécurité : [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Scripts

| Commande | Rôle |
| --- | --- |
| `npm run dev` | Serveur de développement |
| `npm run build` | Build de production |
| `npm run typecheck` | Vérification TypeScript |
| `npm run lint` | ESLint |
| `npm test` | Tests unitaires (sécurité, conversion Shopify, analyses, offres) |
| `npm run test:rls` | Migration + scénario d'isolation RLS sur un PostgreSQL local |
