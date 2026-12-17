import { Sparkles } from "lucide-react";
import { ModulePlanned } from "@/components/app/module-planned";

export const metadata = { title: "Assistant IA" };

export default function AssistantPage() {
  return (
    <ModulePlanned
      title="Assistant IA"
      description="Posez vos questions sur votre boutique en langage naturel."
      icon={Sparkles}
      phase="Phase 6"
      capabilities={[
        "« Quels sont mes produits les plus vendus ? », « Analyse mes ventes du mois »…",
        "Réponses chiffrées calculées sur vos données synchronisées, avec la source de chaque chiffre",
        "Conseils pour le panier moyen, le réapprovisionnement et les opportunités commerciales",
        "Historique de vos conversations",
      ]}
      constraints={[
        "L'assistant interrogera vos données via des outils de calcul vérifiables : il ne pourra pas inventer de résultat.",
        "Chaque question consommera le quota IA de votre offre.",
      ]}
      available={[
        { label: "Insights du dashboard", href: "/app" },
        { label: "Analytics", href: "/app/analytics" },
        { label: "Fiches produits IA", href: "/app/produits" },
      ]}
    />
  );
}
