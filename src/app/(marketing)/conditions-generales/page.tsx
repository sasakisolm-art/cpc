import { LegalPage } from "@/components/marketing/legal";

export const metadata = { title: "Conditions générales" };

export default function TermsPage() {
  return (
    <LegalPage title="Conditions générales d'utilisation et de vente" updated="17 décembre 2026">
      <h2>1. Éditeur</h2>
      <p>Le service Relance Pro est édité par [Raison sociale], [forme juridique] au capital de [montant] €, immatriculée au RCS de [ville] sous le numéro [SIREN], dont le siège est situé [adresse]. Directeur de la publication : [nom]. Contact : [email].</p>
      <h2>2. Objet</h2>
      <p>Les présentes conditions régissent l&apos;accès et l&apos;utilisation du logiciel en ligne Relance Pro, qui permet aux professionnels de suivre leurs devis, de gérer leurs clients et d&apos;envoyer des relances commerciales, manuellement ou automatiquement.</p>
      <h2>3. Accès au service et compte</h2>
      <p>Le service est réservé aux professionnels. L&apos;utilisateur garantit l&apos;exactitude des informations fournies et la confidentialité de ses identifiants. Toute action réalisée depuis son compte est réputée effectuée par lui.</p>
      <h2>4. Essai gratuit et abonnements</h2>
      <ul>
        <li>Un essai gratuit de 14 jours, sans moyen de paiement, donne accès aux fonctionnalités de l&apos;offre Pro.</li>
        <li>Les offres Starter (19 € HT/mois), Pro (39 € HT/mois) et Business (79 € HT/mois) sont sans engagement, payables mensuellement d&apos;avance par carte via notre prestataire Stripe.</li>
        <li>Le changement d&apos;offre prend effet immédiatement, au prorata. La résiliation prend effet à la fin de la période en cours.</li>
        <li>« Devis illimités » s&apos;entend sous réserve d&apos;un usage raisonnable, conforme à l&apos;activité normale d&apos;une TPE/PME.</li>
      </ul>
      <h2>5. Obligations de l&apos;utilisateur</h2>
      <p>L&apos;utilisateur est seul responsable du contenu des messages envoyés et de la licéité des données qu&apos;il importe. Il s&apos;engage à n&apos;utiliser le service que pour relancer des personnes avec lesquelles il entretient une relation commerciale (devis demandé), à respecter les demandes d&apos;opposition et la réglementation applicable (RGPD, Code des postes et des communications électroniques).</p>
      <h2>6. Intelligence artificielle</h2>
      <p>Les messages proposés par l&apos;assistant IA sont des suggestions. L&apos;utilisateur doit les relire avant envoi ; l&apos;éditeur ne garantit pas leur exactitude.</p>
      <h2>7. Disponibilité et responsabilité</h2>
      <p>L&apos;éditeur met en œuvre les moyens raisonnables pour assurer la disponibilité du service, sans garantie de résultat commercial. Sa responsabilité est limitée aux sommes versées par l&apos;utilisateur au cours des douze derniers mois.</p>
      <h2>8. Données</h2>
      <p>L&apos;utilisateur reste propriétaire de ses données. Il peut les exporter à tout moment et les supprimer depuis ses paramètres. Le traitement des données personnelles est décrit dans la politique de confidentialité.</p>
      <h2>9. Droit applicable</h2>
      <p>Les présentes conditions sont soumises au droit français. À défaut de résolution amiable, compétence est attribuée aux tribunaux de [ville].</p>
    </LegalPage>
  );
}
