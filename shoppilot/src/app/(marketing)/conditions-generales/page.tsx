import { LegalPage } from "@/components/marketing/legal";

export const metadata = { title: "Conditions générales" };

export default function TermsPage() {
  return (
    <LegalPage title="Conditions générales d'utilisation et de vente" updated="17 décembre 2026">
      <h2>1. Objet</h2>
      <p>Les présentes conditions régissent l&apos;utilisation du service ShopPilot AI, édité par [raison sociale], par les marchands disposant d&apos;une boutique Shopify.</p>
      <h2>2. Accès au service</h2>
      <p>L&apos;accès nécessite la création d&apos;un compte et la connexion d&apos;une boutique Shopify via le protocole d&apos;autorisation officiel de Shopify. L&apos;utilisateur garantit être habilité à connecter la boutique.</p>
      <h2>3. Essai et abonnements</h2>
      <p>Un essai gratuit de 14 jours est proposé. Les offres Starter (19 € HT/mois), Pro (49 € HT/mois) et Business (99 € HT/mois) sont sans engagement et résiliables à tout moment, avec effet à la fin de la période en cours.</p>
      <h2>4. Contenus générés par l&apos;IA</h2>
      <p>Les contenus proposés par l&apos;IA sont des suggestions. L&apos;utilisateur reste seul responsable de leur relecture, de leur exactitude et de leur publication. Aucune modification n&apos;est appliquée à la boutique sans action explicite de sa part.</p>
      <h2>5. Données</h2>
      <p>Le traitement des données est décrit dans la politique de confidentialité. L&apos;utilisateur peut supprimer les données d&apos;une boutique ou son compte à tout moment.</p>
      <h2>6. Responsabilité</h2>
      <p>[Clauses de limitation de responsabilité à compléter.]</p>
      <h2>7. Droit applicable</h2>
      <p>Les présentes conditions sont soumises au droit français. [Juridiction compétente à compléter.]</p>
    </LegalPage>
  );
}
