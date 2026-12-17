"use client";
import { useEffect } from "react";
import { AlertTriangle, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export default function AppError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <Card className="mx-auto mt-10 max-w-lg p-8 text-center">
      <div className="mx-auto mb-4 flex size-11 items-center justify-center rounded-xl bg-danger-soft">
        <AlertTriangle className="size-5 text-danger" />
      </div>
      <h2 className="text-lg font-semibold">Une erreur est survenue</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        {error.message && !error.digest ? error.message : "Le chargement de cette page a échoué. L'erreur a été enregistrée."}
      </p>
      {error.digest && <p className="mt-2 font-mono text-xs text-muted-foreground">Référence : {error.digest}</p>}
      <Button className="mt-6" onClick={reset}>
        <RotateCcw /> Réessayer
      </Button>
    </Card>
  );
}
