import { redirect } from "next/navigation";
import { requireUser } from "@/lib/session";
import { Logo } from "@/components/logo";
import { OnboardingForm } from "./form";

export const metadata = { title: "Configurer votre entreprise" };

export default async function OnboardingPage() {
  const { supabase, user } = await requireUser();
  const { count } = await supabase.from("memberships").select("user_id", { count: "exact", head: true }).eq("user_id", user.id);
  if ((count ?? 0) > 0) redirect("/app");

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-8 px-4 py-12">
      <Logo href="/app" />
      <div className="w-full max-w-xl rounded-2xl border border-border bg-white p-8 shadow-sm">
        <p className="text-xs font-medium uppercase tracking-wide text-primary">Étape 2 sur 6</p>
        <h1 className="mt-1 text-xl font-semibold">Configurez votre entreprise</h1>
        <p className="mb-6 mt-1 text-sm text-muted-foreground">Ces informations apparaîtront dans vos relances. Vous pourrez les modifier à tout moment.</p>
        <OnboardingForm defaultEmail={user.email ?? ""} />
      </div>
    </div>
  );
}
