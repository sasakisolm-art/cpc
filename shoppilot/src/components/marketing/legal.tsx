export function LegalPage({ title, updated, children }: { title: string; updated: string; children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
      <h1 className="text-4xl font-semibold tracking-tight">{title}</h1>
      <p className="mt-2 text-sm text-muted-foreground">Dernière mise à jour : {updated}</p>
      <div className="mt-6 rounded-lg border border-amber-200 bg-warning-soft/60 px-4 py-3 text-sm text-amber-900">
        Document modèle : les mentions entre crochets doivent être complétées par l&apos;éditeur, et l&apos;ensemble validé par un professionnel du droit avant la mise en production.
      </div>
      <div className="mt-10 flex flex-col gap-5 text-[15px] leading-relaxed text-slate-700 [&_h2]:mt-4 [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:text-slate-900 [&_ul]:list-disc [&_ul]:space-y-1 [&_ul]:pl-6">{children}</div>
    </div>
  );
}
