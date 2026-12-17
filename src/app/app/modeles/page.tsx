import { MessageSquareText, Pencil, Trash2 } from "lucide-react";
import { getSessionContext } from "@/lib/session";
import { deleteTemplate } from "@/actions/templates";
import { TEMPLATE_KIND } from "@/lib/labels";
import type { MessageTemplate } from "@/lib/types";
import { formatDate } from "@/lib/utils";
import { PageHeader, EmptyState } from "@/components/app/page-header";
import { TemplateDialog } from "@/components/app/template-dialog";
import { ConfirmButton } from "@/components/app/confirm-button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export const metadata = { title: "Modèles de messages" };

export default async function TemplatesPage() {
  const { supabase, org } = await getSessionContext();
  const { data } = await supabase.from("message_templates").select("*").eq("organization_id", org.id).order("created_at");
  const templates = (data ?? []) as MessageTemplate[];

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Modèles de messages" description="Votre bibliothèque de messages réutilisables, pour les relances manuelles et automatiques." actions={<TemplateDialog />} />
      {templates.length === 0 ? (
        <Card>
          <EmptyState icon={MessageSquareText} title="Aucun modèle" description="Créez votre premier modèle de relance." action={<TemplateDialog />} />
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {templates.map((t) => (
            <Card key={t.id} className="flex flex-col">
              <CardHeader>
                <div className="flex items-start justify-between gap-2">
                  <CardTitle>{t.name}</CardTitle>
                  <Badge variant="neutral">{TEMPLATE_KIND[t.kind]}</Badge>
                </div>
                <p className="text-sm font-medium text-slate-700">{t.subject}</p>
              </CardHeader>
              <CardContent className="flex-1">
                <p className="line-clamp-6 whitespace-pre-wrap text-sm text-muted-foreground">{t.body}</p>
              </CardContent>
              <CardFooter className="justify-between">
                <span className="text-xs text-muted-foreground">Modifié le {formatDate(t.updated_at)}</span>
                <div className="flex gap-1">
                  <TemplateDialog template={t} trigger={<Button variant="ghost" size="icon" title="Modifier"><Pencil /></Button>} />
                  <ConfirmButton variant="ghost" size="icon" title={`Supprimer « ${t.name} » ?`} description="Ce modèle sera définitivement supprimé." destructive confirmLabel="Supprimer" action={deleteTemplate.bind(null, t.id)}>
                    <Trash2 />
                  </ConfirmButton>
                </div>
              </CardFooter>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
