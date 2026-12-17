import Link from "next/link";
import { BarChart3, ShieldCheck, Sparkles } from "lucide-react";
import { Logo } from "@/components/logo";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="flex flex-col px-6 py-8 sm:px-12">
        <Link href="/" aria-label="Accueil ShopPilot AI">
          <Logo />
        </Link>
        <div className="flex flex-1 items-center justify-center py-12">
          <div className="w-full max-w-md animate-fade-in">{children}</div>
        </div>
        <p className="text-xs text-muted-foreground">© {new Date().getFullYear()} ShopPilot AI · Données hébergées dans l&apos;Union européenne</p>
      </div>
      <div className="relative hidden overflow-hidden bg-sidebar lg:flex lg:flex-col lg:justify-center lg:px-16">
        <div className="pointer-events-none absolute -right-24 -top-24 size-96 rounded-full bg-primary/30 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 -left-16 size-96 rounded-full bg-indigo-500/20 blur-3xl" />
        <div className="relative max-w-md">
          <p className="text-3xl font-semibold leading-tight tracking-tight text-white">Pilotez votre boutique Shopify avec l&apos;intelligence artificielle.</p>
          <ul className="mt-10 space-y-5">
            {[
              { icon: BarChart3, title: "Vos vrais chiffres", text: "Chiffre d'affaires, commandes et stocks synchronisés depuis Shopify." },
              { icon: Sparkles, title: "Fiches produits IA", text: "Titres, descriptions et SEO optimisés, publiés uniquement après validation." },
              { icon: ShieldCheck, title: "Sécurisé par conception", text: "OAuth officiel, jetons chiffrés, aucune donnée client personnelle stockée." },
            ].map((f) => (
              <li key={f.title} className="flex gap-4">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white/[0.06] ring-1 ring-white/10">
                  <f.icon className="size-5 text-[#a5a0ff]" />
                </span>
                <div>
                  <p className="font-medium text-white">{f.title}</p>
                  <p className="mt-0.5 text-sm text-slate-400">{f.text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
