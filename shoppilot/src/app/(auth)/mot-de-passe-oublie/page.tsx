import Link from "next/link";
import { ForgotPasswordForm } from "@/components/auth-forms";

export const metadata = { title: "Mot de passe oublié" };

export default function ForgotPage() {
  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">Mot de passe oublié</h1>
      <p className="mb-8 mt-1 text-sm text-muted-foreground">Indiquez votre email : nous vous enverrons un lien pour choisir un nouveau mot de passe.</p>
      <ForgotPasswordForm />
      <p className="mt-8 text-center text-sm text-muted-foreground">
        <Link href="/connexion" className="font-medium text-primary hover:underline">
          Retour à la connexion
        </Link>
      </p>
    </>
  );
}
