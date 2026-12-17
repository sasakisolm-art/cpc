import { PricingCards } from "@/components/marketing/pricing-cards";

export const metadata = { title: "Tarifs" };

export default function PricingPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
      <div className="mx-auto max-w-2xl text-center">
        <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">Tarifs simples et transparents</h1>
        <p className="mt-4 text-muted-foreground">14 jours d&apos;essai gratuit, sans carte bancaire. Changez d&apos;offre ou résiliez à tout moment.</p>
      </div>
      <div className="mt-14">
        <PricingCards />
      </div>
      <div className="mx-auto mt-16 max-w-3xl rounded-2xl border border-border bg-white p-8 text-sm text-muted-foreground">
        <p className="font-medium text-foreground">Quotas IA</p>
        <p className="mt-2">
          Chaque offre inclut un nombre de générations IA par mois (30 en Starter, 200 en Pro, 1 000 en Business). Le compteur se réinitialise le 1er de chaque mois. Les quotas garantissent un prix fixe, sans surprise.
        </p>
      </div>
    </div>
  );
}
