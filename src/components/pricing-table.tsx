import { Check, Minus } from "lucide-react";
import { COMPARISON, PLANS, type PaidPlan } from "@/lib/plans";
import { cn } from "@/lib/utils";

export function PlanCards({ renderAction, current }: { renderAction: (plan: PaidPlan) => React.ReactNode; current?: string }) {
  return (
    <div className="grid gap-4 lg:grid-cols-3">
      {PLANS.map((p) => (
        <div key={p.id} className={cn("relative flex flex-col rounded-2xl border bg-white p-6 shadow-sm", p.highlighted ? "border-primary ring-1 ring-primary" : "border-border")}>
          {p.highlighted && <span className="absolute -top-3 left-6 rounded-full bg-primary px-3 py-0.5 text-xs font-medium text-white">Le plus choisi</span>}
          {current === p.id && <span className="absolute -top-3 right-6 rounded-full bg-success px-3 py-0.5 text-xs font-medium text-white">Votre offre</span>}
          <h3 className="text-lg font-semibold">{p.name}</h3>
          <p className="mt-1 text-sm text-muted-foreground">{p.tagline}</p>
          <p className="mt-5 flex items-baseline gap-1">
            <span className="text-4xl font-semibold tracking-tight">{p.price} €</span>
            <span className="text-sm text-muted-foreground">HT / mois</span>
          </p>
          <ul className="mt-6 flex flex-1 flex-col gap-2.5 text-sm">
            {p.features.map((f) => (
              <li key={f} className="flex gap-2">
                <Check className="mt-0.5 size-4 shrink-0 text-success" /> {f}
              </li>
            ))}
          </ul>
          <div className="mt-6">{renderAction(p.id)}</div>
        </div>
      ))}
    </div>
  );
}

export function ComparisonTable() {
  return (
    <div className="overflow-x-auto rounded-2xl border border-border bg-white">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-border">
            <th className="p-4 text-left font-medium text-muted-foreground">Fonctionnalité</th>
            {PLANS.map((p) => (
              <th key={p.id} className="p-4 text-center font-semibold">{p.name}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {COMPARISON.map((row) => (
            <tr key={row.label} className="border-b border-border last:border-0">
              <td className="p-4">{row.label}</td>
              {PLANS.map((p) => {
                const v = row.values[p.id];
                return (
                  <td key={p.id} className="p-4 text-center">
                    {v === true ? <Check className="mx-auto size-4 text-success" /> : v === false ? <Minus className="mx-auto size-4 text-slate-300" /> : v}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="border-t border-border p-4 text-xs text-muted-foreground">* Sous réserve d&apos;une politique d&apos;usage raisonnable. Prix hors taxes. Sans engagement, résiliable à tout moment.</p>
    </div>
  );
}
