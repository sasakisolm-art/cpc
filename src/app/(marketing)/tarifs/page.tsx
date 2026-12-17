import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ComparisonTable, PlanCards } from "@/components/pricing-table";

export const metadata = { title: "Tarifs" };

export default function PricingPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
      <div className="mx-auto max-w-2xl text-center">
        <h1 className="text-4xl font-semibold tracking-tight">Tarifs</h1>
        <p className="mt-3 text-slate-600">14 jours d&apos;essai gratuit avec toutes les fonctionnalités Pro. Sans carte bancaire, sans engagement.</p>
      </div>
      <div className="mt-12">
        <PlanCards renderAction={(plan) => <Button asChild className="w-full" variant={plan === "pro" ? "default" : "secondary"}><Link href="/inscription">Commencer l&apos;essai</Link></Button>} />
      </div>
      <h2 className="mb-6 mt-16 text-2xl font-semibold tracking-tight">Comparaison détaillée</h2>
      <ComparisonTable />
    </div>
  );
}
