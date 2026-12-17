"use client";
import { useActionState, useCallback, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input, NativeSelect, Textarea } from "@/components/ui/input";
import { saveTemplate } from "@/actions/templates";
import { TEMPLATE_KIND } from "@/lib/labels";
import { TEMPLATE_VARIABLES, findUnknownVariables } from "@/lib/templates";
import type { ActionResult, MessageTemplate } from "@/lib/types";
import { Field, SubmitButton, useActionToast } from "./form";

export function TemplateDialog({ template, trigger }: { template?: MessageTemplate; trigger?: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const [body, setBody] = useState(template?.body ?? "");
  const ref = useRef<HTMLTextAreaElement>(null);
  const router = useRouter();
  const [state, action] = useActionState(saveTemplate, { ok: false } as ActionResult);
  const onSuccess = useCallback(() => {
    setOpen(false);
    router.refresh();
  }, [router]);
  useActionToast(state, onSuccess);
  const fe = state.fieldErrors ?? {};
  const unknown = findUnknownVariables(body);

  function insert(key: string) {
    const el = ref.current;
    const token = `{{${key}}}`;
    if (!el) return setBody((b) => b + token);
    const start = el.selectionStart ?? body.length;
    const next = body.slice(0, start) + token + body.slice(el.selectionEnd ?? start);
    setBody(next);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start + token.length, start + token.length);
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger ?? (
          <Button>
            <Plus /> Nouveau modèle
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{template ? "Modifier le modèle" : "Nouveau modèle"}</DialogTitle>
          <DialogDescription>Les variables entre accolades sont remplacées automatiquement à l&apos;envoi.</DialogDescription>
        </DialogHeader>
        <form action={action} className="grid gap-4">
          {template && <input type="hidden" name="id" value={template.id} />}
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Nom" htmlFor="name" error={fe.name}>
              <Input id="name" name="name" defaultValue={template?.name} required />
            </Field>
            <Field label="Usage" htmlFor="kind">
              <NativeSelect id="kind" name="kind" defaultValue={template?.kind ?? "custom"}>
                {Object.entries(TEMPLATE_KIND).map(([k, v]) => (
                  <option key={k} value={k}>{v}</option>
                ))}
              </NativeSelect>
            </Field>
          </div>
          <Field label="Objet" htmlFor="subject" error={fe.subject}>
            <Input id="subject" name="subject" defaultValue={template?.subject} required />
          </Field>
          <Field label="Message" htmlFor="body" error={fe.body}>
            <Textarea id="body" name="body" ref={ref} value={body} onChange={(e) => setBody(e.target.value)} rows={10} required />
          </Field>
          {unknown.length > 0 && <p className="text-xs text-warning">Variables inconnues (elles resteront telles quelles) : {unknown.map((u) => `{{${u}}}`).join(", ")}</p>}
          <div>
            <p className="mb-2 text-xs font-medium text-muted-foreground">Insérer une variable</p>
            <div className="flex flex-wrap gap-1.5">
              {TEMPLATE_VARIABLES.map((v) => (
                <button key={v.key} type="button" title={v.description} onClick={() => insert(v.key)} className="rounded-md border border-border bg-slate-50 px-2 py-0.5 font-mono text-xs hover:border-primary hover:text-primary cursor-pointer">
                  {`{{${v.key}}}`}
                </button>
              ))}
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="secondary" onClick={() => setOpen(false)}>Annuler</Button>
            <SubmitButton>{template ? "Enregistrer" : "Créer le modèle"}</SubmitButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
