import { redirect } from "next/navigation";
import { ResetPasswordForm } from "@/components/auth-forms";
import { requireUser } from "@/lib/session";

// Pages liées à la session de l'utilisateur : jamais pré-rendues.
export const dynamic = "force-dynamic";

export const metadata = { title: "Nouveau mot de passe" };

export default async function ResetPage() {
  const { user } = await requireUser();
  if (!user) redirect("/connexion");
  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">Nouveau mot de passe</h1>
      <p className="mb-8 mt-1 text-sm text-muted-foreground">Choisissez un mot de passe d&apos;au moins 8 caractères.</p>
      <ResetPasswordForm />
    </>
  );
}
