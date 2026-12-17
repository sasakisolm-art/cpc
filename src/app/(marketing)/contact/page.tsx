import { ContactForm } from "./form";

export const metadata = { title: "Contact" };

export default function ContactPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
      <h1 className="text-4xl font-semibold tracking-tight">Contact</h1>
      <p className="mt-3 text-slate-600">Une question sur Relance Pro, une démonstration, un besoin particulier ? Écrivez-nous.</p>
      <div className="mt-10 rounded-2xl border border-border bg-white p-6 shadow-sm">
        <ContactForm />
      </div>
    </div>
  );
}
