import Link from "next/link";
import { LogOut } from "lucide-react";
import { signOut, signOutEverywhere } from "@/actions/auth";
import { PageHeader } from "@/components/app/page-header";
import { DeleteAccountForm, PasswordForm, PreferencesForm, ProfileForm, WorkspaceForm } from "@/components/app/settings-forms";
import { DeleteShopDataButton, DisconnectShopButton } from "@/components/app/shop-actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { planLabel } from "@/lib/plans";
import { getSessionContext, isAdmin } from "@/lib/session";
import { cn, formatDateTime } from "@/lib/utils";

export const metadata = { title: "Paramètres" };

const TABS = [
  { id: "profil", label: "Profil" },
  { id: "entreprise", label: "Entreprise" },
  { id: "boutiques", label: "Boutiques" },
  { id: "preferences", label: "Préférences" },
  { id: "notifications", label: "Notifications" },
  { id: "securite", label: "Sécurité" },
  { id: "abonnement", label: "Abonnement" },
  { id: "donnees", label: "Données" },
] as const;

export default async function SettingsPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const tab = TABS.find((t) => t.id === sp.onglet)?.id ?? "profil";
  const ctx = await getSessionContext();
  const admin = isAdmin(ctx.role);

  return (
    <>
      <PageHeader title="Paramètres" description="Gérez votre compte, votre entreprise et vos données." />
      <div className="flex flex-col gap-6 lg:flex-row">
        <nav className="flex shrink-0 gap-1 overflow-x-auto lg:w-52 lg:flex-col" aria-label="Sections des paramètres">
          {TABS.map((t) => (
            <Link
              key={t.id}
              href={`/app/parametres?onglet=${t.id}`}
              aria-current={tab === t.id ? "page" : undefined}
              className={cn("whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium transition-colors", tab === t.id ? "bg-white text-foreground shadow-card ring-1 ring-border" : "text-muted-foreground hover:bg-white/60 hover:text-foreground")}
            >
              {t.label}
            </Link>
          ))}
        </nav>
        <div className="min-w-0 flex-1 space-y-6">
          {tab === "profil" && (
            <Card>
              <CardHeader>
                <CardTitle>Profil</CardTitle>
                <CardDescription>Vos informations personnelles.</CardDescription>
              </CardHeader>
              <CardContent>
                <ProfileForm fullName={ctx.user.fullName} email={ctx.user.email} />
              </CardContent>
            </Card>
          )}
          {tab === "entreprise" && (
            <Card>
              <CardHeader>
                <CardTitle>Entreprise</CardTitle>
                <CardDescription>
                  Votre rôle : <Badge variant="neutral">{ctx.role === "owner" ? "Propriétaire" : ctx.role === "admin" ? "Administrateur" : "Membre"}</Badge>
                </CardDescription>
              </CardHeader>
              <CardContent>
                <WorkspaceForm name={ctx.workspace.name} disabled={!admin} />
              </CardContent>
            </Card>
          )}
          {tab === "boutiques" && (
            <Card>
              <CardHeader>
                <CardTitle>Boutiques connectées</CardTitle>
                <CardDescription>
                  {ctx.shops.length} / {ctx.entitlements.limits.shops} boutique{ctx.entitlements.limits.shops > 1 ? "s" : ""} selon votre offre.{" "}
                  <Link href="/app/integrations" className="font-medium text-primary hover:underline">
                    Connecter une boutique
                  </Link>
                </CardDescription>
              </CardHeader>
              <CardContent>
                {ctx.shops.length === 0 ? (
                  <p className="text-sm text-muted-foreground">Aucune boutique connectée.</p>
                ) : (
                  <ul className="divide-y divide-border rounded-lg border border-border">
                    {ctx.shops.map((s) => (
                      <li key={s.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
                        <div className="min-w-0 flex-1">
                          <p className="font-medium">{s.name ?? s.shop_domain}</p>
                          <p className="text-xs text-muted-foreground">
                            {s.shop_domain} · connectée le {formatDateTime(s.installed_at)}
                          </p>
                        </div>
                        <div className="flex gap-2">
                          {admin && s.status === "active" && <DisconnectShopButton shopId={s.id} domain={s.shop_domain} />}
                          {ctx.role === "owner" && <DeleteShopDataButton shopId={s.id} domain={s.shop_domain} />}
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          )}
          {tab === "preferences" && (
            <Card>
              <CardHeader>
                <CardTitle>Préférences</CardTitle>
                <CardDescription>Appliquées à tout l'espace de travail.</CardDescription>
              </CardHeader>
              <CardContent>
                <PreferencesForm prefs={ctx.workspace.preferences} disabled={!admin} />
              </CardContent>
            </Card>
          )}
          {tab === "notifications" && (
            <Card>
              <CardHeader>
                <CardTitle>Notifications</CardTitle>
                <CardDescription>Les événements importants (connexion, synchronisation, publication, erreurs) apparaissent dans le centre de notifications en haut de l'écran.</CardDescription>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground">
                Les notifications par email (alertes de stock, rapport hebdomadaire) seront activées avec le module Automatisations. Votre préférence de rapport hebdomadaire se règle dans l'onglet{" "}
                <Link href="/app/parametres?onglet=preferences" className="font-medium text-primary hover:underline">
                  Préférences
                </Link>
                .
              </CardContent>
            </Card>
          )}
          {tab === "securite" && (
            <>
              <Card>
                <CardHeader>
                  <CardTitle>Mot de passe</CardTitle>
                </CardHeader>
                <CardContent>
                  <PasswordForm />
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle>Sessions</CardTitle>
                  <CardDescription>Déconnectez cet appareil ou tous les appareils où votre compte est ouvert.</CardDescription>
                </CardHeader>
                <CardContent className="flex flex-wrap gap-2">
                  <form action={signOut}>
                    <Button variant="secondary" type="submit">
                      <LogOut /> Se déconnecter
                    </Button>
                  </form>
                  <form action={signOutEverywhere}>
                    <Button variant="secondary" type="submit">
                      Déconnecter tous les appareils
                    </Button>
                  </form>
                </CardContent>
              </Card>
            </>
          )}
          {tab === "abonnement" && (
            <Card>
              <CardHeader>
                <CardTitle>Abonnement</CardTitle>
                <CardDescription>
                  Offre actuelle : <strong>{planLabel(ctx.entitlements.plan)}</strong>
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button asChild variant="secondary">
                  <Link href="/app/abonnement">Voir les offres et la consommation</Link>
                </Button>
              </CardContent>
            </Card>
          )}
          {tab === "donnees" && (
            <>
              <Card>
                <CardHeader>
                  <CardTitle>Vos données</CardTitle>
                  <CardDescription>Ce que ShopPilot conserve, et ce qu'il ne conserve pas.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-2 text-sm text-slate-600">
                  <p>• Produits, variantes, stocks et commandes (montants, statuts, lignes) de vos boutiques connectées.</p>
                  <p>• Aucune donnée personnelle de vos clients : ni nom, ni email, ni adresse, ni téléphone.</p>
                  <p>• Les jetons d'accès Shopify sont chiffrés (AES-256-GCM) et ne sont jamais envoyés au navigateur.</p>
                  <p>• À la désinstallation de l'application, Shopify nous demande d'effacer les données de la boutique : elles sont supprimées automatiquement.</p>
                </CardContent>
              </Card>
              <Card className="border-red-200">
                <CardHeader>
                  <CardTitle className="text-danger">Supprimer mon compte</CardTitle>
                  <CardDescription>Supprime votre compte et les espaces dont vous êtes le seul propriétaire, avec toutes leurs données. Irréversible.</CardDescription>
                </CardHeader>
                <CardContent>
                  <DeleteAccountForm />
                </CardContent>
              </Card>
            </>
          )}
        </div>
      </div>
    </>
  );
}
