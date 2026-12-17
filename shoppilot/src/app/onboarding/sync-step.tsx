"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { CheckCircle2, Loader2, RefreshCw, XCircle } from "lucide-react";
import { runSync } from "@/components/app/sync-button";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/misc";

export function SyncStep({ shopId, shopName, alreadySynced }: { shopId: string; shopName: string; alreadySynced: boolean }) {
  const [state, setState] = useState<"running" | "done" | "error">(alreadySynced ? "done" : "running");
  const [result, setResult] = useState<{ products?: number; orders?: number; error?: string }>({});
  const started = useRef(false);

  const start = async () => {
    setState("running");
    try {
      const r = await runSync(shopId, "install");
      setResult(r);
      setState(r.ok ? "done" : "error");
    } catch {
      setResult({ error: "Impossible de joindre le serveur." });
      setState("error");
    }
  };

  useEffect(() => {
    if (!alreadySynced && !started.current) {
      started.current = true;
      void start();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-border bg-slate-50/60 p-6">
        {state === "running" && (
          <div className="flex items-center gap-4">
            <Loader2 className="size-6 animate-spin text-primary" />
            <div>
              <p className="font-medium">Synchronisation de {shopName}…</p>
              <p className="text-sm text-muted-foreground">Import des produits, des stocks et des commandes des 60 derniers jours. Cela peut prendre une à deux minutes.</p>
            </div>
          </div>
        )}
        {state === "done" && (
          <div className="flex items-center gap-4">
            <CheckCircle2 className="size-6 text-success" />
            <div>
              <p className="font-medium">Données synchronisées</p>
              <p className="text-sm text-muted-foreground">
                {result.products !== undefined ? `${result.products} produits et ${result.orders} commandes importés.` : "Vos données sont à jour."} Elles resteront synchronisées automatiquement.
              </p>
            </div>
          </div>
        )}
        {state === "error" && (
          <div className="flex items-center gap-4">
            <XCircle className="size-6 text-danger" />
            <div>
              <p className="font-medium">La synchronisation a échoué</p>
              <p className="text-sm text-muted-foreground">{result.error}</p>
            </div>
          </div>
        )}
      </div>
      {state === "error" && (
        <Alert variant="info">Vous pourrez relancer la synchronisation à tout moment depuis le dashboard ou la page Intégrations.</Alert>
      )}
      <div className="flex flex-wrap justify-end gap-2">
        {state === "error" && (
          <Button variant="secondary" onClick={start}>
            <RefreshCw /> Réessayer
          </Button>
        )}
        <Button asChild disabled={state === "running"} className={state === "running" ? "pointer-events-none opacity-50" : ""}>
          <Link href="/onboarding?etape=4" aria-disabled={state === "running"}>
            Continuer
          </Link>
        </Button>
      </div>
    </div>
  );
}
