"use client";
import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { ExternalLink, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button, type ButtonProps } from "@/components/ui/button";
import { openBillingPortal, startCheckout } from "@/actions/billing";
import type { PaidPlan } from "@/lib/plans";

export function ChoosePlanButton({ plan, label, ...props }: ButtonProps & { plan: PaidPlan; label: string }) {
  const [pending, start] = useTransition();
  const router = useRouter();
  return (
    <Button
      {...props}
      disabled={pending || props.disabled}
      onClick={() =>
        start(async () => {
          const res = await startCheckout(plan);
          if (res && !res.ok) toast.error(res.error);
          else if (res?.message) {
            toast.success(res.message);
            router.refresh();
          }
        })
      }
    >
      {pending && <Loader2 className="animate-spin" />} {label}
    </Button>
  );
}

export function PortalButton({ label = "Gérer la facturation" }: { label?: string }) {
  const [pending, start] = useTransition();
  return (
    <Button variant="secondary" disabled={pending} onClick={() => start(async () => { const r = await openBillingPortal(); if (r && !r.ok) toast.error(r.error); })}>
      {pending ? <Loader2 className="animate-spin" /> : <ExternalLink />} {label}
    </Button>
  );
}
