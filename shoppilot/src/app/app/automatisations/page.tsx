import { Workflow } from "lucide-react";
import { ModulePlanned } from "@/components/app/module-planned";

export const metadata = { title: "Automatisations" };

export default function AutomationsPage() {
  return (
    <ModulePlanned
      title="Automatisations"
      description="Déclencheurs, conditions et actions pour gagner du temps."
      icon={Workflow}
      phase="Phase 7"
      capabilities={[
        "Constructeur : déclencheur → conditions → délais → actions",
        "Alerte de rupture imminente, alerte de baisse des ventes, rapport hebdomadaire",
        "Analyse automatique des nouveaux produits et génération de description IA soumise à validation",
        "Historique d'exécution détaillé de chaque automatisation",
      ]}
      constraints={[
        "Exécution par tâches planifiées avec reprise sur erreur, journalisation et protection anti-doublon.",
        "Aucune automatisation ne modifiera votre boutique sans une validation explicite.",
        "Disponible à partir de l'offre Pro.",
      ]}
      available={[{ label: "Suivi des stocks", href: "/app/stocks" }]}
    />
  );
}
