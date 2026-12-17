"use client";
import { useActionState, useState, useTransition } from "react";
import { Loader2, Trash2, UserMinus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input, NativeSelect, Textarea } from "@/components/ui/input";
import { deleteOrganization, inviteMember, removeMember, updateOrganization, updateProfile } from "@/actions/settings";
import { ROLE_LABEL } from "@/lib/labels";
import type { ActionResult, MemberRole, Organization } from "@/lib/types";
import { Field, SubmitButton, useActionToast } from "./form";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

const init = { ok: false } as ActionResult;

export function OrganizationForm({ org, disabled }: { org: Organization; disabled: boolean }) {
  const [state, action] = useActionState(updateOrganization, init);
  useActionToast(state);
  const fe = state.fieldErrors ?? {};
  return (
    <form action={action} className="grid gap-4 sm:grid-cols-2">
      <fieldset disabled={disabled} className="contents">
        <Field label="Nom de l'entreprise" htmlFor="name" error={fe.name}><Input id="name" name="name" defaultValue={org.name} required /></Field>
        <Field label="Métier / activité" htmlFor="trade" error={fe.trade}><Input id="trade" name="trade" defaultValue={org.trade ?? ""} placeholder="Plombier chauffagiste" /></Field>
        <Field label="SIRET" htmlFor="legal_id" error={fe.legal_id}><Input id="legal_id" name="legal_id" defaultValue={org.legal_id ?? ""} /></Field>
        <Field label="Téléphone" htmlFor="phone" error={fe.phone}><Input id="phone" name="phone" defaultValue={org.phone ?? ""} /></Field>
        <Field label="Email de réponse" htmlFor="email" error={fe.email} hint="Les réponses de vos clients arrivent à cette adresse"><Input id="email" name="email" type="email" defaultValue={org.email ?? ""} /></Field>
        <Field label="Nom d'expéditeur" htmlFor="sender_name" error={fe.sender_name} hint="Affiché dans la boîte de réception du client"><Input id="sender_name" name="sender_name" defaultValue={org.sender_name ?? ""} /></Field>
        <Field label="Adresse" htmlFor="address" error={fe.address} className="sm:col-span-2"><Input id="address" name="address" defaultValue={org.address ?? ""} /></Field>
        <Field label="Signature des emails" htmlFor="signature" error={fe.signature} className="sm:col-span-2" hint="Remplace la variable {{expediteur}}">
          <Textarea id="signature" name="signature" rows={3} defaultValue={org.signature ?? ""} placeholder={"Paul Martin\nMartin Rénovation — 06 12 34 56 78"} />
        </Field>
        <div className="sm:col-span-2"><SubmitButton>Enregistrer</SubmitButton></div>
      </fieldset>
    </form>
  );
}

export function ProfileForm({ fullName, email }: { fullName: string; email: string | null }) {
  const [state, action] = useActionState(updateProfile, init);
  useActionToast(state);
  return (
    <form action={action} className="grid gap-4 sm:grid-cols-2">
      <Field label="Nom complet" htmlFor="full_name" error={state.fieldErrors?.full_name}><Input id="full_name" name="full_name" defaultValue={fullName} required /></Field>
      <Field label="Email de connexion" htmlFor="login_email"><Input id="login_email" value={email ?? ""} disabled /></Field>
      <div className="sm:col-span-2"><SubmitButton>Enregistrer</SubmitButton></div>
    </form>
  );
}

export function InviteForm({ disabled }: { disabled: boolean }) {
  const [state, action] = useActionState(inviteMember, init);
  useActionToast(state);
  return (
    <form action={action} className="flex flex-col gap-2 sm:flex-row">
      <Input name="email" type="email" placeholder="collaborateur@entreprise.fr" required disabled={disabled} aria-label="Email du collaborateur" />
      <NativeSelect name="role" defaultValue="member" className="sm:w-44" disabled={disabled} aria-label="Rôle">
        <option value="member">Membre</option>
        <option value="admin">Administrateur</option>
      </NativeSelect>
      <SubmitButton disabled={disabled} pendingText="Envoi…">Inviter</SubmitButton>
    </form>
  );
}

export function MemberRow({ userId, name, email, role, canManage, isSelf }: { userId: string; name: string; email: string | null; role: MemberRole; canManage: boolean; isSelf: boolean }) {
  const [pending, start] = useTransition();
  return (
    <li className="flex items-center justify-between gap-3 py-3 text-sm">
      <span>
        <span className="block font-medium">{name || email}{isSelf && " (vous)"}</span>
        <span className="block text-xs text-muted-foreground">{email} · {ROLE_LABEL[role]}</span>
      </span>
      {canManage && !isSelf && role !== "owner" && (
        <Button variant="ghost" size="sm" disabled={pending} onClick={() => start(async () => { const r = await removeMember(userId); if (r.ok) toast.success(r.message); else toast.error(r.error); })}>
          {pending ? <Loader2 className="animate-spin" /> : <UserMinus />} Retirer
        </Button>
      )}
    </li>
  );
}

export function DeleteOrganization({ name }: { name: string }) {
  const [value, setValue] = useState("");
  const [pending, start] = useTransition();
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="destructive"><Trash2 /> Supprimer l&apos;entreprise</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Supprimer définitivement {name} ?</DialogTitle>
          <DialogDescription>Clients, devis, PDF, relances et modèles seront effacés. Cette action est irréversible. Tapez le nom de l&apos;entreprise pour confirmer.</DialogDescription>
        </DialogHeader>
        <Input value={value} onChange={(e) => setValue(e.target.value)} placeholder={name} aria-label="Nom de l'entreprise" />
        <DialogFooter>
          <Button variant="destructive" disabled={pending || value !== name} onClick={() => start(async () => { const r = await deleteOrganization(value); if (r && !r.ok) toast.error(r.error); })}>
            {pending && <Loader2 className="animate-spin" />} Supprimer définitivement
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
