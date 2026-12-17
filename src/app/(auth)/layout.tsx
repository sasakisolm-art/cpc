import { Logo } from "@/components/logo";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-8 px-4 py-12">
      <Logo />
      <div className="w-full max-w-md rounded-2xl border border-border bg-white p-8 shadow-sm">{children}</div>
      <p className="text-xs text-muted-foreground">© {new Date().getFullYear()} Relance Pro · Données hébergées dans l&apos;Union européenne</p>
    </div>
  );
}
