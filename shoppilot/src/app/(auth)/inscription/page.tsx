import Link from "next/link";
import { SignUpForm } from "@/components/auth-forms";

export const metadata = { title: "Inscription" };

export default function SignUpPage() {
  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">Créer votre compte</h1>
      <p className="mb-8 mt-1 text-sm text-muted-foreground">Connectez votre boutique Shopify en moins de 2 minutes.</p>
      <SignUpForm />
      <p className="mt-8 text-center text-sm text-muted-foreground">
        Déjà inscrit ?{" "}
        <Link href="/connexion" className="font-medium text-primary hover:underline">
          Se connecter
        </Link>
      </p>
    </>
  );
}
