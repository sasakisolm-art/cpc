import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ResetPasswordForm } from "@/components/auth-forms";

export const metadata = { title: "Nouveau mot de passe" };

export default async function ResetPage() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) redirect("/mot-de-passe-oublie");
  return (
    <>
      <h1 className="text-xl font-semibold">Nouveau mot de passe</h1>
      <p className="mb-6 mt-1 text-sm text-muted-foreground">Compte : {data.user.email}</p>
      <ResetPasswordForm />
    </>
  );
}
