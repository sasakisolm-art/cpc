import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/logo";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-6 px-4 text-center">
      <Logo />
      <div>
        <p className="text-sm font-medium text-primary">Erreur 404</p>
        <h1 className="mt-1 text-2xl font-semibold">Page introuvable</h1>
        <p className="mt-2 text-sm text-muted-foreground">Cette page n&apos;existe pas ou vous n&apos;y avez pas accès.</p>
      </div>
      <Button asChild><Link href="/app">Retour à l&apos;application</Link></Button>
    </div>
  );
}
