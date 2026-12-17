import { LegalPage } from "@/components/marketing/legal";

export const metadata = { title: "Mentions légales" };

export default function LegalNoticePage() {
  return (
    <LegalPage title="Mentions légales" updated="17 décembre 2026">
      <h2>Éditeur</h2>
      <p>
        [Raison sociale], [forme juridique] au capital de [montant] €, immatriculée au RCS de [ville] sous le numéro [SIREN], dont le siège social est situé [adresse]. Numéro de TVA intracommunautaire : [numéro].
      </p>
      <p>Directeur de la publication : [nom].</p>
      <p>Contact : [adresse email de contact].</p>
      <h2>Hébergement</h2>
      <p>Application hébergée par Vercel Inc., 440 N Barranca Ave #4133, Covina, CA 91723, États-Unis. Base de données hébergée par Supabase (région Union européenne).</p>
      <h2>Propriété intellectuelle</h2>
      <p>L&apos;ensemble des éléments du site et de l&apos;application ShopPilot AI est protégé par le droit de la propriété intellectuelle. Shopify est une marque déposée de Shopify Inc. ; ShopPilot AI est une application indépendante.</p>
    </LegalPage>
  );
}
