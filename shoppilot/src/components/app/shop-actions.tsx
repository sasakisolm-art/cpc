"use client";
import { Trash2, Unplug } from "lucide-react";
import { deleteShopData, disconnectShop } from "@/actions/workspace";
import { ConfirmAction } from "@/components/app/confirm-action";

export function DisconnectShopButton({ shopId, domain }: { shopId: string; domain: string }) {
  return (
    <ConfirmAction
      label={
        <>
          <Unplug /> Déconnecter
        </>
      }
      title={`Déconnecter ${domain} ?`}
      description="ShopPilot supprimera son jeton d'accès et cessera toute synchronisation. Les données déjà importées restent consultables. Pensez à désinstaller aussi l'application depuis votre admin Shopify."
      confirmLabel="Déconnecter"
      run={() => disconnectShop(shopId)}
    />
  );
}

export function DeleteShopDataButton({ shopId, domain }: { shopId: string; domain: string }) {
  return (
    <ConfirmAction
      label={
        <>
          <Trash2 /> Supprimer les données
        </>
      }
      variant="ghost"
      title={`Supprimer les données de ${domain} ?`}
      description="Produits, commandes, générations IA et historique de synchronisation de cette boutique seront définitivement effacés de ShopPilot. Cette action est irréversible."
      confirmLabel="Supprimer définitivement"
      run={() => deleteShopData(shopId)}
    />
  );
}
