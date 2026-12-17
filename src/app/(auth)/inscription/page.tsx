import Link from "next/link";
import { SignUpForm } from "@/components/auth-forms";

export const metadata = { title: "Inscription" };

export default function SignUpPage() {
  return (
    <>
      <h1 className="text-xl font-semibold">Créer votre compte</h1>
      <p className="mb-6 mt-1 text-sm text-muted-foreground">Ne perdez plus aucun devis faute de relance.</p>
      <SignUpForm />
      <p className="mt-6 text-center text-sm text-muted-foreground">
        Déjà inscrit ? <Link href="/connexion" className="font-medium text-primary hover:underline">Se connecter</Link>
      </p>
    </>
  );
}
