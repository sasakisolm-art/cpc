import * as React from "react";
import { cn } from "@/lib/utils";

export function Skeleton({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("animate-pulse rounded-md bg-slate-200/70", className)} {...props} />;
}

export function Separator({ className }: { className?: string }) {
  return <div role="separator" className={cn("h-px w-full bg-border", className)} />;
}

export function FieldError({ message }: { message?: string | string[] }) {
  if (!message) return null;
  const text = Array.isArray(message) ? message[0] : message;
  return <p className="text-xs text-danger mt-1">{text}</p>;
}

export function Alert({
  variant = "info",
  title,
  children,
  className,
}: {
  variant?: "info" | "warning" | "danger" | "success";
  title?: string;
  children?: React.ReactNode;
  className?: string;
}) {
  const styles = {
    info: "border-indigo-200 bg-primary-soft text-indigo-900",
    warning: "border-orange-200 bg-warning-soft/60 text-orange-900",
    danger: "border-red-200 bg-danger-soft/60 text-red-900",
    success: "border-green-200 bg-success-soft/60 text-green-900",
  }[variant];
  return (
    <div className={cn("rounded-lg border px-4 py-3 text-sm", styles, className)}>
      {title && <p className="font-medium">{title}</p>}
      {children && <div className={cn(title && "mt-1", "opacity-90")}>{children}</div>}
    </div>
  );
}
