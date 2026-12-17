"use client";
import { useActionState, useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import { FilePlus2, Pencil, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input, NativeSelect, Textarea } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { saveQuote } from "@/actions/quotes";
import { QUOTE_STATUS, QUOTE_STATUS_OPTIONS } from "@/lib/labels";
import type { ActionResult, Quote } from "@/lib/types";
import { clientDisplayName, todayInParis } from "@/lib/utils";
import { Field, SubmitButton, useActionToast } from "./form";

export interface ClientOption {
  id: string;
  first_name: string;
  last_name: string;
  company: string | null;
}

export function QuoteFormDialog({
  quote,
  clients,
  defaultClientId,
  suggestedReference,
  trigger,
}: {
  quote?: Quote;
  clients: ClientOption[];
  defaultClientId?: string;
  suggestedReference?: string;
  trigger?: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [automation, setAutomation] = useState(quote?.automation_enabled ?? true);
  const router = useRouter();
  const [state, action] = useActionState(saveQuote, { ok: false } as ActionResult<{ id: string }>);
  const onSuccess = useCallback(
    (s: ActionResult<{ id: string }>) => {
      setOpen(false);
      if (!quote && s.data?.id) router.push(`/app/devis/${s.data.id}`);
      else router.refresh();
    },
    [quote, router],
  );
  useActionToast(state, onSuccess);
  const fe = state.fieldErrors ?? {};
  const today = todayInParis();

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger ?? (
          <Button>
            {quote ? <Pencil /> : <FilePlus2 />}
            {quote ? "Modifier" : "Nouveau devis"}
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{quote ? `Modifier le devis ${quote.reference}` : "Nouveau devis"}</DialogTitle>
          <DialogDescription>Enregistrez un devis existant (et son PDF) pour en suivre la réponse et le relancer.</DialogDescription>
        </DialogHeader>
        {clients.length === 0 ? (
          <p className="rounded-lg bg-muted p-4 text-sm text-muted-foreground">Ajoutez d&apos;abord un client depuis la page « Mes clients ».</p>
        ) : (
          <form action={action} className="grid gap-4 sm:grid-cols-2">
            {quote && <input type="hidden" name="id" value={quote.id} />}
            <Field label="Client" htmlFor="client_id" error={fe.client_id} className="sm:col-span-2">
              <NativeSelect id="client_id" name="client_id" defaultValue={quote?.client_id ?? defaultClientId ?? ""} required>
                <option value="" disabled>
                  Sélectionner un client…
                </option>
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {clientDisplayName(c)}
                    {c.company && clientDisplayName(c) !== c.company ? ` — ${c.company}` : ""}
                  </option>
                ))}
              </NativeSelect>
            </Field>
            <Field label="Référence" htmlFor="reference" error={fe.reference}>
              <Input id="reference" name="reference" defaultValue={quote?.reference ?? suggestedReference} required />
            </Field>
            <Field label="Montant TTC (€)" htmlFor="amount" error={fe.amount}>
              <Input id="amount" name="amount" inputMode="decimal" defaultValue={quote ? String(quote.amount) : ""} placeholder="0,00" required />
            </Field>
            <Field label="Objet du devis" htmlFor="title" error={fe.title} className="sm:col-span-2">
              <Input id="title" name="title" defaultValue={quote?.title} placeholder="Ex. Rénovation de la salle de bain" required />
            </Field>
            <Field label="Type de prestation" htmlFor="service_type" error={fe.service_type}>
              <Input id="service_type" name="service_type" defaultValue={quote?.service_type ?? ""} placeholder="Plomberie, peinture…" />
            </Field>
            <Field label="Statut" htmlFor="status" error={fe.status}>
              <NativeSelect id="status" name="status" defaultValue={quote?.status ?? "sent"}>
                {QUOTE_STATUS_OPTIONS.map((s) => (
                  <option key={s} value={s}>
                    {QUOTE_STATUS[s].label}
                  </option>
                ))}
              </NativeSelect>
            </Field>
            <Field label="Date d'émission" htmlFor="issued_at" error={fe.issued_at}>
              <Input id="issued_at" name="issued_at" type="date" defaultValue={quote?.issued_at ?? today} required />
            </Field>
            <Field label="Date de validité" htmlFor="valid_until" error={fe.valid_until}>
              <Input id="valid_until" name="valid_until" type="date" defaultValue={quote?.valid_until ?? ""} />
            </Field>
            <Field label="Date d'envoi au client" htmlFor="sent_at" error={fe.sent_at} hint="Point de départ des relances (J+3, J+7…)">
              <Input id="sent_at" name="sent_at" type="date" defaultValue={quote?.sent_at ?? (quote ? "" : today)} />
            </Field>
            <Field label="PDF du devis" htmlFor="pdf" error={fe.pdf} hint={quote?.pdf_path ? "Un PDF est déjà joint : un nouvel envoi le remplace." : "PDF, 10 Mo maximum"}>
              <label className="flex h-9 cursor-pointer items-center gap-2 rounded-lg border border-dashed border-input bg-white px-3 text-sm text-muted-foreground hover:bg-muted">
                <Upload className="size-4" />
                <input id="pdf" name="pdf" type="file" accept="application/pdf" className="w-full text-xs file:hidden" />
              </label>
            </Field>
            <Field label="Notes" htmlFor="notes" error={fe.notes} className="sm:col-span-2">
              <Textarea id="notes" name="notes" rows={2} defaultValue={quote?.notes ?? ""} />
            </Field>
            <div className="sm:col-span-2 flex items-center justify-between rounded-lg border border-border p-3">
              <div>
                <p className="text-sm font-medium">Relances automatiques pour ce devis</p>
                <p className="text-xs text-muted-foreground">Selon votre scénario, si l&apos;automatisation est activée.</p>
              </div>
              <Switch checked={automation} onCheckedChange={setAutomation} aria-label="Relances automatiques" />
              {automation && <input type="hidden" name="automation_enabled" value="on" />}
            </div>
            <DialogFooter className="sm:col-span-2">
              <Button type="button" variant="secondary" onClick={() => setOpen(false)}>
                Annuler
              </Button>
              <SubmitButton>{quote ? "Enregistrer" : "Créer le devis"}</SubmitButton>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
