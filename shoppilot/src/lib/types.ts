export type ActionResult<T = undefined> =
  | { ok: true; data?: T; message?: string }
  | { ok: false; error: string; fieldErrors?: Record<string, string[]> };

export const initialActionState: ActionResult = { ok: true };

export type MemberRole = "owner" | "admin" | "member";

export interface WorkspacePreferences {
  low_stock_threshold: number;
  insights_language: "fr" | "en";
  weekly_report: boolean;
}

export interface Workspace {
  id: string;
  name: string;
  plan: "trial" | "starter" | "pro" | "business";
  plan_status: "trialing" | "active" | "past_due" | "canceled";
  trial_ends_at: string;
  preferences: WorkspacePreferences;
  created_at: string;
}

export interface Shop {
  id: string;
  workspace_id: string;
  shop_domain: string;
  name: string | null;
  currency: string;
  timezone: string;
  shopify_plan: string | null;
  scopes: string[];
  status: "active" | "needs_reauth" | "uninstalled";
  sync_status: "never" | "running" | "success" | "error";
  sync_error: string | null;
  last_synced_at: string | null;
  orders_synced_since: string | null;
  installed_at: string;
}

export interface Product {
  id: string;
  shop_id: string;
  shopify_id: number;
  title: string;
  handle: string | null;
  status: string;
  vendor: string | null;
  product_type: string | null;
  description_html: string | null;
  seo_title: string | null;
  seo_description: string | null;
  tags: string[];
  image_url: string | null;
  price_min: number | null;
  price_max: number | null;
  total_inventory: number | null;
  tracks_inventory: boolean;
  shopify_updated_at: string | null;
}

export const DEFAULT_PREFERENCES: WorkspacePreferences = { low_stock_threshold: 5, insights_language: "fr", weekly_report: false };
