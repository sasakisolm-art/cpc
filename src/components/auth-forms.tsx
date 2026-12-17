"use client";
import { useActionState } from "react";
import Link from "next/link";
import { Input } from "@/components/ui/input";
import { Alert } from "@/components/ui/misc";
import { Field, SubmitButton } from "@/components/app/form";
import { forgotPassword, signIn, signUp, updatePassword } from "@/actions/auth";
import type { ActionResult } from "@/lib/types";

const init = { ok: false } as ActionResult;

export function SignInForm({ redirect }: { redirect?: string }) {
  const [state, action] = useActionState(signIn, init);
  const fe = state.fieldErrors ?? {};
  return (
    <form action={action} className="flex flex-col gap-4">
      {state.error && <Alert variant="danger">{state.error}</Alert>}
      <input type="hidden" name="redirect" value={redirect ?? "/app"} />
      <Field label="Email" htmlFor="email" error={fe.email}>
        <Input id="email" name="email" type="email" autoComplete="email" required autoFocus />
      </Field>
      <Field label="Mot de passe" htmlFor="password" error={fe.password}>
        <Input id="password" name="password" type="password" autoComplete="current-password" required />
      </Field>
      <Link href="/mot-de-passe-oublie" className="-mt-2 self-end text-xs text-primary hover:underline">Mot de passe oublié ?</Link>
      <SubmitButton pendingText="Connexion…" className="w-full">Se connecter</SubmitButton>
    </form>
  );
}

export function SignUpForm() {
  const [state, action] = useActionState(signUp, init);
  const fe = state.fieldErrors ?? {};
  if (state.ok) return <Alert variant="success" title="Vérifiez votre boîte mail">{state.message}</Alert>;
  return (
    <form action={action} className="flex flex-col gap-4">
      {state.error && !state.fieldErrors && <Alert variant="danger">{state.error}</Alert>}
      <Field label="Nom complet" htmlFor="full_name" error={fe.full_name}>
        <Input id="full_name" name="full_name" autoComplete="name" required autoFocus />
      </Field>
      <Field label="Email professionnel" htmlFor="email" error={fe.email}>
        <Input id="email" name="email" type="email" autoComplete="email" required />
      </Field>
      <Field label="Mot de passe" htmlFor="password" error={fe.password} hint="8 caractères minimum">
        <Input id="password" name="password" type="password" autoComplete="new-password" minLength={8} required />
      </Field>
      <label className="flex items-start gap-2 text-sm text-muted-foreground">
        <input type="checkbox" name="terms" className="mt-0.5 size-4 accent-[#4f46e5]" required />
        <span>
          J&apos;accepte les <Link href="/conditions-generales" className="text-primary hover:underline" target="_blank">conditions générales</Link> et la{" "}
          <Link href="/confidentialite" className="text-primary hover:underline" target="_blank">politique de confidentialité</Link>.
        </span>
      </label>
      {fe.terms && <p className="-mt-2 text-xs text-danger">{fe.terms[0]}</p>}
      <SubmitButton pendingText="Création…" className="w-full">Démarrer mon essai gratuit</SubmitButton>
      <p className="text-center text-xs text-muted-foreground">14 jours gratuits, sans carte bancaire.</p>
    </form>
  );
}

export function ForgotPasswordForm() {
  const [state, action] = useActionState(forgotPassword, init);
  if (state.ok) return <Alert variant="success">{state.message}</Alert>;
  return (
    <form action={action} className="flex flex-col gap-4">
      <Field label="Email" htmlFor="email" error={state.fieldErrors?.email}>
        <Input id="email" name="email" type="email" autoComplete="email" required autoFocus />
      </Field>
      <SubmitButton pendingText="Envoi…" className="w-full">Recevoir un lien de réinitialisation</SubmitButton>
    </form>
  );
}

export function ResetPasswordForm() {
  const [state, action] = useActionState(updatePassword, init);
  const fe = state.fieldErrors ?? {};
  return (
    <form action={action} className="flex flex-col gap-4">
      {state.error && !state.fieldErrors && <Alert variant="danger">{state.error}</Alert>}
      <Field label="Nouveau mot de passe" htmlFor="password" error={fe.password}>
        <Input id="password" name="password" type="password" autoComplete="new-password" minLength={8} required autoFocus />
      </Field>
      <Field label="Confirmation" htmlFor="confirm" error={fe.confirm}>
        <Input id="confirm" name="confirm" type="password" autoComplete="new-password" required />
      </Field>
      <SubmitButton className="w-full">Enregistrer le mot de passe</SubmitButton>
    </form>
  );
}
