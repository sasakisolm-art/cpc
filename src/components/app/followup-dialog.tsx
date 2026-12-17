"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Eye, Loader2, Pencil, Send, ShieldOff, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input, NativeSelect, Textarea } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert } from "@/components/ui/misc";
import { renderTemplateForQuote, sendManualFollowup } from "@/actions/followups";
import { generateFollowupAi } from "@/actions/ai";
import type { Tone } from "@/lib/types";
import { cn } from "@/lib/utils";

export interface FollowupTarget {
  id: string;
  reference: string;
  clientName: string;
  clientEmail: string | null;
  doNotContact: boolean;
}

const TONES: { id: Tone; label: string; hint: string }[] = [
  { id: "professionnel", label: "Professionnel", hint: "Courtois et rassurant" },
  { id: "amical", label: "Amical", hint: "Chaleureux et simple" },
  { id: "direct", label: "Direct", hint: "Concis, va à l'essentiel" },
];

export function FollowupDialog({
  quote,
  templates,
  aiAllowed,
  trigger,
}: {
  quote: FollowupTarget;
  templates: { id: string; name: string }[];
  aiAllowed: boolean;
  trigger?: React.ReactNode;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<"template" | "ai">("template");
  const [tone, setTone] = useState<Tone>("professionnel");
  const [instructions, setInstructions] = useState("");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [preview, setPreview] = useState(false);
  const [loading, startLoading] = useTransition();
  const [sending, startSending] = useTransition();

  if (quote.doNotContact && !trigger)
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-danger-soft px-2 py-1 text-xs font-medium text-red-700" title="Ce client a demandé à ne plus être contacté">
        <ShieldOff className="size-3" /> Ne pas contacter
      </span>
    );

  const blocked = quote.doNotContact ? "Ce client a demandé à ne plus être contacté." : !quote.clientEmail ? "Ce client n'a pas d'adresse email." : null;

  function loadTemplate(id: string) {
    if (!id) return;
    startLoading(async () => {
      const res = await renderTemplateForQuote(quote.id, id);
      if (res.ok && res.data) {
        setSubject(res.data.subject);
        setBody(res.data.body);
        setPreview(false);
      } else toast.error(res.error ?? "Chargement impossible");
    });
  }

  function generate() {
    startLoading(async () => {
      const res = await generateFollowupAi({ quoteId: quote.id, tone, instructions: instructions || undefined });
      if (res.ok && res.data) {
        setSubject(res.data.subject || `Votre devis ${quote.reference}`);
        setBody(res.data.body);
        setPreview(false);
        toast.success("Message généré : relisez-le et ajustez-le si besoin.");
      } else toast.error(res.error ?? "Génération impossible");
    });
  }

  function send() {
    startSending(async () => {
      const res = await sendManualFollowup({ quoteId: quote.id, subject, body });
      if (res.ok) {
        toast.success(res.message);
        setOpen(false);
        setSubject("");
        setBody("");
        router.refresh();
      } else toast.error(res.error ?? "Envoi impossible");
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger ?? (
          <Button size="sm">
            <Send /> Relancer
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Relancer {quote.clientName}</DialogTitle>
          <DialogDescription>
            Devis {quote.reference}
            {quote.clientEmail && <> · envoi à {quote.clientEmail}</>}
          </DialogDescription>
        </DialogHeader>

        {blocked ? (
          <Alert variant="danger" title="Relance impossible">
            {blocked}
          </Alert>
        ) : (
          <>
            <div className="inline-flex w-fit rounded-lg bg-muted p-1 text-sm">
              <button type="button" onClick={() => setMode("template")} className={cn("rounded-md px-3 py-1 cursor-pointer", mode === "template" && "bg-white shadow-sm font-medium")}>
                Depuis un modèle
              </button>
              <button type="button" onClick={() => setMode("ai")} className={cn("flex items-center gap-1.5 rounded-md px-3 py-1 cursor-pointer", mode === "ai" && "bg-white shadow-sm font-medium")}>
                <Sparkles className="size-3.5 text-primary" /> Générer une relance IA
              </button>
            </div>

            {mode === "template" ? (
              <div>
                <Label htmlFor="tpl" className="mb-1.5 block">
                  Modèle
                </Label>
                <NativeSelect id="tpl" defaultValue="" onChange={(e) => loadTemplate(e.target.value)} disabled={loading}>
                  <option value="" disabled>
                    Choisir un modèle…
                  </option>
                  {templates.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </NativeSelect>
              </div>
            ) : !aiAllowed ? (
              <Alert variant="info" title="Fonctionnalité Pro">
                La génération de messages par IA est incluse dans les offres Pro et Business.
              </Alert>
            ) : (
              <div className="grid gap-3">
                <div className="grid grid-cols-3 gap-2">
                  {TONES.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setTone(t.id)}
                      className={cn("rounded-lg border p-2.5 text-left text-sm cursor-pointer transition-colors", tone === t.id ? "border-primary bg-primary-soft" : "border-border hover:bg-muted")}
                    >
                      <span className="block font-medium">{t.label}</span>
                      <span className="block text-xs text-muted-foreground">{t.hint}</span>
                    </button>
                  ))}
                </div>
                <Input value={instructions} onChange={(e) => setInstructions(e.target.value)} placeholder="Consigne facultative (ex. proposer un appel jeudi)" maxLength={500} />
                <Button type="button" variant="secondary" onClick={generate} disabled={loading}>
                  {loading ? <Loader2 className="animate-spin" /> : <Sparkles />} {body ? "Régénérer" : "Générer le message"}
                </Button>
              </div>
            )}

            <div className="grid gap-3 border-t border-border pt-4">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium">Message</p>
                <Button type="button" variant="ghost" size="sm" onClick={() => setPreview((p) => !p)} disabled={!body}>
                  {preview ? <Pencil /> : <Eye />} {preview ? "Modifier" : "Prévisualiser"}
                </Button>
              </div>
              {preview ? (
                <div className="rounded-lg border border-border bg-slate-50 p-4">
                  <p className="text-xs text-muted-foreground">Objet</p>
                  <p className="mb-3 font-medium">{subject}</p>
                  <div className="whitespace-pre-wrap text-sm leading-relaxed">{body}</div>
                  <p className="mt-4 border-t border-border pt-2 text-xs text-muted-foreground">Un lien « Ne plus être contacté » est ajouté automatiquement en pied de message.</p>
                </div>
              ) : (
                <>
                  <Input value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Objet" maxLength={200} aria-label="Objet" />
                  <Textarea value={body} onChange={(e) => setBody(e.target.value)} rows={10} placeholder="Choisissez un modèle ou générez un message, puis personnalisez-le." aria-label="Message" />
                </>
              )}
            </div>
          </>
        )}

        <DialogFooter>
          <Button type="button" variant="secondary" onClick={() => setOpen(false)}>
            Annuler
          </Button>
          {!blocked && (
            <Button type="button" onClick={send} disabled={sending || subject.trim().length < 2 || body.trim().length < 10}>
              {sending ? <Loader2 className="animate-spin" /> : <Send />} Envoyer la relance
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
