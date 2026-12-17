import { Logo } from "@/components/logo";

export const metadata = { title: "Configuration requise" };

export default function ConfigurationPage() {
  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="max-w-lg rounded-2xl border border-border bg-white p-8 shadow-card">
        <Logo />
        <h1 className="mt-6 text-xl font-semibold">Configuration requise</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Supabase n&apos;est pas encore configuré. Renseignez <code className="rounded bg-muted px-1">NEXT_PUBLIC_SUPABASE_URL</code> et <code className="rounded bg-muted px-1">NEXT_PUBLIC_SUPABASE_ANON_KEY</code>, puis redémarrez l&apos;application. Le détail des variables se trouve dans <code className="rounded bg-muted px-1">.env.example</code> et la documentation d&apos;installation.
        </p>
      </div>
    </div>
  );
}
