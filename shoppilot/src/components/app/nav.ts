import {
  BarChart3,
  Bell,
  Boxes,
  CreditCard,
  History,
  LayoutDashboard,
  Lightbulb,
  Plug,
  Settings,
  ShoppingCart,
  Sparkles,
  Tag,
  Workflow,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  /** Module dont le développement est planifié (affiché honnêtement comme tel). */
  planned?: boolean;
}

export const NAV_SECTIONS: { title?: string; items: NavItem[] }[] = [
  {
    items: [
      { href: "/app", label: "Vue d'ensemble", icon: LayoutDashboard },
      { href: "/app/analytics", label: "Analytics", icon: BarChart3 },
      { href: "/app/produits", label: "Produits", icon: Tag },
      { href: "/app/assistant", label: "Assistant IA", icon: Sparkles, planned: true },
    ],
  },
  {
    title: "Croissance",
    items: [
      { href: "/app/paniers", label: "Paniers abandonnés", icon: ShoppingCart, planned: true },
      { href: "/app/automatisations", label: "Automatisations", icon: Workflow, planned: true },
      { href: "/app/recommandations", label: "Recommandations", icon: Lightbulb, planned: true },
      { href: "/app/stocks", label: "Gestion des stocks", icon: Boxes },
    ],
  },
  {
    title: "Compte",
    items: [
      { href: "/app/historique", label: "Historique", icon: History },
      { href: "/app/integrations", label: "Intégrations", icon: Plug },
      { href: "/app/abonnement", label: "Abonnement", icon: CreditCard },
      { href: "/app/parametres", label: "Paramètres", icon: Settings },
    ],
  },
];

export const ALL_NAV_ITEMS = NAV_SECTIONS.flatMap((s) => s.items);
export { Bell };
