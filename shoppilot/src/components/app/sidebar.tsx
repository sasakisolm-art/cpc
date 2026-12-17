"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";
import { Logo } from "@/components/logo";
import { NAV_SECTIONS } from "@/components/app/nav";
import { cn } from "@/lib/utils";

function isActive(pathname: string, href: string) {
  return href === "/app" ? pathname === "/app" : pathname === href || pathname.startsWith(`${href}/`);
}

function NavLinks({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <nav className="flex flex-1 flex-col gap-6 overflow-y-auto px-3 py-4" aria-label="Navigation principale">
      {NAV_SECTIONS.map((section, i) => (
        <div key={i}>
          {section.title && <p className="mb-1.5 px-3 text-[11px] font-medium uppercase tracking-wider text-slate-500">{section.title}</p>}
          <ul className="space-y-0.5">
            {section.items.map((item) => {
              const active = isActive(pathname, item.href);
              const Icon = item.icon;
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={onNavigate}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "group flex items-center gap-3 rounded-lg px-3 py-2 text-[13.5px] font-medium transition-colors",
                      active ? "bg-white/[0.08] text-white" : "text-sidebar-foreground hover:bg-white/[0.04] hover:text-white",
                    )}
                  >
                    <Icon className={cn("size-[18px] shrink-0 transition-colors", active ? "text-[#a5a0ff]" : "text-slate-500 group-hover:text-slate-300")} />
                    <span className="truncate">{item.label}</span>
                    {item.planned && (
                      <span className="ml-auto size-1.5 shrink-0 rounded-full bg-slate-500" title="Bientôt disponible">
                        <span className="sr-only">(bientôt disponible)</span>
                      </span>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

export function Sidebar({ footer }: { footer?: React.ReactNode }) {
  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-sidebar-border bg-sidebar lg:flex">
      <div className="flex h-16 items-center px-6">
        <Link href="/app" aria-label="ShopPilot AI — Vue d'ensemble">
          <Logo inverted />
        </Link>
      </div>
      <NavLinks />
      {footer && <div className="border-t border-sidebar-border p-3">{footer}</div>}
    </aside>
  );
}

export function MobileNav({ footer }: { footer?: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex size-9 items-center justify-center rounded-lg text-foreground hover:bg-muted lg:hidden"
        aria-label="Ouvrir le menu"
      >
        <Menu className="size-5" />
      </button>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <div className="absolute inset-0 bg-slate-950/50 backdrop-blur-[2px]" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 left-0 flex w-72 max-w-[85vw] animate-fade-in flex-col bg-sidebar shadow-2xl">
            <div className="flex h-16 items-center justify-between px-5">
              <Logo inverted />
              <button type="button" onClick={() => setOpen(false)} className="rounded-lg p-2 text-slate-400 hover:bg-white/5 hover:text-white" aria-label="Fermer le menu">
                <X className="size-5" />
              </button>
            </div>
            <NavLinks onNavigate={() => setOpen(false)} />
            {footer && <div className="border-t border-sidebar-border p-3">{footer}</div>}
          </div>
        </div>
      )}
    </>
  );
}
