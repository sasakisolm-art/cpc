"use client";
import Link from "next/link";
import { useActionState } from "react";
import { forgotPassword, signIn, signUp, updatePassword } from "@/actions/auth";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Alert } from "@/components/ui/misc";
import type { ActionResult } from "@/lib/types";

const init = { ok: true } as ActionResult;
const errorsOf = (s: ActionResult) => (s.ok ? {} : s.fieldErrors ?? {});
const globalError = (s: ActionResult) => (!s.ok && !s.fieldErrors ? s.error : null);

export function SignInForm({ redirect }: { redirect?: string }) {
  const [state, action, pending] = useActionState(signIn, init);
  const fe = errorsOf(state);
  return (
    <form action={action} className="flex flex-col gap-4">
      {globalError(state) && <Alert variant="danger">{globalError(state)}</Alert>}
      <input type="hidden" name="redirect" value={redirect ?? "/app"} />
      <Field label="Email" htmlFor="email" error={fe.email}>
        <Input id="email" name="email" type="email" autoComplete="email" required autoFocus className="h-10" />
      </Field>
      <Field label="Mot de passe" htmlFor="password" error={fe.password}>
        <Input id="password" name="password" type="password" autoComplete="current-password" required className="h-10" />
      </Field>
      <Link href="/mot-de-passe-oublie" className="-mt-2 self-end text-xs font-medium text-primary hover:underline">
        Mot de passe oublié ?
      </Link>
      <Button type="submit" size="lg" loading={pending} className="w-full">
        Se connecter
      </Button>
    </form>
  );
}

export function SignUpForm() {
  const [state, action, pending] = useActionState(signUp, init);
  const fe = errorsOf(state);
  if (state.ok && state.message) {
    return (
      <Alert variant="success" title="Vérifiez votre boîte mail">
        {state.message}
      </Alert>
    );
  }
  return (
    <form action={action} className="flex flex-col gap-4">
      {globalError(state) && <Alert variant="danger">{globalError(state)}</Alert>}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Nom complet" htmlFor="full_name" error={fe.full_name}>
          <Input id="full_name" name="full_name" autoComplete="name" required autoFocus className="h-10" />
        </Field>
        <Field label="Entreprise (facultatif)" htmlFor="company" error={fe.company}>
          <Input id="company" name="company" autoComplete="organization" className="h-10" />
        </Field>
      </div>
      <Field label="Email professionnel" htmlFor="email" error={fe.email}>
        <Input id="email" name="email" type="email" autoComplete="email" required className="h-10" />
      </Field>
      <Field label="Mot de passe" htmlFor="password" error={fe.password} hint="8 caractères minimum">
        <Input id="password" name="password" type="password" autoComplete="new-password" minLength={8} required className="h-10" />
      </Field>
      <label className="flex items-start gap-2 text-sm text-muted-foreground">
        <input type="checkbox" name="terms" className="mt-0.5 size-4 accent-[#635BFF]" required />
        <span>
          J&apos;accepte les{" "}
          <Link href="/conditions-generales" className="font-medium text-primary hover:underline" target="_blank">
            conditions générales
          </Link>{" "}
          et la{" "}
          <Link href="/confidentialite" className="font-medium text-primary hover:underline" target="_blank">
            politique de confidentialité
          </Link>
          .
        </span>
      </label>
      {fe.terms && <p className="-mt-2 text-xs text-danger">{fe.terms[0]}</p>}
      <Button type="submit" size="lg" loading={pending} className="w-full">
        Créer mon compte
      </Button>
      <p className="text-center text-xs text-muted-foreground">14 jours d&apos;essai gratuit, sans carte bancaire.</p>
    </form>
  );
}

export function ForgotPasswordForm() {
  const [state, action, pending] = useActionState(forgotPassword, init);
  if (state.ok && state.message) return <Alert variant="success">{state.message}</Alert>;
  return (
    <form action={action} className="flex flex-col gap-4">
      <Field label="Email" htmlFor="email" error={errorsOf(state).email}>
        <Input id="email" name="email" type="email" autoComplete="email" required autoFocus className="h-10" />
      </Field>
      <Button type="submit" size="lg" loading={pending} className="w-full">
        Recevoir un lien de réinitialisation
      </Button>
    </form>
  );
}

export function ResetPasswordForm() {
  const [state, action, pending] = useActionState(updatePassword, init);
  const fe = errorsOf(state);
  return (
    <form action={action} className="flex flex-col gap-4">
      {globalError(state) && <Alert variant="danger">{globalError(state)}</Alert>}
      <Field label="Nouveau mot de passe" htmlFor="password" error={fe.password} hint="8 caractères minimum">
        <Input id="password" name="password" type="password" autoComplete="new-password" minLength={8} required autoFocus className="h-10" />
      </Field>
      <Field label="Confirmation" htmlFor="confirm" error={fe.confirm}>
        <Input id="confirm" name="confirm" type="password" autoComplete="new-password" required className="h-10" />
      </Field>
      <Button type="submit" size="lg" loading={pending} className="w-full">
        Enregistrer le mot de passe
      </Button>
    </form>
  );
}
