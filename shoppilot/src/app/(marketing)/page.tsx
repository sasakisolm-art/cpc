import Link from "next/link";
import { ArrowRight, BarChart3, Boxes, Check, Clock, Languages, LineChart, Lock, Search, ShieldCheck, ShoppingCart, Sparkles, Store, Wand2, Workflow } from "lucide-react";
import { AppPreview } from "@/components/marketing/app-preview";
import { PricingCards } from "@/components/marketing/pricing-cards";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

const FEATURES = [
  { icon: BarChart3, title: "Dashboard en temps réel", text: "Chiffre d'affaires, commandes, panier moyen et produits phares, calculés sur vos vraies commandes Shopify et comparés à la période précédente.", available: true },
  { icon: Wand2, title: "Fiches produits IA", text: "Titres, descriptions, arguments de vente et SEO en 4 tonalités et 5 langues. Avant/après, édition, puis publication sur Shopify après validation.", available: true },
  { icon: Boxes, title: "Stocks intelligents", text: "Ruptures, stocks faibles et estimation du nombre de jours de stock restants selon vos ventes réelles.", available: true },
  { icon: LineChart, title: "Analytics avancées", text: "Évolution des ventes, répartition par produit, filtres temporels et sources de données clairement identifiées.", available: true },
  { icon: Sparkles, title: "Assistant IA", text: "Posez vos questions sur votre boutique en langage naturel et obtenez des réponses chiffrées vérifiables.", available: false },
  { icon: ShoppingCart, title: "Paniers abandonnés", text: "Scénarios de relance personnalisés, dans le respect du consentement marketing de vos clients.", available: false },
  { icon: Workflow, title: "Automatisations", text: "Alertes de rupture, rapports hebdomadaires et analyses automatiques de vos nouveaux produits.", available: false },
  { icon: Search, title: "Recommandations", text: "Cross-selling et bundles déduits des produits réellement achetés ensemble.", available: false },
];

const FAQ = [
  ["Mes données Shopify sont-elles en sécurité ?", "La connexion passe par l'OAuth officiel de Shopify. Les jetons d'accès sont chiffrés (AES-256-GCM) et ne quittent jamais nos serveurs. Chaque espace est isolé par des règles de sécurité au niveau de la base de données."],
  ["ShopPilot peut-il modifier ma boutique sans mon accord ?", "Non. Aucune fiche produit n'est modifiée sans votre validation explicite dans une fenêtre de confirmation, et ShopPilot ne modifie jamais vos stocks."],
  ["Stockez-vous les données de mes clients ?", "Non. ShopPilot importe les montants et contenus des commandes, mais aucune donnée personnelle de vos clients (nom, email, adresse)."],
  ["Les chiffres affichés sont-ils fiables ?", "Tous les indicateurs sont calculés à partir de vos commandes synchronisées. Les estimations (comme la couverture de stock) sont toujours signalées comme telles, et l'IA n'invente aucun chiffre."],
  ["Puis-je connecter plusieurs boutiques ?", "Oui, avec l'offre Business (jusqu'à 5 boutiques), avec un sélecteur pour passer de l'une à l'autre."],
  ["Comment fonctionne l'essai gratuit ?", "14 jours avec les fonctionnalités Starter, sans carte bancaire. Vous choisissez ensuite l'offre qui vous convient."],
];

export default function HomePage() {
  return (
    <>
      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_50%_at_50%_0%,rgba(99,91,255,0.12),transparent)]" />
        <div className="relative mx-auto max-w-6xl px-4 pb-16 pt-16 sm:px-6 sm:pt-24">
          <div className="mx-auto max-w-3xl text-center">
            <Badge variant="default" className="mb-6">
              <Sparkles className="size-3" /> L&apos;assistant IA des marchands Shopify
            </Badge>
            <h1 className="text-4xl font-semibold tracking-tight text-foreground sm:text-6xl sm:leading-[1.05]">
              Pilotez votre boutique Shopify <span className="bg-gradient-to-r from-[#635BFF] to-[#8B5CF6] bg-clip-text text-transparent">avec l&apos;IA</span>
            </h1>
            <p className="mx-auto mt-6 max-w-2xl text-lg text-muted-foreground">
              Comprenez vos performances, optimisez vos fiches produits et anticipez vos ruptures. Une seule interface, vos vraies données, aucune approximation.
            </p>
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Button asChild size="lg" className="w-full sm:w-auto">
                <Link href="/inscription">
                  <Store /> Connecter ma boutique Shopify
                </Link>
              </Button>
              <Button asChild size="lg" variant="secondary" className="w-full sm:w-auto">
                <Link href="#fonctionnalites">Découvrir les fonctionnalités</Link>
              </Button>
            </div>
            <p className="mt-4 text-xs text-muted-foreground">14 jours gratuits · Sans carte bancaire · Installation en 2 minutes</p>
          </div>
          <div className="mx-auto mt-16 max-w-5xl">
            <AppPreview />
          </div>
        </div>
      </section>

      <section className="border-y border-border bg-white">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-14 sm:px-6 md:grid-cols-3">
          {[
            { icon: Store, title: "Connexion officielle Shopify", text: "OAuth sécurisé, permissions minimales, synchronisation continue par webhooks." },
            { icon: ShieldCheck, title: "Vos données, vos décisions", text: "Rien n'est publié ni modifié sans votre validation explicite." },
            { icon: Lock, title: "Conforme RGPD", text: "Aucune donnée personnelle client stockée, hébergement dans l'Union européenne." },
          ].map((f) => (
            <div key={f.title} className="flex gap-4">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary-soft">
                <f.icon className="size-5 text-primary" />
              </span>
              <div>
                <p className="font-medium">{f.title}</p>
                <p className="mt-1 text-sm text-muted-foreground">{f.text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section id="fonctionnalites" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-24 sm:px-6">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-sm font-semibold text-primary">Fonctionnalités</p>
          <h2 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">Tout pour faire grandir votre boutique</h2>
          <p className="mt-4 text-muted-foreground">Des outils concrets, branchés sur vos données réelles. Nous indiquons clairement ce qui est disponible et ce qui arrive.</p>
        </div>
        <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((f) => (
            <div key={f.title} className="group rounded-2xl border border-border bg-white p-6 shadow-card transition-all hover:-translate-y-0.5 hover:shadow-elevated">
              <div className="flex items-center justify-between">
                <span className="flex size-10 items-center justify-center rounded-xl bg-primary-soft">
                  <f.icon className="size-5 text-primary" />
                </span>
                {f.available ? (
                  <Badge variant="success">Disponible</Badge>
                ) : (
                  <Badge variant="neutral">
                    <Clock className="size-3" /> Bientôt
                  </Badge>
                )}
              </div>
              <p className="mt-5 font-semibold">{f.title}</p>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{f.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="ia" className="scroll-mt-20 bg-sidebar">
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-24 sm:px-6 lg:grid-cols-2">
          <div>
            <p className="text-sm font-semibold text-[#a5a0ff]">Fiches produits IA</p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight text-white sm:text-4xl">Des fiches qui vendent, sans rien inventer</h2>
            <p className="mt-4 text-slate-400">L&apos;IA réécrit vos fiches à partir des informations existantes : elle n&apos;ajoute aucune caractéristique, matière ou chiffre qui ne figure pas dans votre catalogue.</p>
            <ul className="mt-8 space-y-3">
              {["4 tonalités : professionnelle, premium, persuasive, minimaliste", "Traduction en anglais, espagnol, allemand et italien", "Meta title et meta description dans les limites recommandées", "Comparaison avant / après et édition libre", "Publication sur Shopify uniquement après confirmation"].map((t) => (
                <li key={t} className="flex gap-3 text-sm text-slate-300">
                  <Check className="mt-0.5 size-4 shrink-0 text-[#a5a0ff]" />
                  {t}
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-6">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl bg-white/[0.04] p-4 ring-1 ring-white/10">
                <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">Avant</p>
                <p className="mt-2 font-medium text-white">Tasse céramique</p>
                <p className="mt-2 text-sm text-slate-400">Tasse 350 ml. Passe au lave-vaisselle.</p>
              </div>
              <div className="rounded-xl bg-primary/15 p-4 ring-1 ring-primary/40">
                <p className="flex items-center gap-1 text-[11px] font-medium uppercase tracking-wide text-[#a5a0ff]">
                  <Sparkles className="size-3" /> Après · Premium
                </p>
                <p className="mt-2 font-medium text-white">Tasse en céramique 350 ml</p>
                <p className="mt-2 text-sm text-slate-300">Une contenance généreuse de 350 ml pour vos boissons chaudes, et un entretien simplifié : elle passe au lave-vaisselle.</p>
              </div>
            </div>
            <div className="mt-4 flex items-center gap-2 rounded-xl bg-white/[0.04] p-3 text-xs text-slate-400 ring-1 ring-white/10">
              <Languages className="size-4 text-[#a5a0ff]" /> Exemple illustratif : seules les informations d&apos;origine (350 ml, lave-vaisselle) sont reprises.
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-24 sm:px-6">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-sm font-semibold text-primary">Tarifs</p>
          <h2 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">Une offre pour chaque étape</h2>
          <p className="mt-4 text-muted-foreground">Commencez gratuitement pendant 14 jours. Sans engagement.</p>
        </div>
        <div className="mt-14">
          <PricingCards />
        </div>
      </section>

      <section id="faq" className="scroll-mt-20 border-t border-border bg-white">
        <div className="mx-auto max-w-3xl px-4 py-24 sm:px-6">
          <h2 className="text-center text-3xl font-semibold tracking-tight">Questions fréquentes</h2>
          <div className="mt-10 divide-y divide-border rounded-2xl border border-border">
            {FAQ.map(([q, a]) => (
              <details key={q} className="group p-5 [&_summary::-webkit-details-marker]:hidden">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium">
                  {q}
                  <span className="text-xl leading-none text-muted-foreground transition-transform group-open:rotate-45">+</span>
                </summary>
                <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-24 sm:px-6">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#635BFF] to-[#4338CA] px-8 py-14 text-center sm:px-16">
          <div className="pointer-events-none absolute -right-20 -top-20 size-72 rounded-full bg-white/10 blur-3xl" />
          <h2 className="relative text-3xl font-semibold tracking-tight text-white sm:text-4xl">Prêt à piloter votre boutique ?</h2>
          <p className="relative mx-auto mt-3 max-w-xl text-indigo-100">Connectez Shopify en 2 minutes et découvrez vos indicateurs dès la première synchronisation.</p>
          <Button asChild size="lg" variant="secondary" className="relative mt-8">
            <Link href="/inscription">
              Connecter ma boutique Shopify <ArrowRight />
            </Link>
          </Button>
        </div>
      </section>
    </>
  );
}
