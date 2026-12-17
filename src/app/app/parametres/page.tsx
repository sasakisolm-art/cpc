import Link from "next/link";
import { Download } from "lucide-react";
import { getSessionContext, isAdmin } from "@/lib/session";
import { ACTIVITY_LABEL } from "@/lib/labels";
import type { Activity, MemberRole } from "@/lib/types";
import { formatDateTime } from "@/lib/utils";
import { PageHeader } from "@/components/app/page-header";
import { DeleteOrganization, InviteForm, MemberRow, OrganizationForm, ProfileForm } from "@/components/app/settings-forms";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/misc";

export const metadata = { title: "Paramètres" };

export default async function SettingsPage() {
  const { supabase, org, role, user, entitlements } = await getSessionContext();
  const admin = isAdmin(role);
  const [{ data: members }, { data: audit }] = await Promise.all([
    supabase.from("memberships").select("user_id, role, profile:profiles(full_name, email)").eq("organization_id", org.id).order("created_at"),
    admin ? supabase.from("activity_log").select("*").eq("organization_id", org.id).order("created_at", { ascending: false }).limit(30) : Promise.resolve({ data: [] }),
  ]);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Paramètres" description="Votre entreprise, votre profil, votre équipe et vos données." />

      <Card>
        <CardHeader>
          <CardTitle>Entreprise</CardTitle>
          <CardDescription>Ces informations apparaissent dans vos relances.</CardDescription>
        </CardHeader>
        <CardContent>
          {!admin && <Alert variant="info" className="mb-4">Seuls les administrateurs peuvent modifier ces informations.</Alert>}
          <OrganizationForm org={org} disabled={!admin} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Mon profil</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <ProfileForm fullName={user.fullName} email={user.email} />
          <Link href="/reinitialiser-mot-de-passe" className="w-fit text-sm text-primary hover:underline">Changer mon mot de passe</Link>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Équipe</CardTitle>
          <CardDescription>{entitlements.maxMembers > 1 ? `Jusqu'à ${entitlements.maxMembers} utilisateurs avec votre offre.` : "Le travail à plusieurs est inclus dans l'offre Business."}</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <ul className="divide-y divide-border">
            {(members ?? []).map((m) => {
              const p = m.profile as unknown as { full_name: string | null; email: string | null } | null;
              return <MemberRow key={m.user_id} userId={m.user_id} name={p?.full_name ?? ""} email={p?.email ?? null} role={m.role as MemberRole} canManage={admin} isSelf={m.user_id === user.id} />;
            })}
          </ul>
          {admin && <InviteForm disabled={entitlements.maxMembers <= (members?.length ?? 1)} />}
        </CardContent>
      </Card>

      {admin && (
        <Card>
          <CardHeader>
            <CardTitle>Journal des actions</CardTitle>
            <CardDescription>Les 30 dernières actions importantes, pour la traçabilité.</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="max-h-80 divide-y divide-border overflow-y-auto text-sm">
              {((audit ?? []) as Activity[]).map((a) => (
                <li key={a.id} className="flex justify-between gap-3 py-2">
                  <span>{ACTIVITY_LABEL[a.type] ?? a.type}{a.actor_id === null && <span className="text-muted-foreground"> · système</span>}</span>
                  <span className="whitespace-nowrap text-muted-foreground">{formatDateTime(a.created_at)}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      {admin && (
        <Card>
          <CardHeader>
            <CardTitle>Données personnelles (RGPD)</CardTitle>
            <CardDescription>Exportez ou supprimez toutes les données de votre entreprise.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-3">
            <Button asChild variant="secondary">
              <a href="/api/export"><Download /> Exporter mes données (JSON)</a>
            </Button>
            {role === "owner" && <DeleteOrganization name={org.name} />}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
