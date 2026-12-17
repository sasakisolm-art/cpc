"use client";
import { completeOnboarding } from "@/actions/workspace";
import { ActionForm } from "@/components/app/action-form";
import { PreferencesFields } from "@/components/app/settings-forms";
import type { WorkspacePreferences } from "@/lib/types";

export function PreferencesStep({ prefs }: { prefs: WorkspacePreferences }) {
  return (
    <ActionForm action={completeOnboarding} submitLabel="Accéder à mon dashboard" submitProps={{ size: "lg", className: "w-full sm:w-auto" }} className="space-y-5">
      {(errors) => <PreferencesFields prefs={prefs} errors={errors} />}
    </ActionForm>
  );
}
