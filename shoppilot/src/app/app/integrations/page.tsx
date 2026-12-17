import { BarChart3, CheckCircle2, Mail, Megaphone, Send, Store } from "lucide-react";
import { PageHeader } from "@/components/app/page-header";
import { ShopConnectForm } from "@/components/app/shop-connect-form";
import { DisconnectShopButton } from "@/components/app/shop-actions";
import { SyncButton } from "@/components/app/sync-button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert } from "@/components/ui/misc";
import { serverConfig, SHOPIFY_SCOPES } from "@/lib/env";
import { getSessionContext, isAdmin } from "@/lib/session";
import { formatDateTime } from "@/lib/utils";

export const metadata = { title: "Intégrations" };

const ERRORS: Record<string, string> = {
  shopify_non_configure: "L'application Shopify n'est pas encore configurée sur ce serveur (SHOPIFY_API_KEY, SHOPIFY_API_SECRET, TOKEN_ENCRYPTION_KEY et SUPABASE_SERVICE_ROLE_KEY).",
  domaine_invalide: "Adresse de boutique invalide. Utilisez le format ma-boutique.myshopify.com.",
  boutique_deja_liee: "Cette boutique est déjà connectée à un autre espace ShopPilot.",
  limite_boutiques: "Votre offre ne permet pas de connecter une boutique supplémentaire. Passez à l'offre Business pour gérer plusieurs boutiques.",
  droits_insuffisants: "Seuls les administrateurs de l'espace peuvent connecter une boutique.",
  signature_invalide: "La réponse de Shopify n'a pas pu être authentifiée. Recommencez la connexion.",
  etat_invalide: "La demande de connexion a expiré ou n'est pas valide. Recommencez la connexion.",
  session_expiree: "Votre session a expiré pendant la connexion. Reconnectez-vous puis recommencez.",
  echange_jeton: "Shopify a refusé l'autorisation. Recommencez la connexion.",
  permissions_refusees: "Toutes les autorisations nécessaires n'ont pas été accordées.",
  parametres_manquants: "Réponse de Shopify incomplète. Recommencez la connexion.",
  espace_introuvable: "Espace de travail introuvable.",
  erreur_interne: "Une erreur interne est survenue. Réessayez dans quelques instants.",
};

const SCOPE_LABEL: Record<string, string> = {
  read_products: "Lire les produits",
  write_products: "Modifier les fiches produits (uniquement après votre validation)",
  read_orders: "Lire les commandes des 60 derniers jours (sans données personnelles clients)",
  read_inventory: "Lire les niveaux de stock",
};

const FUTURE = [
  { name: "Gmail", description: "Envoi des relances et rapports depuis votre adresse.", icon: Mail },
  { name: "Klaviyo", description: "Synchronisation des segments et des flux email.", icon: Send },
  { name: "Mailchimp", description: "Envoi de campagnes à vos abonnés consentants.", icon: Send },
  { name: "Google Analytics", description: "Trafic et conversion de la boutique.", icon: BarChart3 },
  { name: "Meta Ads", description: "Performance de vos campagnes publicitaires.", icon: Megaphone },
];

export default async function IntegrationsPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const ctx = await getSessionContext();
  const admin = isAdmin(ctx.role);
  const autoSyncShop = sp.sync ? ctx.shop : null;

  return (
    <>
      <PageHeader title="Intégrations" description="Connectez vos outils. Une intégration n'apparaît comme connectée qu'après une authentification réelle." />
      {sp.erreur && (
        <Alert variant="danger" title="Connexion impossible" className="mb-6">
          {ERRORS[sp.erreur] ?? "Une erreur est survenue."}
        </Alert>
      )}
      {sp.connectee && (
        <Alert variant="success" title="Boutique connectée" className="mb-6">
          La synchronisation de vos produits et commandes démarre.
        </Alert>
      )}

      <Card>
        <CardHeader className="flex-row items-start gap-4">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-[#95BF47]/15">
            <Store className="size-5 text-[#5E8E3E]" />
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <CardTitle>Shopify</CardTitle>
              {ctx.shops.some((s) => s.status === "active") ? <Badge variant="success">Connecté</Badge> : <Badge variant="neutral">Non connecté</Badge>}
            </div>
            <CardDescription>Produits, commandes et stocks, synchronisés en continu par webhooks. Jetons chiffrés, jamais exposés au navigateur.</CardDescription>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          {!serverConfig.shopify && (
            <Alert variant="warning" title="Configuration serveur requise">
              Renseignez SHOPIFY_API_KEY, SHOPIFY_API_SECRET et TOKEN_ENCRYPTION_KEY (voir la documentation d'installation) pour activer la connexion.
            </Alert>
          )}
          {ctx.shops.length > 0 && (
            <ul className="divide-y divide-border rounded-lg border border-border">
              {ctx.shops.map((s) => (
                <li key={s.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="truncate font-medium">{s.name ?? s.shop_domain}</p>
                      {s.status === "active" ? <Badge variant="success">Active</Badge> : <Badge variant="warning">Reconnexion requise</Badge>}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {s.shop_domain}
                      {s.shopify_plan && ` · ${s.shopify_plan}`} · {s.currency} · dernière synchronisation : {s.last_synced_at ? formatDateTime(s.last_synced_at) : "jamais"}
                    </p>
                    {s.sync_status === "error" && s.sync_error && <p className="mt-1 text-xs text-danger">{s.sync_error}</p>}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {s.status === "active" ? (
                      <SyncButton shopId={s.id} size="sm" autoStart={autoSyncShop?.id === s.id && s.sync_status !== "running"} />
                    ) : (
                      admin && (
                        <a href={`/api/shopify/install?shop=${s.shop_domain}`} className="inline-flex h-8 items-center rounded-lg bg-primary px-3 text-xs font-medium text-white hover:bg-primary-hover">
                          Reconnecter
                        </a>
                      )
                    )}
                    {admin && s.status === "active" && <DisconnectShopButton shopId={s.id} domain={s.shop_domain} />}
                  </div>
                </li>
              ))}
            </ul>
          )}
          {admin ? (
            <div>
              <p className="mb-2 text-sm font-medium">{ctx.shops.length ? "Connecter une autre boutique" : "Connecter votre boutique"}</p>
              <ShopConnectForm disabled={!serverConfig.shopify} compact />
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">Seuls les administrateurs peuvent connecter une boutique.</p>
          )}
          <div className="rounded-lg bg-slate-50 p-4">
            <p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">Autorisations demandées (minimum nécessaire)</p>
            <ul className="grid gap-1.5 sm:grid-cols-2">
              {SHOPIFY_SCOPES.map((s) => (
                <li key={s} className="flex gap-2 text-sm text-slate-600">
                  <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" />
                  {SCOPE_LABEL[s] ?? s}
                </li>
              ))}
            </ul>
          </div>
        </CardContent>
      </Card>

      <h2 className="mb-3 mt-8 text-base font-semibold">Prochaines intégrations</h2>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {FUTURE.map((f) => (
          <Card key={f.name} className="p-5">
            <div className="flex items-center gap-3">
              <span className="flex size-9 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                <f.icon className="size-4" />
              </span>
              <div className="min-w-0">
                <p className="font-medium">{f.name}</p>
                <Badge variant="neutral" className="mt-0.5">
                  Prévu
                </Badge>
              </div>
            </div>
            <p className="mt-3 text-sm text-muted-foreground">{f.description}</p>
          </Card>
        ))}
      </div>
    </>
  );
}
