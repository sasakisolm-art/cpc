import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap ring-1 ring-inset", {
  variants: {
    variant: {
      default: "bg-primary-soft text-primary ring-primary/15",
      neutral: "bg-muted text-slate-600 ring-slate-200",
      success: "bg-success-soft text-green-700 ring-green-600/15",
      warning: "bg-warning-soft text-amber-700 ring-amber-500/20",
      danger: "bg-danger-soft text-red-700 ring-red-500/15",
      dark: "bg-foreground text-white ring-foreground",
    },
  },
  defaultVariants: { variant: "default" },
});

export type BadgeVariant = NonNullable<VariantProps<typeof badgeVariants>["variant"]>;

export function Badge({ className, variant, ...props }: React.HTMLAttributes<HTMLSpanElement> & VariantProps<typeof badgeVariants>) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
