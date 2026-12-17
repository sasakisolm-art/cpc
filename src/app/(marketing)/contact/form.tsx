"use client";
import { useActionState } from "react";
import { Input, Textarea } from "@/components/ui/input";
import { Alert } from "@/components/ui/misc";
import { Field, SubmitButton } from "@/components/app/form";
import { sendContactMessage } from "@/actions/contact";
import type { ActionResult } from "@/lib/types";

export function ContactForm() {
  const [state, action] = useActionState(sendContactMessage, { ok: false } as ActionResult);
  const fe = state.fieldErrors ?? {};
  if (state.ok) return <Alert variant="success">{state.message}</Alert>;
  return (
    <form action={action} className="grid gap-4 sm:grid-cols-2">
      {state.error && !state.fieldErrors && <Alert variant="danger" className="sm:col-span-2">{state.error}</Alert>}
      <Field label="Nom" htmlFor="name" error={fe.name}><Input id="name" name="name" required /></Field>
      <Field label="Email" htmlFor="email" error={fe.email}><Input id="email" name="email" type="email" required /></Field>
      <Field label="Objet" htmlFor="subject" error={fe.subject} className="sm:col-span-2"><Input id="subject" name="subject" required /></Field>
      <Field label="Message" htmlFor="message" error={fe.message} className="sm:col-span-2"><Textarea id="message" name="message" rows={6} required /></Field>
      <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
      <div className="sm:col-span-2"><SubmitButton pendingText="Envoi…">Envoyer</SubmitButton></div>
    </form>
  );
}
