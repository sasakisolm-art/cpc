import { ShoppingCart } from "lucide-react";
import { ModulePlanned } from "@/components/app/module-planned";

export const metadata = { title: "Paniers abandonnés" };

export default function AbandonedCartsPage() {
  return (
    <ModulePlanned
      title="Paniers abandonnés"
      description="Récupérez les ventes perdues avec des relances personnalisées."
      icon={ShoppingCart}
      phase="Phase 7"
      capabilities={[
        "Liste des checkouts abandonnés exposés par Shopify : montant, date, produits, statut",
        "Scénarios de relance configurables (ex. 1 h, 24 h, 48 h) avec messages personnalisés par l'IA",
        "Prévisualisation, activation / désactivation et suivi des conversions",
        "Arrêt automatique du scénario dès qu'une commande correspondante est passée, sans double relance",
      ]}
      constraints={[
        "Shopify n'expose que les checkouts où le client a saisi ses coordonnées : les paniers anonymes ne sont pas accessibles.",
        "L'accès aux coordonnées client exige l'approbation « données client protégées » de Shopify et une permission supplémentaire.",
        "Seuls les clients ayant consenti au marketing pourront être relancés, en complément de la relance native de Shopify.",
      ]}
    />
  );
}
