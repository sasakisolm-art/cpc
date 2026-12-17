"use client";
import { useState, useTransition } from "react";
import { Copy, Loader2, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input, NativeSelect, Textarea } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert } from "@/components/ui/misc";
import { suggestReplyAi } from "@/actions/ai";
import type { Tone } from "@/lib/types";

/** L'IA propose une réponse à un message reçu d'un client ; l'utilisateur la relit et la modifie. */
export function ReplyAssistant({ initialMessage = "", quoteId, aiAllowed, trigger }: { initialMessage?: string; quoteId?: string; aiAllowed: boolean; trigger?: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState(initialMessage);
  const [tone, setTone] = useState<Tone>("professionnel");
  const [instructions, setInstructions] = useState("");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [pending, start] = useTransition();

  function generate() {
    start(async () => {
      const res = await suggestReplyAi({ incomingMessage: message, tone, quoteId, instructions: instructions || undefined });
      if (res.ok && res.data) {
        setSubject(res.data.subject);
        setBody(res.data.body);
      } else toast.error(res.error ?? "Génération impossible");
    });
  }

  async function copy() {
    await navigator.clipboard.writeText(subject ? `${subject}\n\n${body}` : body);
    toast.success("Réponse copiée dans le presse-papiers.");
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger ?? (
          <Button variant="secondary">
            <Sparkles /> Proposer une réponse IA
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Assistant de réponse</DialogTitle>
          <DialogDescription>Collez le message reçu de votre client : l&apos;IA vous propose une réponse, que vous pouvez modifier avant de l&apos;envoyer depuis votre messagerie.</DialogDescription>
        </DialogHeader>
        {!aiAllowed ? (
          <Alert variant="info" title="Fonctionnalité Pro">La génération par IA est incluse dans les offres Pro et Business.</Alert>
        ) : (
          <div className="grid gap-3">
            <div>
              <Label htmlFor="incoming" className="mb-1.5 block">Message du client</Label>
              <Textarea id="incoming" value={message} onChange={(e) => setMessage(e.target.value)} rows={5} maxLength={4000} />
            </div>
            <div className="grid gap-2 sm:grid-cols-[180px_1fr]">
              <NativeSelect value={tone} onChange={(e) => setTone(e.target.value as Tone)} aria-label="Ton">
                <option value="professionnel">Professionnel</option>
                <option value="amical">Amical</option>
                <option value="direct">Direct</option>
              </NativeSelect>
              <Input value={instructions} onChange={(e) => setInstructions(e.target.value)} placeholder="Consigne facultative (ex. proposer mardi matin)" maxLength={500} />
            </div>
            <Button onClick={generate} disabled={pending || message.trim().length < 5}>
              {pending ? <Loader2 className="animate-spin" /> : <Sparkles />} Proposer une réponse
            </Button>
            {body && (
              <div className="grid gap-2 border-t border-border pt-3">
                <Input value={subject} onChange={(e) => setSubject(e.target.value)} aria-label="Objet" />
                <Textarea value={body} onChange={(e) => setBody(e.target.value)} rows={9} aria-label="Réponse proposée" />
                <Button variant="secondary" onClick={copy} className="w-fit">
                  <Copy /> Copier la réponse
                </Button>
              </div>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
