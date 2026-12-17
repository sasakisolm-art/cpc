"use client";
import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowDown, Eye, Loader2, Plus, ShieldCheck, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input, NativeSelect } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Alert } from "@/components/ui/misc";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { saveScenario, setAutomationEnabled } from "@/actions/automation";
import { validateScenario } from "@/lib/automation";
import { buildVariables, renderTemplate } from "@/lib/templates";
import type { MessageTemplate } from "@/lib/types";

interface StepDraft {
  delay_days: number;
  template_id: string | null;
  enabled: boolean;
}

const PREVIEW_CONTEXT = {
  client: { first_name: "Marie", last_name: "Durand", company: null },
  quote: { reference: "D-2026-042", title: "Rénovation de la salle de bain", amount: 4850, sent_at: "2026-12-01", valid_until: "2027-01-31" },
};

export function ScenarioEditor({
  initialSteps,
  templates,
  enabled,
  validatedAt,
  canEdit,
  planAllows,
  organization,
}: {
  initialSteps: StepDraft[];
  templates: MessageTemplate[];
  enabled: boolean;
  validatedAt: string | null;
  canEdit: boolean;
  planAllows: boolean;
  organization: { name: string; sender_name: string | null; signature: string | null };
}) {
  const router = useRouter();
  const [steps, setSteps] = useState<StepDraft[]>(initialSteps.length ? initialSteps : [{ delay_days: 3, template_id: templates[0]?.id ?? null, enabled: true }]);
  const [dirty, setDirty] = useState(false);
  const [preview, setPreview] = useState<number | null>(null);
  const [confirm, setConfirm] = useState<"save" | "enable" | null>(null);
  const [pending, start] = useTransition();

  const problem = useMemo(() => validateScenario(steps), [steps]);
  const tplById = useMemo(() => new Map(templates.map((t) => [t.id, t])), [templates]);
  const vars = useMemo(() => buildVariables({ ...PREVIEW_CONTEXT, organization }), [organization]);

  function update(i: number, patch: Partial<StepDraft>) {
    setSteps((s) => s.map((x, j) => (j === i ? { ...x, ...patch } : x)));
    setDirty(true);
  }

  function run(kind: "save" | "enable" | "disable") {
    start(async () => {
      const res = kind === "save" ? await saveScenario(steps) : await setAutomationEnabled(kind === "enable");
      if (res.ok) {
        toast.success(res.message);
        if (kind === "save") setDirty(false);
        setConfirm(null);
        router.refresh();
      } else toast.error(res.error);
    });
  }

  const previewTpl = preview !== null ? tplById.get(steps[preview]?.template_id ?? "") : undefined;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 rounded-xl border border-border bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="font-medium">Relances automatiques {enabled ? <span className="text-success">activées</span> : <span className="text-muted-foreground">désactivées</span>}</p>
          <p className="text-sm text-muted-foreground">
            {enabled && validatedAt ? `Scénario validé le ${new Date(validatedAt).toLocaleDateString("fr-FR")}. Vérification chaque matin, envoi par email.` : "Activez l'automatisation après avoir vérifié votre scénario."}
          </p>
        </div>
        <Switch
          checked={enabled}
          disabled={!canEdit || pending || (!planAllows && !enabled)}
          onCheckedChange={(v) => (v ? setConfirm("enable") : run("disable"))}
          aria-label="Activer les relances automatiques"
        />
      </div>

      {!planAllows && <Alert variant="info" title="Fonctionnalité Pro">Les relances automatiques sont incluses dans les offres Pro et Business. Vous pouvez préparer votre scénario dès maintenant.</Alert>}
      {!canEdit && <Alert variant="warning">Seuls les administrateurs peuvent modifier le scénario.</Alert>}

      <div className="rounded-xl border border-border bg-white">
        <div className="border-b border-border p-5">
          <h2 className="font-semibold">Scénario de relance</h2>
          <p className="text-sm text-muted-foreground">Délais comptés à partir de la date d&apos;envoi du devis. Une relance au maximum par devis et par passage, avec 2 jours minimum entre deux relances.</p>
        </div>
        <ol className="flex flex-col p-5">
          {steps.map((s, i) => (
            <li key={i} className="flex flex-col">
              <div className="grid items-center gap-3 rounded-lg border border-border p-3 sm:grid-cols-[auto_140px_1fr_auto]">
                <span className="grid size-8 place-items-center rounded-full bg-primary-soft text-sm font-semibold text-primary">{i + 1}</span>
                <label className="flex items-center gap-2 text-sm">
                  J+
                  <Input type="number" min={1} max={180} value={s.delay_days} disabled={!canEdit} onChange={(e) => update(i, { delay_days: Number(e.target.value) })} className="w-20" aria-label={`Délai étape ${i + 1}`} />
                </label>
                <NativeSelect value={s.template_id ?? ""} disabled={!canEdit} onChange={(e) => update(i, { template_id: e.target.value || null })} aria-label={`Modèle étape ${i + 1}`}>
                  <option value="">Choisir un modèle…</option>
                  {templates.map((t) => (
                    <option key={t.id} value={t.id}>{t.name}</option>
                  ))}
                </NativeSelect>
                <div className="flex items-center gap-1">
                  <Switch checked={s.enabled} disabled={!canEdit} onCheckedChange={(v) => update(i, { enabled: v })} aria-label={`Activer l'étape ${i + 1}`} />
                  <Button variant="ghost" size="icon" onClick={() => setPreview(i)} disabled={!s.template_id} title="Prévisualiser">
                    <Eye />
                  </Button>
                  <Button variant="ghost" size="icon" disabled={!canEdit || steps.length === 1} onClick={() => { setSteps((x) => x.filter((_, j) => j !== i)); setDirty(true); }} title="Supprimer l'étape">
                    <Trash2 />
                  </Button>
                </div>
              </div>
              {i < steps.length - 1 && <ArrowDown className="mx-auto my-1 size-4 text-slate-300" />}
            </li>
          ))}
        </ol>
        <div className="flex flex-col gap-3 border-t border-border p-5 sm:flex-row sm:items-center sm:justify-between">
          <Button
            variant="secondary"
            disabled={!canEdit || steps.length >= 10}
            onClick={() => {
              const last = steps.at(-1)?.delay_days ?? 0;
              setSteps((x) => [...x, { delay_days: last + 7, template_id: templates.find((t) => t.kind === "last_followup")?.id ?? templates[0]?.id ?? null, enabled: true }]);
              setDirty(true);
            }}
          >
            <Plus /> Ajouter une étape
          </Button>
          <div className="flex items-center gap-3">
            {problem && <span className="text-sm text-danger">{problem}</span>}
            <Button disabled={!canEdit || !dirty || Boolean(problem) || pending} onClick={() => setConfirm("save")}>
              <ShieldCheck /> Valider le scénario
            </Button>
          </div>
        </div>
      </div>

      <Dialog open={preview !== null} onOpenChange={(o) => !o && setPreview(null)}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>Aperçu — étape {preview !== null ? preview + 1 : ""} (J+{preview !== null ? steps[preview]?.delay_days : ""})</DialogTitle>
            <DialogDescription>Exemple avec un client et un devis fictifs.</DialogDescription>
          </DialogHeader>
          {previewTpl && (
            <div className="rounded-lg border border-border bg-slate-50 p-4">
              <p className="text-xs text-muted-foreground">Objet</p>
              <p className="mb-3 font-medium">{renderTemplate(previewTpl.subject, vars)}</p>
              <div className="whitespace-pre-wrap text-sm leading-relaxed">{renderTemplate(previewTpl.body, vars)}</div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={confirm !== null} onOpenChange={(o) => !o && setConfirm(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{confirm === "enable" ? "Activer les relances automatiques ?" : "Valider ce scénario ?"}</DialogTitle>
            <DialogDescription asChild>
              <div className="flex flex-col gap-2">
                <p>Des emails seront envoyés en votre nom aux clients dont le devis est sans réponse :</p>
                <ul className="list-disc pl-5">
                  {steps.filter((s) => s.enabled).map((s, i) => (
                    <li key={i}>J+{s.delay_days} : {tplById.get(s.template_id ?? "")?.name ?? "—"}</li>
                  ))}
                </ul>
                <p>Aucune relance n&apos;est envoyée pour un devis accepté, refusé, annulé, expiré, ou à un client ayant demandé à ne plus être contacté.</p>
              </div>
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="secondary" onClick={() => setConfirm(null)}>Annuler</Button>
            <Button disabled={pending} onClick={() => run(confirm === "enable" ? "enable" : "save")}>
              {pending && <Loader2 className="animate-spin" />} Je valide
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
