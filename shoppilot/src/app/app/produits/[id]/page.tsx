import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ExternalLink, ImageOff } from "lucide-react";
import { getQuotaUsage } from "@/actions/products";
import { ProductStudio, type PastGeneration } from "@/components/app/product-studio";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { serverConfig } from "@/lib/env";
import { getSessionContext, isAdmin } from "@/lib/session";
import type { Product } from "@/lib/types";
import { formatDateTime, formatMoney, formatNumber, stripHtml } from "@/lib/utils";

export const metadata = { title: "Optimiser un produit" };

export default async function ProductDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const ctx = await getSessionContext();

  const { data } = await ctx.supabase.from("products").select("*").eq("id", id).eq("workspace_id", ctx.workspace.id).maybeSingle();
  if (!data) notFound();
  const product = data as Product;
  const shop = ctx.shops.find((s) => s.id === product.shop_id);

  const [{ data: variants }, { data: gens }, quota] = await Promise.all([
    ctx.supabase.from("product_variants").select("id, title, sku, price, inventory_quantity, tracks_inventory").eq("product_id", product.id).order("title"),
    ctx.supabase.from("ai_generations").select("id, tone, language, status, created_at, output").eq("product_id", product.id).neq("status", "discarded").order("created_at", { ascending: false }).limit(10),
    getQuotaUsage(),
  ]);
  const description = stripHtml(product.description_html);
  const currency = shop?.currency ?? "EUR";

  return (
    <>
      <Link href="/app/produits" className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> Produits
      </Link>
      <div className="mb-6 flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">{product.title}</h1>
        <p className="text-sm text-muted-foreground">
          {[product.vendor, product.product_type].filter(Boolean).join(" · ")}
          {product.shopify_updated_at && ` · modifié sur Shopify le ${formatDateTime(product.shopify_updated_at)}`}
        </p>
      </div>

      <div className="grid gap-6 xl:grid-cols-5">
        <div className="space-y-6 xl:col-span-2">
          <Card className="overflow-hidden">
            <div className="relative aspect-[4/3] bg-muted">
              {product.image_url ? (
                <Image src={product.image_url} alt={product.title} fill sizes="(min-width: 1280px) 40vw, 100vw" className="object-cover" />
              ) : (
                <div className="flex h-full items-center justify-center text-slate-400">
                  <ImageOff className="size-8" />
                </div>
              )}
            </div>
            <CardContent className="space-y-4 pt-5">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant={product.status === "active" ? "success" : "neutral"}>{product.status === "active" ? "Actif" : product.status === "draft" ? "Brouillon" : product.status}</Badge>
                {product.price_min !== null && <Badge variant="neutral">{formatMoney(product.price_min, currency)}{product.price_max && product.price_max !== product.price_min ? ` – ${formatMoney(product.price_max, currency)}` : ""}</Badge>}
                {product.tracks_inventory && <Badge variant="neutral">Stock : {formatNumber(product.total_inventory)}</Badge>}
                {shop && product.handle && (
                  <a href={`https://${shop.shop_domain}/products/${product.handle}`} target="_blank" rel="noreferrer" className="ml-auto inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline">
                    Voir en ligne <ExternalLink className="size-3" />
                  </a>
                )}
              </div>
              <div>
                <p className="mb-1 text-xs font-medium uppercase tracking-wide text-muted-foreground">Description actuelle</p>
                <p className="line-clamp-[10] whitespace-pre-line text-sm text-slate-600">{description || <em>Aucune description</em>}</p>
              </div>
              <div className="rounded-md border border-border p-3">
                <p className="mb-1 text-xs font-medium uppercase tracking-wide text-muted-foreground">Aperçu Google actuel</p>
                <p className="truncate text-sm text-[#1a0dab]">{product.seo_title || product.title}</p>
                <p className="line-clamp-2 text-xs text-slate-600">{product.seo_description || <em>Aucune meta description : Google choisira un extrait.</em>}</p>
              </div>
              {product.tags.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {product.tags.map((t) => (
                    <Badge key={t} variant="neutral">
                      {t}
                    </Badge>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
          {variants && variants.length > 1 && (
            <Card>
              <CardHeader>
                <CardTitle>Variantes ({variants.length})</CardTitle>
              </CardHeader>
              <Table>
                <THead>
                  <TR>
                    <TH>Variante</TH>
                    <TH className="text-right">Prix</TH>
                    <TH className="text-right">Stock</TH>
                  </TR>
                </THead>
                <TBody>
                  {variants.map((v) => (
                    <TR key={v.id}>
                      <TD>
                        <p className="font-medium">{v.title}</p>
                        {v.sku && <p className="text-xs text-muted-foreground">{v.sku}</p>}
                      </TD>
                      <TD className="text-right tabular-nums">{formatMoney(v.price, currency)}</TD>
                      <TD className="text-right tabular-nums">{v.tracks_inventory ? formatNumber(v.inventory_quantity) : "—"}</TD>
                    </TR>
                  ))}
                </TBody>
              </Table>
            </Card>
          )}
        </div>
        <div className="xl:col-span-3">
          <ProductStudio
            productId={product.id}
            current={{ title: product.title, description, seoTitle: product.seo_title, seoDescription: product.seo_description }}
            quota={{ ...quota, active: ctx.entitlements.active }}
            aiConfigured={serverConfig.ai}
            canPublish={isAdmin(ctx.role)}
            shopActive={shop?.status === "active"}
            history={(gens ?? []) as PastGeneration[]}
          />
        </div>
      </div>
    </>
  );
}
