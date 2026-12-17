import Link from "next/link";
import { Alert } from "@/components/ui/misc";
import { SyncButton } from "@/components/app/sync-button";
import type { Shop } from "@/lib/types";
import { formatDate, formatDateTime } from "@/lib/utils";

/** Bandeaux d'état de la boutique : reconnexion, erreurs et limites de données. */
export function ShopStatusAlerts({ shop, partial, syncedSince }: { shop: Shop; partial?: boolean; syncedSince?: string | null }) {
  return (
    <div className="mb-6 space-y-3 empty:hidden">
      {shop.status === "needs_reauth" && (
        <Alert variant="warning" title="Reconnexion nécessaire">
          L'accès à {shop.shop_domain} a expiré ou a été retiré. Les données affichées datent du {formatDateTime(shop.last_synced_at)}.{" "}
          <a href={`/api/shopify/install?shop=${shop.shop_domain}`} className="font-medium underline">
            Reconnecter la boutique
          </a>
        </Alert>
      )}
      {shop.status === "active" && shop.sync_status === "never" && (
        <Alert variant="info" title="Première synchronisation à lancer">
          <div className="flex flex-wrap items-center gap-3">
            <span>Importez vos produits et commandes pour afficher vos statistiques.</span>
            <SyncButton shopId={shop.id} size="sm" label="Lancer la synchronisation" />
          </div>
        </Alert>
      )}
      {shop.sync_status === "error" && shop.status === "active" && (
        <Alert variant="danger" title="La dernière synchronisation a échoué">
          {shop.sync_error ?? "Erreur inconnue."} Consultez l'<Link href="/app/historique" className="font-medium underline">historique</Link> ou relancez la synchronisation.
        </Alert>
      )}
      {partial && syncedSince && (
        <Alert variant="info">
          Les commandes sont disponibles depuis le {formatDate(syncedSince)} : Shopify ne donne accès qu'aux 60 derniers jours sans autorisation étendue. La comparaison avec la période précédente peut être incomplète.
        </Alert>
      )}
    </div>
  );
}
