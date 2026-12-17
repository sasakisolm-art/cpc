"use client";
import { useState, useTransition } from "react";
import { CheckCircle2, Loader2, MailX } from "lucide-react";
import { Button } from "@/components/ui/button";

export function UnsubscribeButton({ action }: { action: () => Promise<boolean> }) {
  const [done, setDone] = useState<boolean | null>(null);
  const [pending, start] = useTransition();
  if (done)
    return (
      <>
        <CheckCircle2 className="mx-auto size-10 text-success" />
        <h1 className="mt-3 text-lg font-semibold">C&apos;est noté</h1>
        <p className="mt-1 text-sm text-muted-foreground">Vous ne recevrez plus de relances de la part de cette entreprise via Relance Pro.</p>
      </>
    );
  return (
    <>
      <MailX className="mx-auto size-10 text-primary" />
      <h1 className="mt-3 text-lg font-semibold">Ne plus recevoir de relances</h1>
      <p className="mt-1 text-sm text-muted-foreground">Confirmez pour ne plus recevoir de relances concernant vos devis de la part de cette entreprise.</p>
      {done === false && <p className="mt-3 text-sm text-danger">Une erreur est survenue, réessayez.</p>}
      <Button className="mt-6" disabled={pending} onClick={() => start(async () => setDone(await action()))}>
        {pending && <Loader2 className="animate-spin" />} Confirmer ma désinscription
      </Button>
    </>
  );
}
