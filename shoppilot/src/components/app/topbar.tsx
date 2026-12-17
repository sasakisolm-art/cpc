"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, useTransition } from "react";
import { Bell, Check, ChevronsUpDown, LogOut, Plus, Search, Settings, Store, User } from "lucide-react";
import { selectShop } from "@/actions/workspace";
import { signOut } from "@/actions/auth";
import { ALL_NAV_ITEMS } from "@/components/app/nav";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { cn, formatDateTime, initials } from "@/lib/utils";

export interface ShopOption {
  id: string;
  name: string;
  domain: string;
  status: string;
}

export function ShopSwitcher({ shops, activeId }: { shops: ShopOption[]; activeId: string | null }) {
  const [pending, start] = useTransition();
  const active = shops.find((s) => s.id === activeId);
  if (!shops.length) {
    return (
      <Link href="/app/integrations" className="inline-flex h-9 items-center gap-2 rounded-lg border border-dashed border-slate-300 px-3 text-sm font-medium text-muted-foreground transition-colors hover:border-primary hover:text-primary">
        <Plus className="size-4" />
        <span className="hidden sm:inline">Connecter une boutique</span>
      </Link>
    );
  }
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className={cn(
          "inline-flex h-9 max-w-[150px] cursor-pointer sm:max-w-[220px] items-center gap-2 rounded-lg border border-border bg-white px-2.5 text-sm font-medium shadow-card outline-none transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring/30",
          pending && "opacity-60",
        )}
        aria-label="Sélectionner une boutique"
      >
        <span className="flex size-5 shrink-0 items-center justify-center rounded bg-[#95BF47]/15 text-[#5E8E3E]">
          <Store className="size-3.5" />
        </span>
        <span className="truncate">{active?.name ?? "Boutique"}</span>
        <ChevronsUpDown className="ml-auto size-3.5 shrink-0 text-muted-foreground" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-64">
        <DropdownMenuLabel>Boutiques connectées</DropdownMenuLabel>
        {shops.map((s) => (
          <DropdownMenuItem key={s.id} onSelect={() => start(() => selectShop(s.id))}>
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium">{s.name}</p>
              <p className="truncate text-xs text-muted-foreground">{s.domain}</p>
            </div>
            {s.id === activeId && <Check className="text-primary" />}
          </DropdownMenuItem>
        ))}
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href="/app/integrations">
            <Plus /> Connecter une boutique
          </Link>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function GlobalSearch() {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const router = useRouter();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const pages = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return ALL_NAV_ITEMS.filter((i) => !needle || i.label.toLowerCase().includes(needle)).slice(0, 8);
  }, [q]);

  const go = (href: string) => {
    setOpen(false);
    setQ("");
    router.push(href);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Rechercher"
        className="group inline-flex size-9 cursor-pointer items-center justify-center gap-2 rounded-lg text-sm text-muted-foreground transition-colors hover:bg-muted md:h-9 md:w-full md:max-w-sm md:justify-start md:border md:border-border md:bg-white md:px-3 md:shadow-card md:hover:border-slate-300 md:hover:bg-white"
      >
        <Search className="size-[18px] md:size-4" />
        <span className="hidden md:inline">Rechercher un produit, une page…</span>
        <kbd className="ml-auto hidden rounded border border-border bg-muted px-1.5 py-px text-[10px] font-medium md:inline">Ctrl K</kbd>
      </button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="top-[20%] max-w-xl translate-y-0 gap-0 p-0">
          <DialogTitle className="sr-only">Recherche globale</DialogTitle>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (q.trim()) go(`/app/produits?q=${encodeURIComponent(q.trim())}`);
            }}
            className="flex items-center gap-3 border-b border-border px-4"
          >
            <Search className="size-4 text-muted-foreground" />
            <input
              autoFocus
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Rechercher…"
              className="h-12 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
              aria-label="Rechercher"
            />
          </form>
          <div className="max-h-80 overflow-y-auto p-2">
            {q.trim() && (
              <button type="button" onClick={() => go(`/app/produits?q=${encodeURIComponent(q.trim())}`)} className="flex w-full cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-left text-sm hover:bg-muted">
                <Search className="size-4 text-primary" />
                Rechercher « <span className="font-medium">{q.trim()}</span> » dans les produits
              </button>
            )}
            <p className="px-3 pb-1 pt-2 text-xs font-medium text-muted-foreground">Pages</p>
            {pages.map((p) => {
              const Icon = p.icon;
              return (
                <button key={p.href} type="button" onClick={() => go(p.href)} className="flex w-full cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-left text-sm hover:bg-muted">
                  <Icon className="size-4 text-muted-foreground" />
                  {p.label}
                </button>
              );
            })}
            {!pages.length && !q.trim() && <p className="px-3 py-6 text-center text-sm text-muted-foreground">Aucun résultat</p>}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

export interface NotificationItem {
  id: string;
  summary: string;
  created_at: string;
  action: string;
}

export function Notifications({ items }: { items: NotificationItem[] }) {
  const [seenAt, setSeenAt] = useState<string | null>(null);
  useEffect(() => setSeenAt(localStorage.getItem("sp_notif_seen")), []);
  const unread = items.filter((i) => !seenAt || i.created_at > seenAt).length;

  return (
    <DropdownMenu
      onOpenChange={(open) => {
        if (open && items[0]) {
          localStorage.setItem("sp_notif_seen", items[0].created_at);
          setSeenAt(items[0].created_at);
        }
      }}
    >
      <DropdownMenuTrigger className="relative inline-flex size-9 cursor-pointer items-center justify-center rounded-lg text-muted-foreground outline-none transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/30" aria-label={`Notifications${unread ? ` (${unread} non lues)` : ""}`}>
        <Bell className="size-[18px]" />
        {unread > 0 && <span className="absolute right-2 top-2 size-2 rounded-full bg-primary ring-2 ring-background" />}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80 p-0">
        <div className="flex items-center justify-between border-b border-border px-4 py-3">
          <p className="text-sm font-semibold">Notifications</p>
          <Link href="/app/historique" className="text-xs font-medium text-primary hover:underline">
            Tout voir
          </Link>
        </div>
        <div className="max-h-80 overflow-y-auto py-1">
          {items.length === 0 ? (
            <p className="px-4 py-8 text-center text-sm text-muted-foreground">Aucune activité pour le moment.</p>
          ) : (
            items.map((n) => (
              <div key={n.id} className="flex gap-3 px-4 py-2.5">
                <span className={cn("mt-1.5 size-1.5 shrink-0 rounded-full", n.action.includes("error") ? "bg-danger" : "bg-primary")} />
                <div className="min-w-0">
                  <p className="text-sm leading-snug">{n.summary}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">{formatDateTime(n.created_at)}</p>
                </div>
              </div>
            ))
          )}
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function UserMenu({ name, email }: { name: string; email: string | null }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="inline-flex size-9 cursor-pointer items-center justify-center rounded-full bg-gradient-to-br from-[#7B74FF] to-[#4F46E5] text-xs font-semibold text-white shadow-card outline-none ring-offset-2 focus-visible:ring-2 focus-visible:ring-ring/40" aria-label="Menu du profil">
        {initials(name || email || "?")}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        <div className="px-2 py-2">
          <p className="truncate text-sm font-medium">{name}</p>
          {email && <p className="truncate text-xs text-muted-foreground">{email}</p>}
        </div>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href="/app/parametres">
            <User /> Mon profil
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href="/app/parametres?onglet=preferences">
            <Settings /> Paramètres
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <form action={signOut}>
          <DropdownMenuItem asChild>
            <button type="submit" className="w-full text-danger">
              <LogOut /> Se déconnecter
            </button>
          </DropdownMenuItem>
        </form>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
