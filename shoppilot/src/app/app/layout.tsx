import Link from "next/link";
import { redirect } from "next/navigation";
import { MobileNav, Sidebar } from "@/components/app/sidebar";
import { GlobalSearch, Notifications, ShopSwitcher, UserMenu } from "@/components/app/topbar";
import { Logo } from "@/components/logo";
import { planLabel } from "@/lib/plans";
import { getSessionContext } from "@/lib/session";
import { cn } from "@/lib/utils";

// Pages liées à la session de l'utilisateur : jamais pré-rendues.
export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const ctx = await getSessionContext();
  if (!ctx.user.onboarded) redirect("/onboarding");

  const { data: notifications } = await ctx.supabase
    .from("activity_log")
    .select("id, summary, created_at, action")
    .eq("workspace_id", ctx.workspace.id)
    .order("created_at", { ascending: false })
    .limit(8);

  const trialDays = ctx.entitlements.plan === "trial" ? Math.max(0, Math.ceil((new Date(ctx.workspace.trial_ends_at).getTime() - Date.now()) / 86_400_000)) : null;

  const footer = (
    <Link href="/app/abonnement" className="block rounded-lg bg-white/[0.04] px-3 py-2.5 transition-colors hover:bg-white/[0.07]">
      <p className="text-xs font-medium text-white">{planLabel(ctx.entitlements.plan)}</p>
      <p className={cn("mt-0.5 text-[11px]", ctx.entitlements.active ? "text-slate-400" : "text-amber-400")}>
        {trialDays !== null ? (ctx.entitlements.active ? `${trialDays} jour${trialDays > 1 ? "s" : ""} d'essai restant${trialDays > 1 ? "s" : ""}` : "Essai terminé") : ctx.workspace.name}
      </p>
    </Link>
  );

  return (
    <div className="min-h-screen">
      <Sidebar footer={footer} />
      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 border-b border-border bg-background/85 backdrop-blur-md">
          <div className="flex h-16 items-center gap-2 px-3 sm:gap-3 sm:px-6 lg:px-8">
            <MobileNav footer={footer} />
            <Link href="/app" className="hidden sm:inline-flex lg:hidden" aria-label="Accueil">
              <Logo />
            </Link>
            <ShopSwitcher shops={ctx.shops.map((s) => ({ id: s.id, name: s.name ?? s.shop_domain, domain: s.shop_domain, status: s.status }))} activeId={ctx.shop?.id ?? null} />
            <div className="hidden flex-1 justify-center md:flex">
              <GlobalSearch />
            </div>
            <div className="ml-auto flex shrink-0 items-center gap-0.5 sm:gap-1 md:ml-0">
              <div className="md:hidden">
                <GlobalSearch />
              </div>
              <Notifications items={notifications ?? []} />
              <UserMenu name={ctx.user.fullName} email={ctx.user.email} />
            </div>
          </div>
        </header>
        <main className="mx-auto w-full max-w-7xl animate-fade-in px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</main>
      </div>
    </div>
  );
}
