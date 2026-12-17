import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";
import { Card } from "@/components/ui/card";
import { cn, formatPercent } from "@/lib/utils";

export function KpiCard({
  label,
  value,
  change,
  hint,
  icon: Icon,
  invert = false,
}: {
  label: string;
  value: string;
  change?: number | null;
  hint?: string;
  icon: React.ComponentType<{ className?: string }>;
  invert?: boolean;
}) {
  const hasChange = change !== undefined;
  const positive = (change ?? 0) > 0 !== invert;
  return (
    <Card className="group relative overflow-hidden p-5 transition-shadow hover:shadow-elevated">
      <div className="flex items-start justify-between">
        <p className="text-[13px] font-medium text-muted-foreground">{label}</p>
        <span className="flex size-8 items-center justify-center rounded-lg bg-primary-soft text-primary">
          <Icon className="size-4" />
        </span>
      </div>
      <p className="mt-2 text-[26px] font-semibold leading-none tracking-tight tabular-nums">{value}</p>
      <div className="mt-3 flex items-center gap-2 text-xs">
        {hasChange &&
          (change === null ? (
            <span className="inline-flex items-center gap-0.5 rounded-full bg-muted px-1.5 py-0.5 font-medium text-slate-600">Nouveau</span>
          ) : change === 0 ? (
            <span className="inline-flex items-center gap-0.5 rounded-full bg-muted px-1.5 py-0.5 font-medium text-slate-600">
              <Minus className="size-3" /> 0 %
            </span>
          ) : (
            <span className={cn("inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 font-medium tabular-nums", positive ? "bg-success-soft text-green-700" : "bg-danger-soft text-red-700")}>
              {change > 0 ? <ArrowUpRight className="size-3" /> : <ArrowDownRight className="size-3" />}
              {formatPercent(change)}
            </span>
          ))}
        {hint && <span className="text-muted-foreground">{hint}</span>}
      </div>
    </Card>
  );
}
