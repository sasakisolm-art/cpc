import Link from "next/link";

import { BarChart3, Boxes, Check, CheckCircle2, ShieldCheck, Sparkles, Store } from "lucide-react";
import { ShopConnectForm } from "@/components/app/shop-connect-form";
import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/misc";
import { serverConfig } from "@/lib/env";
import { getSessionContext } from "@/lib/session";
import { cn } from "@/lib/utils";
import { PreferencesStep } from "./preferences-step";
import { SyncStep } from "./sync-step";

export const metadata = { title: "Bienvenue" };

const STEPS = ["Présentation", "Boutique", "Synchronisation", "Préférences", "Dashboard"];

export default async function OnboardingPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const ctx = await getSessionContext();
  let step = Math.min(4, Math.max(1, Number(sp.etape) || 1));
  if (step === 3 && !ctx.shop) step = 2;

  return (
    <div className="min-h-screen bg-background">
      <header className="flex h-16 items-center justify-between border-b border-border bg-white px-6">
        <Logo />
        <p className="text-sm text-muted-foreground">
          Étape {step} sur {STEPS.length}
        </p>
      </header>
      <div className="mx-auto max-w-2xl px-4 py-10 sm:py-14">
        <ol className="mb-10 flex items-center gap-2" aria-label="Progression">
          {STEPS.map((label, i) => {
            const n = i + 1;
            const done = n < step;
            const current = n === step;
            return (
              <li key={label} className="flex flex-1 flex-col gap-2">
                <div className={cn("h-1 rounded-full transition-colors", done || current ? "bg-primary" : "bg-slate-200")} />
                <span className={cn("hidden text-xs font-medium sm:block", current ? "text-foreground" : "text-muted-foreground")}>
                  {done && <Check className="mr-1 inline size-3 text-primary" />}
                  {label}
                </span>
              </li>
            );
          })}
        </ol>

        <div className="animate-fade-in rounded-2xl border border-border bg-white p-6 shadow-card sm:p-10">
          {step === 1 && (
            <>
              <p className="text-sm font-medium text-primary">Bienvenue {ctx.user.fullName.split(" ")[0]} 👋</p>
              <h1 className="mt-1 text-2xl font-semibold tracking-tight">ShopPilot AI, votre copilote Shopify</h1>
              <p className="mt-2 text-muted-foreground">En quelques minutes, centralisez les indicateurs de votre boutique et optimisez votre catalogue avec l&apos;IA.</p>
              <div className="mt-8 grid gap-4 sm:grid-cols-2">
                {[
                  { icon: BarChart3, title: "Dashboard en temps réel", text: "CA, commandes, panier moyen, produits phares." },
                  { icon: Sparkles, title: "Fiches produits IA", text: "Titres, descriptions et SEO en 4 tonalités et 5 langues." },
                  { icon: Boxes, title: "Stocks intelligents", text: "Ruptures et risques estimés selon vos ventes." },
                  { icon: ShieldCheck, title: "Vos données protégées", text: "Rien n'est modifié sans votre validation." },
                ].map((f) => (
                  <div key={f.title} className="rounded-xl border border-border p-4">
                    <f.icon className="size-5 text-primary" />
                    <p className="mt-3 font-medium">{f.title}</p>
                    <p className="mt-0.5 text-sm text-muted-foreground">{f.text}</p>
                  </div>
                ))}
              </div>
              <div className="mt-8 flex justify-end">
                <Button asChild size="lg">
                  <Link href="/onboarding?etape=2">Commencer</Link>
                </Button>
              </div>
            </>
          )}

          {step === 2 && (
            <>
              <div className="mb-6 flex size-12 items-center justify-center rounded-xl bg-[#95BF47]/15">
                <Store className="size-6 text-[#5E8E3E]" />
              </div>
              <h1 className="text-2xl font-semibold tracking-tight">Connectez votre boutique Shopify</h1>
              <p className="mb-6 mt-2 text-muted-foreground">Vous allez être redirigé vers Shopify pour autoriser ShopPilot. Seules les permissions nécessaires sont demandées.</p>
              {sp.erreur && (
                <Alert variant="danger" className="mb-4">
                  La connexion n&apos;a pas abouti. Vérifiez l&apos;adresse de la boutique et réessayez.
                </Alert>
              )}
              {!serverConfig.shopify && (
                <Alert variant="warning" className="mb-4" title="Connexion Shopify non configurée">
                  L&apos;administrateur de cette instance doit renseigner les clés de l&apos;application Shopify.
                </Alert>
              )}
              {ctx.shop ? (
                <div className="space-y-6">
                  <div className="flex items-center gap-3 rounded-xl border border-green-200 bg-success-soft/50 p-4">
                    <CheckCircle2 className="size-5 text-success" />
                    <p className="text-sm">
                      <strong>{ctx.shop.name ?? ctx.shop.shop_domain}</strong> est connectée.
                    </p>
                  </div>
                  <div className="flex justify-end">
                    <Button asChild size="lg">
                      <Link href="/onboarding?etape=3">Continuer</Link>
                    </Button>
                  </div>
                </div>
              ) : (
                <>
                  <ShopConnectForm disabled={!serverConfig.shopify} />
                  <div className="mt-8 flex justify-between border-t border-border pt-6 text-sm">
                    <Link href="/onboarding?etape=1" className="text-muted-foreground hover:text-foreground">
                      Retour
                    </Link>
                    <Link href="/onboarding?etape=4" className="text-muted-foreground hover:text-foreground">
                      Connecter plus tard
                    </Link>
                  </div>
                </>
              )}
            </>
          )}

          {step === 3 && ctx.shop && (
            <>
              <h1 className="text-2xl font-semibold tracking-tight">Synchronisation des données</h1>
              <p className="mb-6 mt-2 text-muted-foreground">ShopPilot importe vos données réelles. Aucune donnée personnelle de vos clients n&apos;est stockée.</p>
              <SyncStep shopId={ctx.shop.id} shopName={ctx.shop.name ?? ctx.shop.shop_domain} alreadySynced={ctx.shop.sync_status === "success"} />
            </>
          )}

          {step === 4 && (
            <>
              <h1 className="text-2xl font-semibold tracking-tight">Vos préférences</h1>
              <p className="mb-6 mt-2 text-muted-foreground">Modifiables à tout moment dans les paramètres.</p>
              <PreferencesStep prefs={ctx.workspace.preferences} />
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export const dynamic = "force-dynamic";
