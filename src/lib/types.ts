export type MemberRole = "owner" | "admin" | "member";
export type PlanTier = "trial" | "starter" | "pro" | "business" | "none";
export type ClientStatus = "prospect" | "active" | "inactive";
export type QuoteStatus = "draft" | "sent" | "pending" | "followed_up" | "accepted" | "refused" | "expired" | "cancelled";
export type FollowupStatus = "scheduled" | "sending" | "sent" | "delivered" | "bounced" | "failed" | "cancelled";
export type FollowupTrigger = "manual" | "automatic";
export type TemplateKind = "first_followup" | "second_followup" | "last_followup" | "after_expiry" | "reply_interested" | "custom";
export type Tone = "professionnel" | "amical" | "direct";

export interface Organization {
  id: string;
  name: string;
  legal_id: string | null;
  email: string | null;
  phone: string | null;
  address: string | null;
  sender_name: string | null;
  signature: string | null;
  trade: string | null;
  plan: PlanTier;
  trial_ends_at: string | null;
  stripe_customer_id: string | null;
  stripe_subscription_id: string | null;
  stripe_price_id: string | null;
  subscription_status: string | null;
  current_period_end: string | null;
  cancel_at_period_end: boolean;
  onboarding_completed: boolean;
  created_at: string;
}

export interface Client {
  id: string;
  organization_id: string;
  first_name: string;
  last_name: string;
  company: string | null;
  email: string | null;
  phone: string | null;
  address: string | null;
  notes: string | null;
  status: ClientStatus;
  do_not_contact: boolean;
  do_not_contact_at: string | null;
  do_not_contact_source: string | null;
  created_at: string;
  updated_at: string;
}

export interface Quote {
  id: string;
  organization_id: string;
  client_id: string;
  reference: string;
  title: string;
  service_type: string | null;
  amount: number | string;
  currency: string;
  issued_at: string;
  valid_until: string | null;
  sent_at: string | null;
  status: QuoteStatus;
  status_changed_at: string;
  pdf_path: string | null;
  notes: string | null;
  automation_enabled: boolean;
  created_at: string;
  updated_at: string;
}

export type QuoteWithClient = Quote & { client: Pick<Client, "id" | "first_name" | "last_name" | "company" | "email" | "do_not_contact"> | null };

export interface MessageTemplate {
  id: string;
  organization_id: string;
  name: string;
  kind: TemplateKind;
  subject: string;
  body: string;
  created_at: string;
  updated_at: string;
}

export interface AutomationSettings {
  organization_id: string;
  enabled: boolean;
  channel: "email";
  validated_at: string | null;
  validated_by: string | null;
  updated_at: string;
}

export interface AutomationStep {
  id: string;
  organization_id: string;
  position: number;
  delay_days: number;
  template_id: string | null;
  enabled: boolean;
}

export interface Followup {
  id: string;
  organization_id: string;
  quote_id: string;
  client_id: string;
  step_position: number | null;
  trigger: FollowupTrigger;
  channel: "email";
  recipient: string;
  subject: string;
  body: string;
  status: FollowupStatus;
  provider_message_id: string | null;
  error: string | null;
  sent_at: string | null;
  delivered_at: string | null;
  client_reply: string | null;
  replied_at: string | null;
  created_at: string;
}

export interface Activity {
  id: number;
  organization_id: string;
  actor_id: string | null;
  type: string;
  quote_id: string | null;
  client_id: string | null;
  payload: Record<string, unknown>;
  created_at: string;
}

export interface ActionResult<T = undefined> {
  ok: boolean;
  message?: string;
  error?: string;
  fieldErrors?: Record<string, string[] | undefined>;
  data?: T;
}
