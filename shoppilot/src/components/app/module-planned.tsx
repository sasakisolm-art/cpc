import Link from "next/link";
import { CheckCircle2, Clock } from "lucide-react";
import { PageHeader } from "@/components/app/page-header";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";

/**
 * Module dont l'architecture est prévue mais pas encore livrée.
 * Conformément aux règles du produit, rien n'est simulé : la page décrit ce qui
 * arrive et pourquoi, sans bouton factice.
 */
export function ModulePlanned({
  title,
  description,
  icon: Icon,
  phase,
  capabilities,
  constraints,
  available,
}: {
  title: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  phase: string;
  capabilities: string[];
  constraints?: string[];
  available?: { label: string; href: string }[];
}) {
  return (
    <>
      <PageHeader title={title} description={description} />
      <Card className="overflow-hidden">
        <div className="relative border-b border-border bg-gradient-to-br from-primary-soft via-white to-white p-8">
          <div className="flex items-start gap-4">
            <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-white shadow-card ring-1 ring-border">
              <Icon className="size-6 text-primary" />
            </div>
            <div>
              <Badge variant="default">
                <Clock className="size-3" /> En développement · {phase}
              </Badge>
              <h2 className="mt-2 text-lg font-semibold tracking-tight">Ce module n'est pas encore disponible</h2>
              <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
                Son architecture est prévue dans ShopPilot. Nous préférons ne rien afficher plutôt que des données simulées : il sera activé dès qu'il fonctionnera avec les données réelles de votre boutique.
              </p>
            </div>
          </div>
        </div>
        <div className="grid gap-8 p-8 md:grid-cols-2">
          <div>
            <h3 className="mb-3 text-sm font-semibold">Ce qu'il permettra</h3>
            <ul className="space-y-2">
              {capabilities.map((c) => (
                <li key={c} className="flex gap-2 text-sm text-slate-600">
                  <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-primary" />
                  {c}
                </li>
              ))}
            </ul>
          </div>
          {constraints && (
            <div>
              <h3 className="mb-3 text-sm font-semibold">Ce qu'il faut savoir</h3>
              <ul className="space-y-2">
                {constraints.map((c) => (
                  <li key={c} className="flex gap-2 text-sm text-slate-600">
                    <span className="mt-2 size-1 shrink-0 rounded-full bg-slate-400" />
                    {c}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
        {available && available.length > 0 && (
          <div className="border-t border-border bg-slate-50/60 px-8 py-4 text-sm text-muted-foreground">
            En attendant :{" "}
            {available.map((a, i) => (
              <span key={a.href}>
                {i > 0 && " · "}
                <Link href={a.href} className="font-medium text-primary hover:underline">
                  {a.label}
                </Link>
              </span>
            ))}
          </div>
        )}
      </Card>
    </>
  );
}
