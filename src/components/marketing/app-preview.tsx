import { BarChart3, FileText, LayoutDashboard, Send, Users, Zap } from "lucide-react";

/** Illustration statique de l'interface (exemple, données fictives). */
export function AppPreview() {
  const rows = [
    { client: "M. Laurent", ref: "D-2026-118", amount: "3 480 €", days: 12, tone: "bg-danger-soft text-red-700" },
    { client: "SCI Les Tilleuls", ref: "D-2026-121", amount: "12 900 €", days: 8, tone: "bg-warning-soft text-orange-700" },
    { client: "Mme Petit", ref: "D-2026-124", amount: "860 €", days: 4, tone: "bg-muted text-slate-600" },
  ];
  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl shadow-indigo-900/10" aria-hidden>
      <div className="flex">
        <div className="hidden w-44 flex-col gap-1 bg-sidebar p-3 sm:flex">
          {[LayoutDashboard, Users, FileText, Zap, BarChart3].map((Icon, i) => (
            <div key={i} className={`flex items-center gap-2 rounded-md px-2 py-1.5 ${i === 0 ? "bg-white/10" : ""}`}>
              <Icon className="size-3.5 text-slate-400" />
              <div className="h-2 w-20 rounded bg-slate-600" />
            </div>
          ))}
        </div>
        <div className="flex-1 bg-background p-4">
          <div className="grid grid-cols-3 gap-2">
            {[
              ["Devis en attente", "17 240 €", "text-orange-600"],
              ["Acceptés ce mois", "6", "text-green-600"],
              ["Relances envoyées", "23", "text-indigo-600"],
            ].map(([l, v, c]) => (
              <div key={l} className="rounded-lg border border-border bg-white p-2.5">
                <p className="text-[10px] text-muted-foreground">{l}</p>
                <p className={`text-sm font-semibold ${c}`}>{v}</p>
              </div>
            ))}
          </div>
          <div className="mt-3 rounded-lg border border-border bg-white">
            <p className="border-b border-border px-3 py-2 text-xs font-medium">Relances prioritaires</p>
            {rows.map((r) => (
              <div key={r.ref} className="flex items-center justify-between gap-2 whitespace-nowrap border-b border-border px-3 py-2 text-[11px] last:border-0">
                <span className="min-w-0 flex-1 truncate font-medium">{r.client}</span>
                <span className="hidden text-muted-foreground xl:inline">{r.ref}</span>
                <span className="tabular-nums">{r.amount}</span>
                <span className={`rounded-full px-1.5 py-0.5 ${r.tone}`}>{r.days} j</span>
                <span className="flex items-center gap-1 rounded bg-primary px-1.5 py-0.5 text-white"><Send className="size-2.5" /> Relancer</span>
              </div>
            ))}
          </div>
        </div>
      </div>
      <p className="border-t border-border bg-slate-50 px-3 py-1.5 text-center text-[10px] text-muted-foreground">Aperçu de l&apos;interface — données d&apos;exemple</p>
    </div>
  );
}
