import Link from "next/link";
import { cn } from "@/lib/utils";

export function Logo({ className, dark = false, href = "/" }: { className?: string; dark?: boolean; href?: string }) {
  return (
    <Link href={href} className={cn("flex items-center gap-2 font-semibold tracking-tight", dark ? "text-white" : "text-slate-900", className)}>
      <span className="grid size-8 place-items-center rounded-lg bg-primary text-white shadow-sm">
        <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M4 12a8 8 0 0 1 13.66-5.66L20 8.5" />
          <path d="M20 4v4.5h-4.5" />
          <path d="M9 12.5l2 2 4-4.5" />
        </svg>
      </span>
      <span>Relance Pro</span>
    </Link>
  );
}
