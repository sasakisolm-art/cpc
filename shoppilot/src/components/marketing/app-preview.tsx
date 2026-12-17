import { BarChart3, Boxes, LayoutDashboard, Sparkles, Tag } from "lucide-react";
import { LogoMark } from "@/components/logo";

/** Illustration statique de l'interface pour le site vitrine (chiffres fictifs, signalés comme tels). */
export function AppPreview() {
  const bars = [32, 44, 38, 52, 48, 61, 58, 70, 66, 78, 74, 88];
  return (
    <div className="relative">
      <div className="pointer-events-none absolute -inset-x-10 -top-10 bottom-0 rounded-[40px] bg-gradient-to-b from-primary/15 to-transparent blur-2xl" />
      <div className="relative overflow-hidden rounded-2xl border border-border bg-white shadow-[0_30px_80px_-30px_rgba(17,24,39,0.35)]">
        <div className="flex h-9 items-center gap-1.5 border-b border-border bg-slate-50 px-4">
          <span className="size-2.5 rounded-full bg-slate-200" />
          <span className="size-2.5 rounded-full bg-slate-200" />
          <span className="size-2.5 rounded-full bg-slate-200" />
          <span className="ml-4 text-[11px] text-muted-foreground">Aperçu illustratif — données fictives</span>
        </div>
        <div className="flex">
          <div className="hidden w-44 shrink-0 bg-sidebar p-3 sm:block">
            <div className="mb-4 flex items-center gap-2 px-1">
              <LogoMark className="size-5" />
              <span className="text-xs font-semibold text-white">ShopPilot</span>
            </div>
            {[
              [LayoutDashboard, "Vue d'ensemble", true],
              [BarChart3, "Analytics", false],
              [Tag, "Produits", false],
              [Boxes, "Stocks", false],
            ].map(([Icon, label, active], i) => {
              const I = Icon as typeof LayoutDashboard;
              return (
                <div key={i} className={`mb-0.5 flex items-center gap-2 rounded-md px-2 py-1.5 text-[11px] ${active ? "bg-white/10 text-white" : "text-slate-400"}`}>
                  <I className="size-3.5" />
                  {label as string}
                </div>
              );
            })}
          </div>
          <div className="min-w-0 flex-1 bg-background p-4 sm:p-5">
            <p className="text-sm font-semibold">Vue d&apos;ensemble</p>
            <div className="mt-3 grid grid-cols-3 gap-2 sm:gap-3">
              {[
                ["Chiffre d'affaires", "24 380 €", "+12,4 %"],
                ["Commandes", "412", "+8,1 %"],
                ["Panier moyen", "59,17 €", "+3,9 %"],
              ].map(([l, v, c]) => (
                <div key={l} className="rounded-lg border border-border bg-white p-2.5 sm:p-3">
                  <p className="truncate text-[10px] text-muted-foreground">{l}</p>
                  <p className="mt-1 text-sm font-semibold tabular-nums sm:text-base">{v}</p>
                  <span className="mt-1 inline-block rounded-full bg-success-soft px-1.5 text-[9px] font-medium text-green-700">{c}</span>
                </div>
              ))}
            </div>
            <div className="mt-3 grid gap-3 sm:grid-cols-3">
              <div className="rounded-lg border border-border bg-white p-3 sm:col-span-2">
                <p className="text-[11px] font-medium">Évolution du chiffre d&apos;affaires</p>
                <div className="mt-3 flex h-24 items-end gap-1.5">
                  {bars.map((h, i) => (
                    <div key={i} className="flex-1 rounded-t bg-gradient-to-t from-primary/70 to-primary" style={{ height: `${h}%` }} />
                  ))}
                </div>
              </div>
              <div className="hidden rounded-lg border border-border bg-white p-3 sm:block">
                <p className="flex items-center gap-1 text-[11px] font-medium">
                  <Sparkles className="size-3 text-primary" /> Insights
                </p>
                <p className="mt-2 text-[10px] leading-relaxed text-slate-600">Le chiffre d&apos;affaires progresse de 12,4 % sur 30 jours.</p>
                <p className="mt-1.5 text-[10px] leading-relaxed text-slate-600">3 produits risquent une rupture sous 7 jours.</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
