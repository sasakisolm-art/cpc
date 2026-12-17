"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useTransition } from "react";
import {
  BarChart3,
  Building2,
  ChevronsUpDown,
  CreditCard,
  FileText,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquareText,
  Plug,
  Settings,
  Users,
  X,
  Zap,
} from "lucide-react";
import { Logo } from "@/components/logo";
import { cn, initials } from "@/lib/utils";
import { signOut } from "@/actions/auth";
import { switchOrganization } from "@/actions/settings";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

export const NAV = [
  { href: "/app", label: "Tableau de bord", icon: LayoutDashboard },
  { href: "/app/clients", label: "Mes clients", icon: Users },
  { href: "/app/devis", label: "Mes devis", icon: FileText },
  { href: "/app/relances", label: "Relances automatiques", icon: Zap },
  { href: "/app/historique", label: "Historique", icon: History },
  { href: "/app/modeles", label: "Modèles de messages", icon: MessageSquareText },
  { href: "/app/statistiques", label: "Statistiques", icon: BarChart3 },
  { href: "/app/integrations", label: "Intégrations", icon: Plug },
  { href: "/app/parametres", label: "Paramètres", icon: Settings },
  { href: "/app/abonnement", label: "Abonnement", icon: CreditCard },
];

interface Props {
  user: { fullName: string; email: string | null };
  org: { id: string; name: string };
  organizations: { id: string; name: string }[];
  planLabel: string;
}

function NavLinks({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <nav className="flex flex-col gap-0.5">
      {NAV.map(({ href, label, icon: Icon }) => {
        const active = href === "/app" ? pathname === "/app" : pathname.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            onClick={onNavigate}
            className={cn(
              "flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors",
              active ? "bg-white/10 text-white font-medium" : "text-slate-400 hover:bg-white/5 hover:text-slate-100",
            )}
          >
            <Icon className={cn("size-4", active && "text-indigo-300")} />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

function Footer({ user, org, organizations, planLabel }: Props) {
  const [pending, start] = useTransition();
  return (
    <div className="border-t border-white/10 pt-3 flex flex-col gap-2">
      <DropdownMenu>
        <DropdownMenuTrigger className="flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left hover:bg-white/5 cursor-pointer outline-none">
          <span className="grid size-8 place-items-center rounded-md bg-slate-700 text-slate-200">
            <Building2 className="size-4" />
          </span>
          <span className="flex-1 min-w-0">
            <span className="block truncate text-sm font-medium text-white">{org.name}</span>
            <span className="block text-xs text-slate-400">{planLabel}</span>
          </span>
          {organizations.length > 1 && <ChevronsUpDown className="size-4 text-slate-500" />}
        </DropdownMenuTrigger>
        {organizations.length > 1 && (
          <DropdownMenuContent align="start" className="w-56">
            <DropdownMenuLabel>Changer d&apos;entreprise</DropdownMenuLabel>
            {organizations.map((o) => (
              <DropdownMenuItem key={o.id} disabled={o.id === org.id || pending} onSelect={() => start(() => switchOrganization(o.id))}>
                <Building2 /> {o.name}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        )}
      </DropdownMenu>
      <div className="flex items-center gap-2 px-2">
        <span className="grid size-8 place-items-center rounded-full bg-primary text-xs font-semibold text-white">{initials(user.fullName || user.email || "?")}</span>
        <span className="flex-1 min-w-0">
          <span className="block truncate text-sm text-slate-200">{user.fullName}</span>
          <span className="block truncate text-xs text-slate-500">{user.email}</span>
        </span>
        <form action={signOut}>
          <button type="submit" title="Se déconnecter" className="rounded-md p-2 text-slate-400 hover:bg-white/10 hover:text-white cursor-pointer">
            <LogOut className="size-4" />
            <span className="sr-only">Se déconnecter</span>
          </button>
        </form>
      </div>
    </div>
  );
}

export function Sidebar(props: Props) {
  const [open, setOpen] = useState(false);
  return (
    <>
      {/* Barre mobile */}
      <div className="lg:hidden sticky top-0 z-40 flex h-14 items-center justify-between bg-sidebar px-4">
        <Logo dark href="/app" />
        <button onClick={() => setOpen(true)} className="rounded-md p-2 text-slate-300 hover:bg-white/10" aria-label="Ouvrir le menu">
          <Menu className="size-5" />
        </button>
      </div>
      {open && <div className="lg:hidden fixed inset-0 z-40 bg-slate-950/50" onClick={() => setOpen(false)} />}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex w-64 flex-col gap-6 bg-sidebar p-4 transition-transform lg:translate-x-0",
          open ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <div className="flex items-center justify-between px-2 pt-1">
          <Logo dark href="/app" />
          <button onClick={() => setOpen(false)} className="lg:hidden rounded-md p-1 text-slate-400 hover:bg-white/10" aria-label="Fermer le menu">
            <X className="size-5" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto">
          <NavLinks onNavigate={() => setOpen(false)} />
        </div>
        <Footer {...props} />
      </aside>
    </>
  );
}
