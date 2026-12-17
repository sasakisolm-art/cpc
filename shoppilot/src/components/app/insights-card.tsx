import { Sparkles, TrendingDown, TrendingUp, Info } from "lucide-react";
import type { Insight } from "@/lib/analytics";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export function InsightsCard({ insights }: { insights: Insight[] }) {
  return (
    <Card className="relative overflow-hidden">
      <div className="pointer-events-none absolute -right-16 -top-16 size-48 rounded-full bg-primary/10 blur-3xl" />
      <CardHeader>
        <div className="flex items-center gap-2">
          <span className="flex size-7 items-center justify-center rounded-lg bg-gradient-to-br from-[#7B74FF] to-[#4F46E5]">
            <Sparkles className="size-3.5 text-white" />
          </span>
          <CardTitle>Insights</CardTitle>
        </div>
        <p className="text-xs text-muted-foreground">Calculés uniquement à partir de vos données Shopify synchronisées.</p>
      </CardHeader>
      <CardContent>
        {insights.length === 0 ? (
          <p className="text-sm text-muted-foreground">Pas encore assez de données pour dégager une tendance.</p>
        ) : (
          <ul className="space-y-3">
            {insights.map((i, idx) => {
              const Icon = i.tone === "positive" ? TrendingUp : i.tone === "negative" ? TrendingDown : Info;
              return (
                <li key={idx} className="flex gap-3 text-sm leading-relaxed">
                  <Icon className={cn("mt-0.5 size-4 shrink-0", i.tone === "positive" ? "text-success" : i.tone === "negative" ? "text-danger" : "text-primary")} />
                  <span className="text-slate-700">{i.text}</span>
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
