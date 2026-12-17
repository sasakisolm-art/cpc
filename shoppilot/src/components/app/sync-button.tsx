"use client";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { Button, type ButtonProps } from "@/components/ui/button";

export async function runSync(shopId: string, trigger: "install" | "manual" = "manual") {
  const res = await fetch("/api/shopify/sync", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ shopId, trigger }),
  });
  const json = (await res.json().catch(() => ({ ok: false, error: "Réponse invalide du serveur." }))) as { ok: boolean; products?: number; orders?: number; error?: string };
  return json;
}

export function SyncButton({ shopId, autoStart = false, label = "Synchroniser", ...props }: { shopId: string; autoStart?: boolean; label?: string } & ButtonProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const started = useRef(false);

  const sync = async () => {
    setLoading(true);
    try {
      const r = await runSync(shopId);
      if (r.ok) toast.success(`Synchronisation terminée : ${r.products} produits, ${r.orders} commandes.`);
      else toast.error(r.error ?? "La synchronisation a échoué.");
    } catch {
      toast.error("Impossible de joindre le serveur.");
    } finally {
      setLoading(false);
      router.refresh();
    }
  };

  useEffect(() => {
    if (autoStart && !started.current) {
      started.current = true;
      void sync();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoStart]);

  return (
    <Button variant="secondary" onClick={sync} loading={loading} {...props}>
      {!loading && <RefreshCw />}
      {loading ? "Synchronisation…" : label}
    </Button>
  );
}
