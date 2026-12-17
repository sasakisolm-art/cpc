"use client";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { CalendarRange } from "lucide-react";
import { PERIODS } from "@/lib/analytics";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

export function PeriodFilter({ active, from, to }: { active: string; from?: string; to?: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [open, setOpen] = useState(false);
  const [range, setRange] = useState({ from: from ?? "", to: to ?? "" });

  const go = (next: Record<string, string | null>) => {
    const p = new URLSearchParams(params.toString());
    Object.entries(next).forEach(([k, v]) => (v ? p.set(k, v) : p.delete(k)));
    router.push(`${pathname}?${p.toString()}`);
  };

  return (
    <div className="flex items-center gap-2">
      <div className="inline-flex rounded-lg border border-border bg-white p-0.5 shadow-card" role="group" aria-label="Période">
        {PERIODS.map((p) => (
          <button
            key={p.key}
            type="button"
            onClick={() => go({ periode: p.key, du: null, au: null })}
            aria-pressed={active === p.key}
            className={cn(
              "cursor-pointer rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors sm:px-3",
              active === p.key ? "bg-foreground text-white shadow-sm" : "text-muted-foreground hover:text-foreground",
            )}
          >
            <span className="sm:hidden">{p.short}</span>
            <span className="hidden sm:inline">{p.label}</span>
          </button>
        ))}
      </div>
      <Button variant="secondary" size="sm" onClick={() => setOpen(true)} aria-pressed={active === "custom"} className={cn(active === "custom" && "border-primary text-primary")}>
        <CalendarRange /> <span className="hidden sm:inline">Personnalisé</span>
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Période personnalisée</DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="du">Du</Label>
              <Input id="du" type="date" value={range.from} onChange={(e) => setRange((r) => ({ ...r, from: e.target.value }))} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="au">Au</Label>
              <Input id="au" type="date" value={range.to} onChange={(e) => setRange((r) => ({ ...r, to: e.target.value }))} />
            </div>
          </div>
          <DialogFooter>
            <Button
              disabled={!range.from || !range.to}
              onClick={() => {
                setOpen(false);
                go({ periode: "custom", du: range.from, au: range.to });
              }}
            >
              Appliquer
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
