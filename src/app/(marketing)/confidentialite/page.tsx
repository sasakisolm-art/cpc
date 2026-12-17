import { LegalPage } from "@/components/marketing/legal";

export const metadata = { title: "Politique de confidentialité" };

export default function PrivacyPage() {
  return (
    <LegalPage title="Politique de confidentialité" updated="17 décembre 2026">
      <h2>1. Responsables de traitement</h2>
      <p>
        [Raison sociale de l&apos;éditeur] est responsable des traitements relatifs aux comptes utilisateurs et à la facturation. Pour les données des clients et prospects importées par l&apos;utilisateur, l&apos;utilisateur est responsable de traitement et [Raison sociale de l&apos;éditeur] agit en tant que sous-traitant au sens de l&apos;article 28 du RGPD.
      </p>
      <h2>2. Données traitées</h2>
      <ul>
        <li>Utilisateurs : nom, email, informations de l&apos;entreprise, journaux de connexion et d&apos;actions.</li>
        <li>Clients et prospects de l&apos;utilisateur : identité, coordonnées, devis, historique des relances et réponses.</li>
        <li>Facturation : gérée par Stripe ; nous ne stockons aucun numéro de carte.</li>
      </ul>
      <h2>3. Finalités et bases légales</h2>
      <ul>
        <li>Fourniture du service (exécution du contrat).</li>
        <li>Relances commerciales envoyées pour le compte de l&apos;utilisateur (intérêt légitime de l&apos;utilisateur, dans le cadre d&apos;une demande de devis).</li>
        <li>Facturation et obligations comptables (obligation légale).</li>
        <li>Sécurité et prévention des abus (intérêt légitime).</li>
      </ul>
      <h2>4. Droit d&apos;opposition des destinataires</h2>
      <p>Chaque relance contient un lien permettant au destinataire de s&apos;opposer à tout nouvel envoi. L&apos;opposition est appliquée immédiatement et automatiquement ; l&apos;utilisateur peut également l&apos;enregistrer manuellement.</p>
      <h2>5. Sous-traitants</h2>
      <ul>
        <li>Supabase (base de données, authentification, stockage) — région [UE à préciser].</li>
        <li>Vercel (hébergement de l&apos;application).</li>
        <li>Resend (envoi des emails).</li>
        <li>OpenAI (génération de messages, uniquement lorsque l&apos;utilisateur utilise l&apos;assistant IA ; seules les informations nécessaires au message sont transmises).</li>
        <li>Stripe (paiements).</li>
      </ul>
      <p>Les transferts hors UE éventuels sont encadrés par les clauses contractuelles types de la Commission européenne.</p>
      <h2>6. Durées de conservation</h2>
      <p>Les données sont conservées pendant la durée de l&apos;abonnement, puis supprimées dans un délai de [90] jours après la clôture du compte, sauf obligations légales (factures : 10 ans).</p>
      <h2>7. Sécurité</h2>
      <p>Isolation stricte des données par entreprise (Row Level Security), chiffrement en transit (TLS) et au repos, clés d&apos;API conservées exclusivement côté serveur, journalisation des actions importantes.</p>
      <h2>8. Vos droits</h2>
      <p>Vous disposez des droits d&apos;accès, de rectification, d&apos;effacement, de limitation, de portabilité et d&apos;opposition. L&apos;export et la suppression sont disponibles depuis les paramètres. Pour toute demande : [email du DPO / contact]. Vous pouvez introduire une réclamation auprès de la CNIL (www.cnil.fr).</p>
      <h2>9. Cookies</h2>
      <p>Relance Pro n&apos;utilise que des cookies strictement nécessaires (session d&apos;authentification, entreprise active). Aucun cookie publicitaire ni de mesure d&apos;audience tierce.</p>
    </LegalPage>
  );
}
