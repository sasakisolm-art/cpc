import { Lightbulb } from "lucide-react";
import { ModulePlanned } from "@/components/app/module-planned";

export const metadata = { title: "Recommandations" };

export default function RecommendationsPage() {
  return (
    <ModulePlanned
      title="Recommandations"
      description="Ventes additionnelles, bundles et produits complémentaires."
      icon={Lightbulb}
      phase="Phase 6"
      capabilities={[
        "Produits souvent achetés ensemble, calculés à partir de vos commandes réelles",
        "Suggestions de cross-selling, d'upsell et de bundles, chacune avec son explication",
        "Validation, modification ou rejet de chaque suggestion",
        "Suivi des clics et des conversions générés",
      ]}
      constraints={[
        "Les recommandations nécessitent un historique de commandes suffisant ; en dessous, aucune suggestion ne sera affichée.",
        "Disponible à partir de l'offre Pro.",
      ]}
      available={[{ label: "Produits les plus vendus", href: "/app/analytics" }]}
    />
  );
}
