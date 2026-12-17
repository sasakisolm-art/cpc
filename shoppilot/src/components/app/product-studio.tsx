"use client";
import { useState, useTransition } from "react";
import { ArrowLeftRight, Check, History, Save, Send, Sparkles, Wand2 } from "lucide-react";
import { toast } from "sonner";
import { generateProductContent, publishGeneration, saveGeneration } from "@/actions/products";
import { LANGUAGES, TONES, type ProductContent } from "@/lib/ai/product-content";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input, NativeSelect, Textarea } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert } from "@/components/ui/misc";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn, formatDateTime } from "@/lib/utils";

export interface CurrentProduct {
  title: string;
  description: string;
  seoTitle: string | null;
  seoDescription: string | null;
}

export interface PastGeneration {
  id: string;
  tone: string;
  language: string;
  status: string;
  created_at: string;
  output: ProductContent;
}

const lines = (s: string) =>
  s
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

function Counter({ value, max }: { value: string; max: number }) {
  return <span className={cn("text-xs tabular-nums", value.length > max ? "font-medium text-danger" : "text-muted-foreground")}>{value.length}/{max}</span>;
}

function ListField({ label, value, onChange, hint }: { label: string; value: string[]; onChange: (v: string[]) => void; hint: string }) {
  const [text, setText] = useState(value.join("\n"));
  return (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      <Textarea
        value={text}
        rows={Math.min(8, Math.max(3, value.length + 1))}
        onChange={(e) => {
          setText(e.target.value);
          onChange(lines(e.target.value));
        }}
      />
      <p className="text-xs text-muted-foreground">{hint}</p>
    </div>
  );
}

export function ProductStudio({
  productId,
  current,
  quota,
  aiConfigured,
  canPublish,
  shopActive,
  history,
}: {
  productId: string;
  current: CurrentProduct;
  quota: { used: number; limit: number; active: boolean };
  aiConfigured: boolean;
  canPublish: boolean;
  shopActive: boolean;
  history: PastGeneration[];
}) {
  const [tone, setTone] = useState<string>(TONES[1].id);
  const [language, setLanguage] = useState<string>("fr");
  const [generation, setGeneration] = useState<{ id: string; content: ProductContent; status: string } | null>(
    history[0] && history[0].status !== "published" ? { id: history[0].id, content: history[0].output, status: history[0].status } : null,
  );
  const [editorKey, setEditorKey] = useState(0);
  const [remaining, setRemaining] = useState(Math.max(0, quota.limit - quota.used));
  const [generating, startGenerate] = useTransition();
  const [saving, startSave] = useTransition();
  const [publishing, startPublish] = useTransition();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [fields, setFields] = useState({ title: true, description: true, seo: true });
  const [dirty, setDirty] = useState(false);

  const content = generation?.content;
  const update = (patch: Partial<ProductContent>) => {
    if (!generation) return;
    setGeneration({ ...generation, content: { ...generation.content, ...patch } });
    setDirty(true);
  };

  const generate = () =>
    startGenerate(async () => {
      const r = await generateProductContent({ productId, tone, language });
      if (!r.ok) {
        toast.error(r.error);
        return;
      }
      setGeneration({ id: r.data!.id, content: r.data!.content, status: "draft" });
      setRemaining(r.data!.remaining);
      setEditorKey((k) => k + 1);
      setDirty(false);
      toast.success("Proposition générée. Relisez-la avant de l'enregistrer ou de la publier.");
    });

  const save = () =>
    generation &&
    startSave(async () => {
      const r = await saveGeneration({ generationId: generation.id, content: generation.content });
      if (r.ok) {
        toast.success(r.message);
        setGeneration({ ...generation, status: "saved" });
        setDirty(false);
      } else toast.error(r.error);
    });

  const publish = () =>
    generation &&
    startPublish(async () => {
      const r = await publishGeneration({ generationId: generation.id, content: generation.content, fields, confirmed: true });
      if (r.ok) {
        toast.success(r.message);
        setGeneration({ ...generation, status: "published" });
        setConfirmOpen(false);
        setDirty(false);
      } else toast.error(r.error);
    });

  const overLimit = content ? content.meta_title.length > 70 || content.meta_description.length > 160 || content.title.length > 255 : false;
  const generateDisabledReason = !aiConfigured
    ? "Le service d'IA n'est pas configuré sur ce serveur (clé d'API manquante)."
    : !quota.active
      ? "Votre période d'essai est terminée."
      : remaining <= 0
        ? `Quota mensuel atteint (${quota.limit} générations).`
        : null;

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="flex size-7 items-center justify-center rounded-lg bg-gradient-to-br from-[#7B74FF] to-[#4F46E5]">
              <Sparkles className="size-3.5 text-white" />
            </span>
            <CardTitle>Générer avec l'IA</CardTitle>
          </div>
          <Badge variant={remaining > 0 ? "neutral" : "warning"}>
            {remaining}/{quota.limit} ce mois-ci
          </Badge>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="tone">Tonalité</Label>
              <NativeSelect id="tone" value={tone} onChange={(e) => setTone(e.target.value)}>
                {TONES.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.label}
                  </option>
                ))}
              </NativeSelect>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="language">Langue (traduction)</Label>
              <NativeSelect id="language" value={language} onChange={(e) => setLanguage(e.target.value)}>
                {LANGUAGES.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.label}
                  </option>
                ))}
              </NativeSelect>
            </div>
          </div>
          {generateDisabledReason && <Alert variant="warning">{generateDisabledReason}</Alert>}
          <Button onClick={generate} loading={generating} disabled={Boolean(generateDisabledReason)} className="w-full sm:w-auto">
            {!generating && <Wand2 />}
            {generating ? "Rédaction en cours…" : generation ? "Générer une nouvelle proposition" : "Générer avec l'IA"}
          </Button>
          <p className="text-xs text-muted-foreground">L'IA s'appuie uniquement sur les informations existantes du produit et n'invente aucune caractéristique. Rien n'est publié sans votre validation.</p>
        </CardContent>
      </Card>

      {content && generation && (
        <Card>
          <Tabs defaultValue="edit">
            <CardHeader className="flex-row flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <CardTitle>Proposition</CardTitle>
                {generation.status === "published" ? (
                  <Badge variant="success">
                    <Check className="size-3" /> Publiée
                  </Badge>
                ) : generation.status === "saved" && !dirty ? (
                  <Badge variant="default">Enregistrée</Badge>
                ) : (
                  <Badge variant="neutral">Brouillon</Badge>
                )}
              </div>
              <TabsList>
                <TabsTrigger value="edit">Éditer</TabsTrigger>
                <TabsTrigger value="compare">
                  <ArrowLeftRight className="mr-1 size-3.5" /> Avant / après
                </TabsTrigger>
              </TabsList>
            </CardHeader>
            <CardContent>
              <TabsContent value="edit" className="mt-0 space-y-4" key={editorKey}>
                <div className="space-y-1.5">
                  <div className="flex justify-between">
                    <Label htmlFor="g-title">Titre optimisé</Label>
                    <Counter value={content.title} max={255} />
                  </div>
                  <Input id="g-title" value={content.title} onChange={(e) => update({ title: e.target.value })} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="g-short">Description courte</Label>
                  <Textarea id="g-short" rows={2} value={content.short_description} onChange={(e) => update({ short_description: e.target.value })} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="g-desc">Description commerciale</Label>
                  <Textarea id="g-desc" rows={8} value={content.description} onChange={(e) => update({ description: e.target.value })} />
                </div>
                <div className="grid gap-4 md:grid-cols-2">
                  <ListField label="Arguments de vente" value={content.selling_points} onChange={(v) => update({ selling_points: v })} hint="Un argument par ligne. Non publiés : à réutiliser dans vos campagnes." />
                  <ListField label="Avantages" value={content.benefits} onChange={(v) => update({ benefits: v })} hint="Un avantage par ligne. Publiés dans la description." />
                </div>
                <ListField label="Caractéristiques" value={content.features} onChange={(v) => update({ features: v })} hint="Une caractéristique par ligne. Publiées dans la description. Vérifiez leur exactitude." />
                <div className="rounded-lg border border-border bg-slate-50/60 p-4">
                  <p className="mb-3 text-sm font-medium">Référencement (SEO)</p>
                  <div className="space-y-3">
                    <div className="space-y-1.5">
                      <div className="flex justify-between">
                        <Label htmlFor="g-mt">Meta title</Label>
                        <Counter value={content.meta_title} max={70} />
                      </div>
                      <Input id="g-mt" value={content.meta_title} onChange={(e) => update({ meta_title: e.target.value })} />
                    </div>
                    <div className="space-y-1.5">
                      <div className="flex justify-between">
                        <Label htmlFor="g-md">Meta description</Label>
                        <Counter value={content.meta_description} max={160} />
                      </div>
                      <Textarea id="g-md" rows={2} value={content.meta_description} onChange={(e) => update({ meta_description: e.target.value })} />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Mots-clés suggérés</Label>
                      <div className="flex flex-wrap gap-1.5">
                        {content.keywords.map((k) => (
                          <Badge key={k} variant="neutral">
                            {k}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </TabsContent>
              <TabsContent value="compare" className="mt-0">
                <div className="grid gap-4 md:grid-cols-2">
                  {[
                    { label: "Actuellement sur Shopify", title: current.title, desc: current.description, mt: current.seoTitle, md: current.seoDescription, tone: "bg-slate-50" },
                    { label: "Proposition", title: content.title, desc: content.description, mt: content.meta_title, md: content.meta_description, tone: "bg-primary-soft/50" },
                  ].map((col) => (
                    <div key={col.label} className={cn("rounded-lg border border-border p-4", col.tone)}>
                      <p className="mb-3 text-xs font-medium uppercase tracking-wide text-muted-foreground">{col.label}</p>
                      <p className="font-semibold">{col.title}</p>
                      <p className="mt-2 line-clamp-[12] whitespace-pre-line text-sm text-slate-600">{col.desc || <em>Aucune description</em>}</p>
                      <div className="mt-4 rounded-md border border-border bg-white p-3">
                        <p className="truncate text-sm text-[#1a0dab]">{col.mt || <em className="text-muted-foreground">Aucun meta title</em>}</p>
                        <p className="mt-0.5 line-clamp-2 text-xs text-slate-600">{col.md || <em>Aucune meta description</em>}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </TabsContent>
            </CardContent>
            <div className="flex flex-col-reverse gap-2 border-t border-border px-5 py-4 sm:flex-row sm:justify-end">
              <Button variant="secondary" onClick={save} loading={saving} disabled={generation.status === "published" || overLimit}>
                {!saving && <Save />} Enregistrer
              </Button>
              <Button onClick={() => setConfirmOpen(true)} disabled={!canPublish || !shopActive || overLimit || generation.status === "published"}>
                <Send /> Publier sur Shopify
              </Button>
            </div>
            {(!canPublish || !shopActive) && (
              <p className="px-5 pb-4 text-right text-xs text-muted-foreground">
                {!shopActive ? "Reconnectez la boutique pour publier." : "Seuls les administrateurs peuvent publier sur Shopify."}
              </p>
            )}
          </Tabs>
        </Card>
      )}

      {history.length > 0 && (
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <History className="size-4 text-muted-foreground" />
              <CardTitle>Générations précédentes</CardTitle>
            </div>
          </CardHeader>
          <ul className="divide-y divide-border border-t border-border">
            {history.map((h) => (
              <li key={h.id} className="flex items-center justify-between gap-3 px-5 py-3 text-sm">
                <div className="min-w-0">
                  <p className="truncate font-medium">{h.output.title}</p>
                  <p className="text-xs text-muted-foreground">
                    {formatDateTime(h.created_at)} · {TONES.find((t) => t.id === h.tone)?.label ?? h.tone} · {LANGUAGES.find((l) => l.id === h.language)?.label ?? h.language}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  {h.status === "published" && <Badge variant="success">Publiée</Badge>}
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setGeneration({ id: h.id, content: h.output, status: h.status });
                      setEditorKey((k) => k + 1);
                      setDirty(false);
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                  >
                    Ouvrir
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Publier sur Shopify ?</DialogTitle>
            <DialogDescription>Les éléments cochés remplaceront le contenu actuel de la fiche sur votre boutique en ligne. Cette action est visible immédiatement par vos clients.</DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            {(
              [
                ["title", "Titre", content?.title],
                ["description", "Description (avec avantages et caractéristiques)", `${content?.description.slice(0, 90) ?? ""}…`],
                ["seo", "Meta title et meta description", content?.meta_title],
              ] as const
            ).map(([key, label, preview]) => (
              <label key={key} className="flex cursor-pointer items-start gap-3 rounded-lg border border-border p-3 transition-colors hover:bg-muted/50">
                <input type="checkbox" className="mt-0.5 size-4 accent-[#635BFF]" checked={fields[key]} onChange={(e) => setFields((f) => ({ ...f, [key]: e.target.checked }))} />
                <span className="min-w-0">
                  <span className="block text-sm font-medium">{label}</span>
                  <span className="block truncate text-xs text-muted-foreground">{preview}</span>
                </span>
              </label>
            ))}
          </div>
          <Alert variant="info">L'ancien contenu (titre, description, SEO) est conservé dans l'historique de ShopPilot.</Alert>
          <DialogFooter>
            <Button variant="secondary" onClick={() => setConfirmOpen(false)}>
              Annuler
            </Button>
            <Button onClick={publish} loading={publishing} disabled={!fields.title && !fields.description && !fields.seo}>
              Confirmer la publication
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
