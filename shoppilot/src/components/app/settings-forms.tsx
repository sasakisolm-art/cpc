"use client";
import { deleteAccount } from "@/actions/workspace";
import { updatePassword } from "@/actions/auth";
import { updatePreferences, updateProfile, updateWorkspace } from "@/actions/workspace";
import { ActionForm, FieldError } from "@/components/app/action-form";
import { Input, NativeSelect } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { WorkspacePreferences } from "@/lib/types";

export function ProfileForm({ fullName, email }: { fullName: string; email: string | null }) {
  return (
    <ActionForm action={updateProfile} submitLabel="Enregistrer">
      {(errors) => (
        <>
          <div className="space-y-1.5">
            <Label htmlFor="full_name">Nom complet</Label>
            <Input id="full_name" name="full_name" defaultValue={fullName} required />
            <FieldError message={errors?.full_name} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="email">Email</Label>
            <Input id="email" value={email ?? ""} disabled />
            <p className="text-xs text-muted-foreground">L'adresse email sert d'identifiant de connexion.</p>
          </div>
        </>
      )}
    </ActionForm>
  );
}

export function WorkspaceForm({ name, disabled }: { name: string; disabled: boolean }) {
  return (
    <ActionForm action={updateWorkspace} submitLabel="Enregistrer" submitProps={{ disabled }}>
      {(errors) => (
        <div className="space-y-1.5">
          <Label htmlFor="ws-name">Nom de l'entreprise</Label>
          <Input id="ws-name" name="name" defaultValue={name} required disabled={disabled} />
          <FieldError message={errors?.name} />
        </div>
      )}
    </ActionForm>
  );
}

export function PreferencesFields({ prefs, disabled, errors }: { prefs: WorkspacePreferences; disabled?: boolean; errors?: Record<string, string[]> }) {
  return (
    <>
      <div className="space-y-1.5">
        <Label htmlFor="low_stock_threshold">Seuil d'alerte de stock faible (unités)</Label>
        <Input id="low_stock_threshold" name="low_stock_threshold" type="number" min={0} max={10000} defaultValue={prefs.low_stock_threshold} disabled={disabled} className="max-w-40" />
        <FieldError message={errors?.low_stock_threshold} />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="insights_language">Langue des analyses</Label>
        <NativeSelect id="insights_language" name="insights_language" defaultValue={prefs.insights_language} disabled={disabled} className="max-w-56">
          <option value="fr">Français</option>
          <option value="en">Anglais</option>
        </NativeSelect>
      </div>
      <label className="flex cursor-pointer items-start gap-3">
        <input type="hidden" name="weekly_report" value="off" />
        <input type="checkbox" name="weekly_report" value="on" defaultChecked={prefs.weekly_report} disabled={disabled} className="mt-0.5 size-4 accent-[#635BFF]" />
        <span>
          <span className="block text-sm font-medium">Rapport hebdomadaire par email</span>
          <span className="block text-xs text-muted-foreground">Préférence enregistrée dès maintenant ; l'envoi sera activé avec le module Automatisations.</span>
        </span>
      </label>
    </>
  );
}

export function PreferencesForm({ prefs, disabled }: { prefs: WorkspacePreferences; disabled: boolean }) {
  return (
    <ActionForm action={updatePreferences} submitLabel="Enregistrer" submitProps={{ disabled }}>
      {(errors) => <PreferencesFields prefs={prefs} disabled={disabled} errors={errors} />}
    </ActionForm>
  );
}

export function PasswordForm() {
  return (
    <ActionForm action={updatePassword} submitLabel="Changer le mot de passe">
      {(errors) => (
        <>
          <div className="space-y-1.5">
            <Label htmlFor="password">Nouveau mot de passe</Label>
            <Input id="password" name="password" type="password" autoComplete="new-password" minLength={8} required className="max-w-sm" />
            <FieldError message={errors?.password} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="confirm">Confirmation</Label>
            <Input id="confirm" name="confirm" type="password" autoComplete="new-password" required className="max-w-sm" />
            <FieldError message={errors?.confirm} />
          </div>
        </>
      )}
    </ActionForm>
  );
}

export function DeleteAccountForm() {
  return (
    <ActionForm action={deleteAccount} submitLabel="Supprimer mon compte" submitProps={{ variant: "destructive" }}>
      {(errors) => (
        <div className="space-y-1.5">
          <Label htmlFor="confirm-delete">Tapez SUPPRIMER pour confirmer</Label>
          <Input id="confirm-delete" name="confirm" autoComplete="off" className="max-w-xs" />
          <FieldError message={errors?.confirm} />
        </div>
      )}
    </ActionForm>
  );
}
