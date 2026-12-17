import Image from "next/image";
import Link from "next/link";
import { ImageOff, Search, Sparkles, Tag } from "lucide-react";
import { NoShop } from "@/components/app/no-shop";
import { PageHeader } from "@/components/app/page-header";
import { SyncButton } from "@/components/app/sync-button";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input, NativeSelect } from "@/components/ui/input";
import { EmptyState } from "@/components/ui/misc";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { getSessionContext } from "@/lib/session";
import type { Product } from "@/lib/types";
import { formatMoney, formatNumber } from "@/lib/utils";

export const metadata = { title: "Produits" };

const PAGE_SIZE = 25;
const STATUS_LABEL: Record<string, { label: string; variant: "success" | "neutral" | "warning" }> = {
  active: { label: "Actif", variant: "success" },
  draft: { label: "Brouillon", variant: "neutral" },
  archived: { label: "Archivé", variant: "warning" },
  unlisted: { label: "Non répertorié", variant: "neutral" },
};

export default async function ProductsPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const ctx = await getSessionContext();
  if (!ctx.shop) {
    return (
      <>
        <PageHeader title="Produits" description="Optimisez vos fiches produits avec l'IA." />
        <NoShop />
      </>
    );
  }
  const shop = ctx.shop;
  const q = (sp.q ?? "").trim().slice(0, 100);
  const status = ["active", "draft", "archived"].includes(sp.statut ?? "") ? sp.statut! : "";
  const seo = sp.seo === "manquant" ? "manquant" : "";
  const page = Math.max(1, Number(sp.page) || 1);

  let query = ctx.supabase
    .from("products")
    .select("id, shopify_id, title, status, vendor, product_type, image_url, price_min, price_max, total_inventory, tracks_inventory, seo_title, seo_description", { count: "exact" })
    .eq("shop_id", shop.id);
  if (q) query = query.ilike("title", `%${q.replace(/[%_\\]/g, (c) => `\\${c}`)}%`);
  if (status) query = query.eq("status", status);
  if (seo) query = query.or("seo_title.is.null,seo_description.is.null");
  const { data, count } = await query.order("title", { ascending: true }).range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
  const products = (data ?? []) as Pick<Product, "id" | "shopify_id" | "title" | "status" | "vendor" | "product_type" | "image_url" | "price_min" | "price_max" | "total_inventory" | "tracks_inventory" | "seo_title" | "seo_description">[];
  const total = count ?? 0;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const href = (p: number) => {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (status) params.set("statut", status);
    if (seo) params.set("seo", seo);
    params.set("page", String(p));
    return `/app/produits?${params.toString()}`;
  };

  return (
    <>
      <PageHeader
        title="Produits"
        description={`${formatNumber(total)} produit${total > 1 ? "s" : ""} synchronisé${total > 1 ? "s" : ""} depuis ${shop.name ?? shop.shop_domain}`}
        actions={shop.status === "active" ? <SyncButton shopId={shop.id} size="sm" /> : undefined}
      />

      <Card>
        <form className="flex flex-col gap-3 border-b border-border p-4 sm:flex-row" role="search">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input name="q" defaultValue={q} placeholder="Rechercher un produit…" className="pl-9" aria-label="Rechercher un produit" />
          </div>
          <NativeSelect name="statut" defaultValue={status} className="sm:w-44" aria-label="Statut">
            <option value="">Tous les statuts</option>
            <option value="active">Actifs</option>
            <option value="draft">Brouillons</option>
            <option value="archived">Archivés</option>
          </NativeSelect>
          <NativeSelect name="seo" defaultValue={seo} className="sm:w-48" aria-label="SEO">
            <option value="">Tout le SEO</option>
            <option value="manquant">SEO incomplet</option>
          </NativeSelect>
          <Button type="submit" variant="secondary">
            Filtrer
          </Button>
        </form>

        {products.length === 0 ? (
          <EmptyState
            icon={Tag}
            title={q || status || seo ? "Aucun produit ne correspond" : "Aucun produit synchronisé"}
            description={q || status || seo ? "Modifiez vos filtres de recherche." : "Lancez une synchronisation pour importer votre catalogue Shopify."}
          />
        ) : (
          <Table>
            <THead>
              <TR>
                <TH>Produit</TH>
                <TH className="hidden md:table-cell">Statut</TH>
                <TH className="hidden text-right sm:table-cell">Prix</TH>
                <TH className="hidden text-right lg:table-cell">Stock</TH>
                <TH className="hidden lg:table-cell">SEO</TH>
                <TH className="text-right">
                  <span className="sr-only">Actions</span>
                </TH>
              </TR>
            </THead>
            <TBody>
              {products.map((p) => {
                const st = STATUS_LABEL[p.status] ?? { label: p.status, variant: "neutral" as const };
                const seoOk = Boolean(p.seo_title && p.seo_description);
                return (
                  <TR key={p.id}>
                    <TD>
                      <Link href={`/app/produits/${p.id}`} className="flex items-center gap-3">
                        <div className="relative size-10 shrink-0 overflow-hidden rounded-lg border border-border bg-muted">
                          {p.image_url ? (
                            <Image src={p.image_url} alt="" fill sizes="40px" className="object-cover" />
                          ) : (
                            <ImageOff className="absolute left-1/2 top-1/2 size-4 -translate-x-1/2 -translate-y-1/2 text-slate-400" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="max-w-[280px] truncate font-medium hover:text-primary">{p.title}</p>
                          <p className="truncate text-xs text-muted-foreground">{[p.vendor, p.product_type].filter(Boolean).join(" · ") || "—"}</p>
                        </div>
                      </Link>
                    </TD>
                    <TD className="hidden md:table-cell">
                      <Badge variant={st.variant}>{st.label}</Badge>
                    </TD>
                    <TD className="hidden text-right tabular-nums sm:table-cell">
                      {p.price_min === null ? "—" : p.price_max && p.price_max !== p.price_min ? `${formatMoney(p.price_min, shop.currency)} – ${formatMoney(p.price_max, shop.currency)}` : formatMoney(p.price_min, shop.currency)}
                    </TD>
                    <TD className="hidden text-right tabular-nums lg:table-cell">{p.tracks_inventory ? formatNumber(p.total_inventory) : <span className="text-muted-foreground">Non suivi</span>}</TD>
                    <TD className="hidden lg:table-cell">{seoOk ? <Badge variant="success">Complet</Badge> : <Badge variant="warning">Incomplet</Badge>}</TD>
                    <TD className="text-right">
                      <Button asChild variant="ghost" size="sm">
                        <Link href={`/app/produits/${p.id}`}>
                          <Sparkles className="text-primary" /> <span className="hidden sm:inline">Optimiser</span>
                        </Link>
                      </Button>
                    </TD>
                  </TR>
                );
              })}
            </TBody>
          </Table>
        )}
        {pages > 1 && (
          <div className="flex items-center justify-between border-t border-border px-4 py-3 text-sm">
            <p className="text-muted-foreground">
              Page {page} sur {pages}
            </p>
            <div className="flex gap-2">
              {page > 1 && (
                <Button asChild variant="secondary" size="sm">
                  <Link href={href(page - 1)}>Précédent</Link>
                </Button>
              )}
              {page < pages && (
                <Button asChild variant="secondary" size="sm">
                  <Link href={href(page + 1)}>Suivant</Link>
                </Button>
              )}
            </div>
          </div>
        )}
      </Card>
    </>
  );
}
