import { LegalPage } from "@/components/marketing/legal";

export const metadata = { title: "Politique de confidentialité" };

export default function PrivacyPage() {
  return (
    <LegalPage title="Politique de confidentialité" updated="17 décembre 2026">
      <p>Cette politique décrit les données traitées par ShopPilot AI, édité par [raison sociale] (le « responsable de traitement »).</p>
      <h2>Données des utilisateurs de ShopPilot</h2>
      <ul>
        <li>Compte : nom, adresse email, nom de l&apos;entreprise, mot de passe (stocké sous forme chiffrée par notre fournisseur d&apos;authentification).</li>
        <li>Journal d&apos;activité : actions effectuées dans l&apos;application (connexions de boutique, synchronisations, générations, publications).</li>
      </ul>
      <h2>Données des boutiques Shopify connectées</h2>
      <ul>
        <li>Catalogue : produits, variantes, prix, stocks, contenus SEO.</li>
        <li>Commandes : numéro, date, montants, statuts et lignes de commande.</li>
        <li>
          <strong>Aucune donnée personnelle des clients de la boutique</strong> (nom, email, adresse, téléphone) n&apos;est stockée par ShopPilot.
        </li>
        <li>Les jetons d&apos;accès Shopify sont chiffrés (AES-256-GCM) et ne sont jamais transmis au navigateur.</li>
      </ul>
      <h2>Finalités et bases légales</h2>
      <ul>
        <li>Fourniture du service (exécution du contrat) : tableaux de bord, analyses, génération de contenus.</li>
        <li>Sécurité et prévention des abus (intérêt légitime) : journalisation, limitation des usages.</li>
      </ul>
      <h2>Intelligence artificielle</h2>
      <p>
        Lors d&apos;une génération de fiche produit, les informations du produit concerné (titre, description, prix, étiquettes, variantes) sont transmises à notre fournisseur d&apos;IA ([Anthropic / OpenAI]) pour produire le texte. Aucune donnée personnelle de client n&apos;est transmise.
      </p>
      <h2>Sous-traitants</h2>
      <ul>
        <li>Supabase (base de données et authentification, Union européenne).</li>
        <li>Vercel (hébergement de l&apos;application).</li>
        <li>[Fournisseur d&apos;IA] (génération de contenus).</li>
      </ul>
      <h2>Durées de conservation</h2>
      <p>
        Les données d&apos;une boutique sont supprimées automatiquement lorsque Shopify nous le demande après la désinstallation de l&apos;application (webhook « shop/redact »). Les données du compte sont supprimées à la suppression du compte, possible à tout moment depuis les paramètres.
      </p>
      <h2>Vos droits</h2>
      <p>Vous disposez des droits d&apos;accès, de rectification, d&apos;effacement, de limitation, de portabilité et d&apos;opposition. Contact : [adresse email du DPO ou de contact]. Vous pouvez introduire une réclamation auprès de la CNIL.</p>
    </LegalPage>
  );
}
