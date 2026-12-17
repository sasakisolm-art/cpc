import Link from "next/link";
import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-white/80 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Logo />
        <nav className="hidden items-center gap-7 text-sm text-slate-600 md:flex">
          <Link href="/#fonctionnalites" className="hover:text-slate-900">Fonctionnalités</Link>
          <Link href="/tarifs" className="hover:text-slate-900">Tarifs</Link>
          <Link href="/#faq" className="hover:text-slate-900">FAQ</Link>
          <Link href="/contact" className="hover:text-slate-900">Contact</Link>
        </nav>
        <div className="flex items-center gap-2">
          <Button asChild variant="ghost" className="hidden sm:inline-flex">
            <Link href="/connexion">Connexion</Link>
          </Button>
          <Button asChild>
            <Link href="/inscription">Essayer gratuitement</Link>
          </Button>
        </div>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="border-t border-border bg-white">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 sm:px-6 md:grid-cols-4">
        <div className="md:col-span-2">
          <Logo />
          <p className="mt-3 max-w-sm text-sm text-muted-foreground">Le logiciel de suivi et de relance des devis pensé pour les artisans, indépendants, TPE et PME.</p>
        </div>
        <div className="flex flex-col gap-2 text-sm">
          <p className="font-medium">Produit</p>
          <Link href="/#fonctionnalites" className="text-muted-foreground hover:text-foreground">Fonctionnalités</Link>
          <Link href="/tarifs" className="text-muted-foreground hover:text-foreground">Tarifs</Link>
          <Link href="/inscription" className="text-muted-foreground hover:text-foreground">Essai gratuit</Link>
        </div>
        <div className="flex flex-col gap-2 text-sm">
          <p className="font-medium">Informations</p>
          <Link href="/contact" className="text-muted-foreground hover:text-foreground">Contact</Link>
          <Link href="/conditions-generales" className="text-muted-foreground hover:text-foreground">Conditions générales</Link>
          <Link href="/confidentialite" className="text-muted-foreground hover:text-foreground">Confidentialité</Link>
        </div>
      </div>
      <p className="border-t border-border py-5 text-center text-xs text-muted-foreground">© {new Date().getFullYear()} Relance Pro. Tous droits réservés.</p>
    </footer>
  );
}
