import Link from "next/link";
import { Sidebar } from "@/components/app/sidebar";
import { getSessionContext } from "@/lib/session";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { user, org, organizations, entitlements } = await getSessionContext();
  const planLabel = entitlements.plan === "trial" && entitlements.trialDaysLeft !== null ? `Essai · ${entitlements.trialDaysLeft} j restants` : entitlements.label;

  return (
    <div className="min-h-screen">
      <Sidebar user={user} org={{ id: org.id, name: org.name }} organizations={organizations} planLabel={planLabel} />
      <div className="lg:pl-64">
        {!entitlements.active && (
          <div className="border-b border-red-200 bg-danger-soft px-6 py-2.5 text-sm text-red-800">
            Votre période d&apos;essai est terminée ou votre abonnement est inactif : vos données restent consultables, mais les envois et la création de devis sont suspendus.{" "}
            <Link href="/app/abonnement" className="font-medium underline">Choisir une offre</Link>
          </div>
        )}
        <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</main>
      </div>
    </div>
  );
}
