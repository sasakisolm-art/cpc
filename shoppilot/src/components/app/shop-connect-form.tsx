"use client";
import { useState } from "react";
import { ArrowRight, Store } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

/**
 * Formulaire de connexion : redirige vers /api/shopify/install, qui lance le
 * véritable flux OAuth Shopify (aucune connexion simulée).
 */
export function ShopConnectForm({ disabled, compact = false }: { disabled?: boolean; compact?: boolean }) {
  const [loading, setLoading] = useState(false);
  return (
    <form action="/api/shopify/install" method="get" onSubmit={() => setLoading(true)} className="space-y-2">
      {!compact && <Label htmlFor="shop">Adresse de votre boutique Shopify</Label>}
      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Store className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input id="shop" name="shop" required placeholder="ma-boutique.myshopify.com" className="h-10 pl-9" autoComplete="off" spellCheck={false} disabled={disabled} />
        </div>
        <Button type="submit" size="lg" className="h-10" loading={loading} disabled={disabled}>
          Connecter ma boutique <ArrowRight />
        </Button>
      </div>
      <p className="text-xs text-muted-foreground">Vous serez redirigé vers Shopify pour autoriser l'accès. Aucun mot de passe n'est partagé avec ShopPilot.</p>
    </form>
  );
}
