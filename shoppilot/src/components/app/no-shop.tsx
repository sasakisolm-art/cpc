import { Store } from "lucide-react";
import { ShopConnectForm } from "@/components/app/shop-connect-form";
import { Card } from "@/components/ui/card";

export function NoShop({ title = "Connectez votre boutique Shopify", description }: { title?: string; description?: string }) {
  return (
    <Card className="mx-auto max-w-2xl p-8 sm:p-10">
      <div className="mb-6 flex size-12 items-center justify-center rounded-xl bg-[#95BF47]/15">
        <Store className="size-6 text-[#5E8E3E]" />
      </div>
      <h2 className="text-xl font-semibold tracking-tight">{title}</h2>
      <p className="mb-6 mt-1.5 text-sm text-muted-foreground">
        {description ?? "ShopPilot analyse uniquement les données réelles de votre boutique. Connectez-la pour afficher vos ventes, vos produits et vos stocks."}
      </p>
      <ShopConnectForm />
    </Card>
  );
}
