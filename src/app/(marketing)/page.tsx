import Link from "next/link";
import { ArrowRight, BarChart3, BellRing, CalendarClock, Check, FileSearch, ShieldCheck, Sparkles, TimerReset, Users, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AppPreview } from "@/components/marketing/app-preview";
import { PlanCards } from "@/components/pricing-table";

const FEATURES = [
  { icon: FileSearch, title: "Tous vos devis au même endroit", text: "Importez vos devis PDF, associez-les à vos clients et suivez leur statut d'un coup d'œil : envoyé, en attente, relancé, accepté…" },
  { icon: Zap, title: "Relances automatiques", text: "J+3, J+7, J+14 : définissez votre scénario une fois, Relance Pro relance à votre place, au bon moment, avec votre signature." },
  { icon: Sparkles, title: "Messages rédigés par l'IA", text: "Générez une relance personnalisée (professionnelle, amicale ou directe) en un clic, puis ajustez-la avant l'envoi." },
  { icon: BellRing, title: "Priorités du jour", text: "Le tableau de bord vous montre les devis qui attendent depuis trop longtemps. Un bouton, et la relance part." },
  { icon: BarChart3, title: "Des statistiques honnêtes", text: "Taux de réponse, taux de conversion, montants en attente : calculés uniquement à partir de vos données réelles." },
  { icon: ShieldCheck, title: "Conforme au RGPD", text: "Lien de désinscription dans chaque email, respect des oppositions, données isolées et hébergées en Europe." },
];

const STEPS = [
  { title: "Créez votre compte", text: "En 30 secondes, sans carte bancaire." },
  { title: "Ajoutez vos devis en cours", text: "Client, montant, date d'envoi et PDF." },
  { title: "Validez votre scénario", text: "Relance Pro relance pour vous, chaque matin." },
];

const TESTIMONIALS = [
  { quote: "Avant, je relançais quand j'y pensais… c'est-à-dire rarement. Maintenant c'est automatique et mes clients me répondent.", name: "Thomas, plombier chauffagiste", place: "Lyon" },
  { quote: "Les messages générés sont polis et ne font pas « robot ». Je les retouche à peine.", name: "Sophie, architecte d'intérieur", place: "Nantes" },
  { quote: "On voit enfin combien de devis dorment dans les tiroirs. Le tableau de bord est devenu notre réunion du lundi.", name: "Karim, gérant d'une PME de rénovation", place: "Lille" },
];

const FAQ = [
  { q: "Les relances partent-elles de mon adresse email ?", a: "Les emails sont envoyés par notre service d'envoi avec votre nom d'expéditeur, et les réponses de vos clients arrivent directement sur votre adresse (« répondre à »). La connexion directe à Gmail et Outlook est en préparation." },
  { q: "Que se passe-t-il quand un client accepte le devis ?", a: "Dès que vous marquez le devis comme accepté (ou refusé, annulé), toutes les relances s'arrêtent automatiquement. Il en va de même si le client demande à ne plus être contacté." },
  { q: "Puis-je modifier les messages avant l'envoi ?", a: "Oui. Les modèles sont entièrement personnalisables et chaque message généré par l'IA peut être relu et modifié avant l'envoi manuel." },
  { q: "Mes données sont-elles en sécurité ?", a: "Les données de chaque entreprise sont strictement isolées (Row Level Security), chiffrées en transit et au repos, et vous pouvez les exporter ou les supprimer à tout moment." },
  { q: "Y a-t-il un engagement ?", a: "Non. L'essai gratuit dure 14 jours sans carte bancaire, puis les offres sont mensuelles et résiliables à tout moment." },
  { q: "Relance Pro crée-t-il mes devis ?", a: "Relance Pro est spécialisé dans le suivi et la relance. Continuez à éditer vos devis avec votre logiciel habituel et importez le PDF en quelques secondes." },
];

export default function HomePage() {
  return (
    <>
      <section className="relative overflow-hidden">
        <div className="absolute inset-x-0 top-0 -z-10 h-[520px] bg-gradient-to-b from-indigo-50 to-white" />
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 pb-20 pt-16 sm:px-6 lg:grid-cols-2 lg:pt-24">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-white px-3 py-1 text-xs font-medium text-primary">
              <Sparkles className="size-3.5" /> Relances automatiques + IA
            </span>
            <h1 className="mt-5 text-4xl font-semibold tracking-tight text-slate-900 sm:text-5xl">Ne perdez plus de ventes à cause d&apos;un devis oublié.</h1>
            <p className="mt-5 text-lg text-slate-600">
              Relance Pro suit vos devis et relance vos prospects automatiquement, avec des messages personnalisés par l&apos;IA. Vous vous concentrez sur votre métier.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild size="lg">
                <Link href="/inscription">Essayer gratuitement <ArrowRight /></Link>
              </Button>
              <Button asChild size="lg" variant="secondary">
                <Link href="#fonctionnalites">Découvrir</Link>
              </Button>
            </div>
            <p className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted-foreground">
              <span className="flex items-center gap-1.5"><Check className="size-4 text-success" /> 14 jours gratuits</span>
              <span className="flex items-center gap-1.5"><Check className="size-4 text-success" /> Sans carte bancaire</span>
              <span className="flex items-center gap-1.5"><Check className="size-4 text-success" /> Sans engagement</span>
            </p>
          </div>
          <AppPreview />
        </div>
      </section>

      <section className="border-y border-border bg-background py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-sm font-medium text-primary">Le problème</p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight">Un devis sans relance est souvent un devis perdu</h2>
            <p className="mt-4 text-slate-600">Entre les chantiers, les appels et l&apos;administratif, relancer passe toujours après. Pourtant, beaucoup de clients attendent simplement un rappel pour se décider.</p>
          </div>
          <div className="mt-12 grid gap-4 md:grid-cols-3">
            {[
              { icon: TimerReset, title: "Pas le temps", text: "Relancer chaque prospect à la main prend du temps, au pire moment." },
              { icon: CalendarClock, title: "Pas de suivi", text: "Les devis s'accumulent dans les emails et les classeurs, sans date de relance." },
              { icon: Users, title: "Peur de déranger", text: "Trouver le bon ton pour relancer sans paraître insistant n'est pas simple." },
            ].map(({ icon: Icon, title, text }) => (
              <div key={title} className="rounded-xl border border-border bg-white p-6">
                <Icon className="size-5 text-danger" />
                <p className="mt-3 font-semibold">{title}</p>
                <p className="mt-1 text-sm text-slate-600">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="fonctionnalites" className="scroll-mt-20 py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-sm font-medium text-primary">Fonctionnalités</p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight">Tout ce qu&apos;il faut pour transformer vos devis</h2>
          </div>
          <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map(({ icon: Icon, title, text }) => (
              <div key={title} className="rounded-xl border border-border p-6 transition-shadow hover:shadow-md">
                <span className="grid size-10 place-items-center rounded-lg bg-primary-soft text-primary"><Icon className="size-5" /></span>
                <p className="mt-4 font-semibold">{title}</p>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-sidebar py-20 text-white">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <h2 className="text-center text-3xl font-semibold tracking-tight">Opérationnel en 5 minutes</h2>
          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {STEPS.map((s, i) => (
              <div key={s.title} className="rounded-xl border border-white/10 bg-white/5 p-6">
                <span className="grid size-8 place-items-center rounded-full bg-primary text-sm font-semibold">{i + 1}</span>
                <p className="mt-4 font-semibold">{s.title}</p>
                <p className="mt-1 text-sm text-slate-400">{s.text}</p>
              </div>
            ))}
          </div>
          <div className="mt-10 grid gap-3 text-sm text-slate-300 sm:grid-cols-2 lg:grid-cols-4">
            {["Aucune relance après acceptation ou refus", "Un seul envoi par étape (anti-doublon)", "Validation du scénario avant activation", "Désinscription respectée automatiquement"].map((t) => (
              <p key={t} className="flex items-center gap-2"><ShieldCheck className="size-4 text-green-400" /> {t}</p>
            ))}
          </div>
        </div>
      </section>

      <section className="py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <h2 className="text-center text-3xl font-semibold tracking-tight">Ils pourraient en parler mieux que nous</h2>
          <p className="mx-auto mt-3 max-w-xl text-center text-sm text-muted-foreground">
            Témoignages de démonstration, <strong>fictifs</strong>, présentés à titre d&apos;illustration en attendant les retours de nos premiers utilisateurs.
          </p>
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {TESTIMONIALS.map((t) => (
              <figure key={t.name} className="rounded-xl border border-border bg-white p-6">
                <span className="mb-3 inline-block rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-muted-foreground">Exemple fictif</span>
                <blockquote className="text-sm leading-relaxed text-slate-700">« {t.quote} »</blockquote>
                <figcaption className="mt-4 text-sm"><span className="font-medium">{t.name}</span> <span className="text-muted-foreground">· {t.place}</span></figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      <section id="tarifs" className="scroll-mt-20 border-t border-border bg-background py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-3xl font-semibold tracking-tight">Des tarifs simples</h2>
            <p className="mt-3 text-slate-600">Commencez gratuitement pendant 14 jours avec toutes les fonctionnalités Pro.</p>
          </div>
          <div className="mt-12">
            <PlanCards renderAction={(plan) => <Button asChild className="w-full" variant={plan === "pro" ? "default" : "secondary"}><Link href="/inscription">Essayer gratuitement</Link></Button>} />
          </div>
          <p className="mt-6 text-center text-sm"><Link href="/tarifs" className="text-primary hover:underline">Comparer les offres en détail</Link></p>
        </div>
      </section>

      <section id="faq" className="scroll-mt-20 py-20">
        <div className="mx-auto max-w-3xl px-4 sm:px-6">
          <h2 className="text-center text-3xl font-semibold tracking-tight">Questions fréquentes</h2>
          <div className="mt-10 divide-y divide-border rounded-xl border border-border">
            {FAQ.map((f) => (
              <details key={f.q} className="group p-5">
                <summary className="flex cursor-pointer list-none items-center justify-between font-medium">
                  {f.q}
                  <span className="text-muted-foreground transition-transform group-open:rotate-45">+</span>
                </summary>
                <p className="mt-3 text-sm leading-relaxed text-slate-600">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className="px-4 pb-20 sm:px-6">
        <div className="mx-auto max-w-5xl rounded-2xl bg-primary px-6 py-14 text-center text-white">
          <h2 className="text-3xl font-semibold tracking-tight">Vos prochains devis signés sont peut-être déjà dans vos tiroirs</h2>
          <p className="mx-auto mt-3 max-w-xl text-indigo-100">Essayez Relance Pro gratuitement pendant 14 jours.</p>
          <Button asChild size="lg" variant="secondary" className="mt-8">
            <Link href="/inscription">Essayer gratuitement <ArrowRight /></Link>
          </Button>
        </div>
      </section>
    </>
  );
}
