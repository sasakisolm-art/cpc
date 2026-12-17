"use client";
import { useActionState } from "react";
import { Input } from "@/components/ui/input";
import { Alert } from "@/components/ui/misc";
import { Field, SubmitButton } from "@/components/app/form";
import { createOrganization } from "@/actions/onboarding";
import type { ActionResult } from "@/lib/types";

export function OnboardingForm({ defaultEmail }: { defaultEmail: string }) {
  const [state, action] = useActionState(createOrganization, { ok: false } as ActionResult);
  const fe = state.fieldErrors ?? {};
  return (
    <form action={action} className="grid gap-4 sm:grid-cols-2">
      {state.error && !state.fieldErrors && <Alert variant="danger" className="sm:col-span-2">{state.error}</Alert>}
      <Field label="Nom de l'entreprise *" htmlFor="name" error={fe.name} className="sm:col-span-2">
        <Input id="name" name="name" required autoFocus placeholder="Martin Rénovation" />
      </Field>
      <Field label="Métier / activité" htmlFor="trade" error={fe.trade}>
        <Input id="trade" name="trade" placeholder="Plombier, électricien, paysagiste…" />
      </Field>
      <Field label="SIRET" htmlFor="legal_id" error={fe.legal_id}>
        <Input id="legal_id" name="legal_id" />
      </Field>
      <Field label="Email de réponse" htmlFor="email" error={fe.email} hint="Où vos clients vous répondent">
        <Input id="email" name="email" type="email" defaultValue={defaultEmail} />
      </Field>
      <Field label="Téléphone" htmlFor="phone" error={fe.phone}>
        <Input id="phone" name="phone" type="tel" />
      </Field>
      <Field label="Adresse" htmlFor="address" error={fe.address} className="sm:col-span-2">
        <Input id="address" name="address" />
      </Field>
      <div className="sm:col-span-2">
        <SubmitButton className="w-full" pendingText="Création de votre espace…">Continuer</SubmitButton>
      </div>
    </form>
  );
}
