import Link from "next/link";
import { ForgotPasswordForm } from "@/components/auth-forms";

export const metadata = { title: "Mot de passe oublié" };

export default function ForgotPage() {
  return (
    <>
      <h1 className="text-xl font-semibold">Mot de passe oublié</h1>
      <p className="mb-6 mt-1 text-sm text-muted-foreground">Indiquez votre email : nous vous envoyons un lien pour choisir un nouveau mot de passe.</p>
      <ForgotPasswordForm />
      <p className="mt-6 text-center text-sm"><Link href="/connexion" className="text-primary hover:underline">Retour à la connexion</Link></p>
    </>
  );
}
