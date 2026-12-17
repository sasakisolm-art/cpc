import Link from "next/link";
import { SignInForm } from "@/components/auth-forms";
import { Alert } from "@/components/ui/misc";

export const metadata = { title: "Connexion" };

export default async function SignInPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  return (
    <>
      <h1 className="text-xl font-semibold">Connexion</h1>
      <p className="mb-6 mt-1 text-sm text-muted-foreground">Heureux de vous revoir.</p>
      {sp.erreur && <Alert variant="danger" className="mb-4">Le lien utilisé est invalide ou a expiré. Réessayez.</Alert>}
      <SignInForm redirect={sp.redirect} />
      <p className="mt-6 text-center text-sm text-muted-foreground">
        Pas encore de compte ? <Link href="/inscription" className="font-medium text-primary hover:underline">Essayer gratuitement</Link>
      </p>
    </>
  );
}
