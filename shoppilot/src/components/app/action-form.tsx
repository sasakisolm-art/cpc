"use client";
import { useActionState, useEffect } from "react";
import { toast } from "sonner";
import { Button, type ButtonProps } from "@/components/ui/button";
import { FieldError } from "@/components/ui/misc";
import type { ActionResult } from "@/lib/types";

type Action = (state: ActionResult, fd: FormData) => Promise<ActionResult>;

/** Formulaire relié à une Server Action, avec retour visuel (toast + erreurs de champ). */
export function ActionForm({ action, children, submitLabel, submitProps, className }: { action: Action; children: (errors: Record<string, string[]> | undefined) => React.ReactNode; submitLabel: string; submitProps?: ButtonProps; className?: string }) {
  const [state, formAction, pending] = useActionState(action, { ok: true } as ActionResult);
  useEffect(() => {
    if (state.ok && state.message) toast.success(state.message);
    if (!state.ok) toast.error(state.error);
  }, [state]);
  const errors = state.ok ? undefined : state.fieldErrors;
  return (
    <form action={formAction} className={className ?? "space-y-4"}>
      {children(errors)}
      <Button type="submit" loading={pending} {...submitProps}>
        {submitLabel}
      </Button>
    </form>
  );
}

export { FieldError };
