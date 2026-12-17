import Link from "next/link";
import { SignInForm } from "@/components/auth-forms";
import { Alert } from "@/components/ui/misc";

export const metadata = { title: "Connexion" };

export default async function SignInPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">Connexion</h1>
      <p className="mb-8 mt-1 text-sm text-muted-foreground">Heureux de vous revoir sur ShopPilot AI.</p>
      {sp.erreur && (
        <Alert variant="danger" className="mb-4">
          Le lien utilisé est invalide ou a expiré. Réessayez.
        </Alert>
      )}
      {sp.redirect?.startsWith("/api/shopify/install") && (
        <Alert variant="info" className="mb-4">
          Connectez-vous ou créez un compte pour terminer l&apos;installation de ShopPilot sur votre boutique.
        </Alert>
      )}
      <SignInForm redirect={sp.redirect} />
      <p className="mt-8 text-center text-sm text-muted-foreground">
        Pas encore de compte ?{" "}
        <Link href="/inscription" className="font-medium text-primary hover:underline">
          Essayer gratuitement
        </Link>
      </p>
    </>
  );
}
