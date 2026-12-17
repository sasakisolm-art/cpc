import { Mail } from "lucide-react";

export const metadata = { title: "Contact" };

export default function ContactPage() {
  const email = process.env.NEXT_PUBLIC_CONTACT_EMAIL;
  return (
    <div className="mx-auto max-w-2xl px-4 py-20 text-center sm:px-6">
      <span className="mx-auto flex size-12 items-center justify-center rounded-xl bg-primary-soft">
        <Mail className="size-6 text-primary" />
      </span>
      <h1 className="mt-6 text-4xl font-semibold tracking-tight">Contact</h1>
      <p className="mt-4 text-muted-foreground">Une question sur ShopPilot AI, un besoin spécifique ou un problème technique ? Écrivez-nous, nous répondons sous 24 h ouvrées.</p>
      {email ? (
        <a href={`mailto:${email}`} className="mt-8 inline-flex h-11 items-center gap-2 rounded-lg bg-primary px-6 font-medium text-white shadow-sm transition-colors hover:bg-primary-hover">
          <Mail className="size-4" /> {email}
        </a>
      ) : (
        <p className="mt-8 rounded-lg border border-amber-200 bg-warning-soft/60 px-4 py-3 text-sm text-amber-900">Adresse de contact à configurer (variable NEXT_PUBLIC_CONTACT_EMAIL).</p>
      )}
    </div>
  );
}
