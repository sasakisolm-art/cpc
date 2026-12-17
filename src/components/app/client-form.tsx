"use client";
import { useActionState, useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import { Pencil, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input, NativeSelect, Textarea } from "@/components/ui/input";
import { saveClient } from "@/actions/clients";
import type { ActionResult, Client } from "@/lib/types";
import { Field, SubmitButton, useActionToast } from "./form";

export function ClientFormDialog({ client, trigger, redirectOnCreate = true }: { client?: Client; trigger?: React.ReactNode; redirectOnCreate?: boolean }) {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const [state, action] = useActionState(saveClient, { ok: false } as ActionResult<{ id: string }>);
  const onSuccess = useCallback(
    (s: ActionResult<{ id: string }>) => {
      setOpen(false);
      if (!client && redirectOnCreate && s.data?.id) router.push(`/app/clients/${s.data.id}`);
      else router.refresh();
    },
    [client, redirectOnCreate, router],
  );
  useActionToast(state, onSuccess);
  const fe = state.fieldErrors ?? {};

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger ?? (
          <Button>
            {client ? <Pencil /> : <UserPlus />}
            {client ? "Modifier" : "Ajouter un client"}
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{client ? "Modifier le client" : "Nouveau client"}</DialogTitle>
          <DialogDescription>Les informations de contact servent à l&apos;envoi des relances.</DialogDescription>
        </DialogHeader>
        <form action={action} className="grid gap-4 sm:grid-cols-2">
          {client && <input type="hidden" name="id" value={client.id} />}
          <Field label="Prénom" htmlFor="first_name" error={fe.first_name}>
            <Input id="first_name" name="first_name" defaultValue={client?.first_name} autoComplete="off" />
          </Field>
          <Field label="Nom" htmlFor="last_name" error={fe.last_name}>
            <Input id="last_name" name="last_name" defaultValue={client?.last_name} autoComplete="off" />
          </Field>
          <Field label="Entreprise" htmlFor="company" error={fe.company}>
            <Input id="company" name="company" defaultValue={client?.company ?? ""} />
          </Field>
          <Field label="Statut" htmlFor="status">
            <NativeSelect id="status" name="status" defaultValue={client?.status ?? "prospect"}>
              <option value="prospect">Prospect</option>
              <option value="active">Client actif</option>
              <option value="inactive">Inactif</option>
            </NativeSelect>
          </Field>
          <Field label="Email" htmlFor="email" error={fe.email} hint="Indispensable pour les relances par email">
            <Input id="email" name="email" type="email" defaultValue={client?.email ?? ""} />
          </Field>
          <Field label="Téléphone" htmlFor="phone" error={fe.phone}>
            <Input id="phone" name="phone" type="tel" defaultValue={client?.phone ?? ""} />
          </Field>
          <Field label="Adresse" htmlFor="address" error={fe.address} className="sm:col-span-2">
            <Input id="address" name="address" defaultValue={client?.address ?? ""} />
          </Field>
          <Field label="Notes internes" htmlFor="notes" error={fe.notes} hint="Visibles uniquement par votre équipe" className="sm:col-span-2">
            <Textarea id="notes" name="notes" defaultValue={client?.notes ?? ""} rows={3} />
          </Field>
          <DialogFooter className="sm:col-span-2">
            <Button type="button" variant="secondary" onClick={() => setOpen(false)}>
              Annuler
            </Button>
            <SubmitButton>{client ? "Enregistrer" : "Ajouter le client"}</SubmitButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
