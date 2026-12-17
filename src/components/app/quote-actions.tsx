"use client";
import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { toggleQuoteAutomation, updateQuoteStatus } from "@/actions/quotes";
import { QUOTE_STATUS, QUOTE_STATUS_OPTIONS } from "@/lib/labels";
import type { QuoteStatus } from "@/lib/types";

export function QuoteStatusMenu({ id, status }: { id: string; status: QuoteStatus }) {
  const [pending, start] = useTransition();
  const router = useRouter();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="secondary" disabled={pending}>
          {pending && <Loader2 className="animate-spin" />} Statut : {QUOTE_STATUS[status].label} <ChevronDown />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuLabel>Changer le statut</DropdownMenuLabel>
        {QUOTE_STATUS_OPTIONS.map((s) => (
          <DropdownMenuItem
            key={s}
            disabled={s === status}
            onSelect={() =>
              start(async () => {
                const res = await updateQuoteStatus(id, s);
                if (res.ok) {
                  toast.success(s === "accepted" ? "Bravo ! Devis marqué comme accepté." : res.message);
                  router.refresh();
                } else toast.error(res.error);
              })
            }
          >
            <span className={`size-2 rounded-full ${QUOTE_STATUS[s].variant === "success" ? "bg-success" : QUOTE_STATUS[s].variant === "danger" ? "bg-danger" : QUOTE_STATUS[s].variant === "warning" ? "bg-warning" : QUOTE_STATUS[s].variant === "default" ? "bg-primary" : "bg-slate-400"}`} />
            {QUOTE_STATUS[s].label}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function QuoteAutomationToggle({ id, enabled }: { id: string; enabled: boolean }) {
  const [pending, start] = useTransition();
  const router = useRouter();
  return (
    <Switch
      checked={enabled}
      disabled={pending}
      aria-label="Relances automatiques pour ce devis"
      onCheckedChange={(v) =>
        start(async () => {
          const res = await toggleQuoteAutomation(id, v);
          if (res.ok) {
            toast.success(res.message);
            router.refresh();
          } else toast.error(res.error);
        })
      }
    />
  );
}
