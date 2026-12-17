import Link from "next/link";
import { Check, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PLANS } from "@/lib/plans";
import { cn } from "@/lib/utils";

export function PricingCards() {
  return (
    <div className="grid gap-6 lg:grid-cols-3">
      {PLANS.map((p) => (
        <div key={p.id} className={cn("relative flex flex-col rounded-2xl border border-border bg-white p-8 shadow-card", p.highlighted && "border-primary/40 shadow-elevated ring-1 ring-primary/20")}>
          {p.highlighted && (
            <Badge className="absolute -top-2.5 left-8">
              <Sparkles className="size-3" /> Le plus choisi
            </Badge>
          )}
          <p className="text-lg font-semibold">{p.name}</p>
          <p className="mt-1 text-sm text-muted-foreground">{p.tagline}</p>
          <p className="mt-6">
            <span className="text-4xl font-semibold tracking-tight">{p.priceMonthly} €</span>
            <span className="text-sm text-muted-foreground"> HT / mois</span>
          </p>
          <ul className="mt-6 flex-1 space-y-3">
            {p.features.map((f) => (
              <li key={f} className="flex gap-2 text-sm">
                <Check className="mt-0.5 size-4 shrink-0 text-primary" />
                {f}
              </li>
            ))}
          </ul>
          <Button asChild className="mt-8 w-full" variant={p.highlighted ? "default" : "secondary"} size="lg">
            <Link href="/inscription">Commencer l&apos;essai gratuit</Link>
          </Button>
        </div>
      ))}
    </div>
  );
}
