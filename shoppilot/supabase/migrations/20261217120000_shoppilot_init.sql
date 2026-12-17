-- ShopPilot AI — schéma initial
-- Multi-tenant : chaque donnée appartient à un espace de travail (workspace).
-- La RLS garantit qu'un utilisateur ne voit que les espaces dont il est membre.
-- Les tables alimentées par Shopify (produits, commandes…) ne sont écrites que
-- par le serveur (service role) après vérification OAuth / HMAC.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Profils et espaces de travail
-- ---------------------------------------------------------------------------

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text,
  locale text not null default 'fr' check (locale in ('fr', 'en')),
  onboarding_completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.workspaces (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 120),
  -- Offre : 'trial' tant qu'aucun abonnement n'est actif (facturation : phase 8).
  plan text not null default 'trial' check (plan in ('trial', 'starter', 'pro', 'business')),
  plan_status text not null default 'trialing' check (plan_status in ('trialing', 'active', 'past_due', 'canceled')),
  trial_ends_at timestamptz not null default (now() + interval '14 days'),
  preferences jsonb not null default '{"low_stock_threshold": 5, "insights_language": "fr", "weekly_report": false}'::jsonb,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.workspace_members (
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null default 'owner' check (role in ('owner', 'admin', 'member')),
  created_at timestamptz not null default now(),
  primary key (workspace_id, user_id)
);
create index workspace_members_user_idx on public.workspace_members (user_id);

-- Fonctions d'appartenance (security definer pour éviter la récursion RLS).
create or replace function public.is_workspace_member(ws uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.workspace_members m
    where m.workspace_id = ws and m.user_id = (select auth.uid())
  );
$$;

create or replace function public.is_workspace_admin(ws uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.workspace_members m
    where m.workspace_id = ws and m.user_id = (select auth.uid()) and m.role in ('owner', 'admin')
  );
$$;

revoke execute on function public.is_workspace_member(uuid) from public, anon;
revoke execute on function public.is_workspace_admin(uuid) from public, anon;
grant execute on function public.is_workspace_member(uuid) to authenticated;
grant execute on function public.is_workspace_admin(uuid) to authenticated;

-- À l'inscription : profil + espace de travail + adhésion propriétaire.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  ws_id uuid;
  display_name text;
begin
  display_name := nullif(trim(coalesce(new.raw_user_meta_data ->> 'full_name', '')), '');
  insert into public.profiles (id, full_name) values (new.id, display_name);
  insert into public.workspaces (name, created_by)
    values (coalesce(nullif(trim(coalesce(new.raw_user_meta_data ->> 'company', '')), ''), 'Mon espace'), new.id)
    returning id into ws_id;
  insert into public.workspace_members (workspace_id, user_id, role) values (ws_id, new.id, 'owner');
  return new;
end;
$$;
revoke execute on function public.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger profiles_touch before update on public.profiles for each row execute function public.touch_updated_at();
create trigger workspaces_touch before update on public.workspaces for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------------
-- Boutiques Shopify
-- ---------------------------------------------------------------------------

create table public.shops (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  shop_domain text not null unique check (shop_domain ~ '^[a-z0-9][a-z0-9-]*\.myshopify\.com$'),
  name text,
  email_domain text,
  currency text not null default 'EUR',
  timezone text not null default 'Europe/Paris',
  shopify_plan text,
  scopes text[] not null default '{}',
  status text not null default 'active' check (status in ('active', 'needs_reauth', 'uninstalled')),
  sync_status text not null default 'never' check (sync_status in ('never', 'running', 'success', 'error')),
  sync_error text,
  last_synced_at timestamptz,
  orders_synced_since timestamptz,
  installed_at timestamptz not null default now(),
  uninstalled_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index shops_workspace_idx on public.shops (workspace_id);
create trigger shops_touch before update on public.shops for each row execute function public.touch_updated_at();

-- Jetons d'accès chiffrés (AES-256-GCM côté application).
-- RLS activée sans aucune politique : seul le service role y accède.
create table public.shop_credentials (
  shop_id uuid primary key references public.shops (id) on delete cascade,
  access_token_enc text not null,
  refresh_token_enc text,
  access_token_expires_at timestamptz,
  refresh_token_expires_at timestamptz,
  updated_at timestamptz not null default now()
);

-- États OAuth à usage unique (protection CSRF). Service role uniquement.
create table public.oauth_states (
  state text primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  shop_domain text not null,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Données synchronisées (aucune donnée personnelle client n'est stockée)
-- ---------------------------------------------------------------------------

create table public.products (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  shop_id uuid not null references public.shops (id) on delete cascade,
  shopify_id bigint not null,
  title text not null,
  handle text,
  status text not null default 'active',
  vendor text,
  product_type text,
  description_html text,
  seo_title text,
  seo_description text,
  tags text[] not null default '{}',
  image_url text,
  price_min numeric(12, 2),
  price_max numeric(12, 2),
  total_inventory integer,
  tracks_inventory boolean not null default false,
  shopify_created_at timestamptz,
  shopify_updated_at timestamptz,
  synced_at timestamptz not null default now(),
  unique (shop_id, shopify_id)
);
create index products_workspace_idx on public.products (workspace_id);
create index products_shop_title_idx on public.products (shop_id, title);

create table public.product_variants (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  shop_id uuid not null references public.shops (id) on delete cascade,
  product_id uuid not null references public.products (id) on delete cascade,
  shopify_id bigint not null,
  title text,
  sku text,
  price numeric(12, 2),
  inventory_quantity integer,
  inventory_item_id bigint,
  tracks_inventory boolean not null default false,
  synced_at timestamptz not null default now(),
  unique (shop_id, shopify_id)
);
create index product_variants_product_idx on public.product_variants (product_id);
create index product_variants_workspace_idx on public.product_variants (workspace_id);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  shop_id uuid not null references public.shops (id) on delete cascade,
  shopify_id bigint not null,
  name text,
  processed_at timestamptz not null,
  currency text not null,
  total_price numeric(12, 2) not null default 0,
  subtotal_price numeric(12, 2),
  total_discounts numeric(12, 2),
  total_refunded numeric(12, 2) not null default 0,
  financial_status text,
  fulfillment_status text,
  cancelled_at timestamptz,
  is_test boolean not null default false,
  line_items_count integer not null default 0,
  shopify_updated_at timestamptz,
  synced_at timestamptz not null default now(),
  unique (shop_id, shopify_id)
);
create index orders_shop_processed_idx on public.orders (shop_id, processed_at desc);
create index orders_workspace_idx on public.orders (workspace_id);

create table public.order_line_items (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  shop_id uuid not null references public.shops (id) on delete cascade,
  order_id uuid not null references public.orders (id) on delete cascade,
  shopify_id bigint not null,
  product_shopify_id bigint,
  variant_shopify_id bigint,
  title text not null,
  quantity integer not null default 0,
  total numeric(12, 2) not null default 0,
  unique (shop_id, shopify_id)
);
create index order_line_items_order_idx on public.order_line_items (order_id);
create index order_line_items_product_idx on public.order_line_items (shop_id, product_shopify_id);
create index order_line_items_workspace_idx on public.order_line_items (workspace_id);

-- ---------------------------------------------------------------------------
-- Synchronisation, webhooks, journal
-- ---------------------------------------------------------------------------

create table public.sync_runs (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  shop_id uuid not null references public.shops (id) on delete cascade,
  trigger text not null check (trigger in ('install', 'manual', 'scheduled')),
  status text not null default 'running' check (status in ('running', 'success', 'error')),
  products_count integer not null default 0,
  orders_count integer not null default 0,
  error text,
  started_at timestamptz not null default now(),
  finished_at timestamptz
);
create index sync_runs_shop_idx on public.sync_runs (shop_id, started_at desc);
create index sync_runs_workspace_idx on public.sync_runs (workspace_id);

-- Déduplication des webhooks (X-Shopify-Webhook-Id). Service role uniquement.
create table public.webhook_events (
  webhook_id text primary key,
  shop_domain text not null,
  topic text not null,
  received_at timestamptz not null default now(),
  processed_at timestamptz,
  error text
);
create index webhook_events_shop_idx on public.webhook_events (shop_domain, received_at desc);

create table public.activity_log (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  shop_id uuid references public.shops (id) on delete set null,
  user_id uuid references auth.users (id) on delete set null,
  action text not null,
  summary text not null,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index activity_log_workspace_idx on public.activity_log (workspace_id, created_at desc);
create index activity_log_shop_idx on public.activity_log (shop_id);
create index activity_log_user_idx on public.activity_log (user_id);

-- ---------------------------------------------------------------------------
-- IA : générations de fiches produits (sert aussi au quota mensuel)
-- ---------------------------------------------------------------------------

create table public.ai_generations (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  shop_id uuid not null references public.shops (id) on delete cascade,
  product_id uuid references public.products (id) on delete set null,
  user_id uuid references auth.users (id) on delete set null,
  kind text not null default 'product_content',
  tone text not null,
  language text not null default 'fr',
  output jsonb not null,
  provider text not null,
  model text not null,
  input_tokens integer,
  output_tokens integer,
  status text not null default 'draft' check (status in ('draft', 'saved', 'published', 'discarded')),
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index ai_generations_workspace_month_idx on public.ai_generations (workspace_id, created_at desc);
create index ai_generations_product_idx on public.ai_generations (product_id, created_at desc);
create index ai_generations_shop_idx on public.ai_generations (shop_id);
create index ai_generations_user_idx on public.ai_generations (user_id);
create trigger ai_generations_touch before update on public.ai_generations for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.workspaces enable row level security;
alter table public.workspace_members enable row level security;
alter table public.shops enable row level security;
alter table public.shop_credentials enable row level security;
alter table public.oauth_states enable row level security;
alter table public.products enable row level security;
alter table public.product_variants enable row level security;
alter table public.orders enable row level security;
alter table public.order_line_items enable row level security;
alter table public.sync_runs enable row level security;
alter table public.webhook_events enable row level security;
alter table public.activity_log enable row level security;
alter table public.ai_generations enable row level security;

-- Profil : chacun le sien.
create policy "profiles_select_own" on public.profiles for select to authenticated using (id = (select auth.uid()));
create policy "profiles_update_own" on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- Espaces : lecture membres, modification administrateurs.
-- Les colonnes d'offre (plan, plan_status, trial_ends_at) ne sont modifiables
-- que par le serveur (voir le trigger ci-dessous).
create policy "workspaces_select_member" on public.workspaces for select to authenticated using (public.is_workspace_member(id));
create policy "workspaces_update_admin" on public.workspaces for update to authenticated
  using (public.is_workspace_admin(id)) with check (public.is_workspace_admin(id));

create or replace function public.protect_workspace_billing()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (select auth.role()) = 'authenticated' and (
    new.plan is distinct from old.plan
    or new.plan_status is distinct from old.plan_status
    or new.trial_ends_at is distinct from old.trial_ends_at
    or new.created_by is distinct from old.created_by
  ) then
    raise exception 'Ces champs ne peuvent être modifiés que par le système de facturation.';
  end if;
  return new;
end;
$$;
create trigger workspaces_protect_billing before update on public.workspaces
  for each row execute function public.protect_workspace_billing();

create policy "members_select_member" on public.workspace_members for select to authenticated
  using (public.is_workspace_member(workspace_id));

-- Données Shopify : lecture seule pour les membres.
create policy "shops_select_member" on public.shops for select to authenticated using (public.is_workspace_member(workspace_id));
create policy "products_select_member" on public.products for select to authenticated using (public.is_workspace_member(workspace_id));
create policy "variants_select_member" on public.product_variants for select to authenticated using (public.is_workspace_member(workspace_id));
create policy "orders_select_member" on public.orders for select to authenticated using (public.is_workspace_member(workspace_id));
create policy "line_items_select_member" on public.order_line_items for select to authenticated using (public.is_workspace_member(workspace_id));
create policy "sync_runs_select_member" on public.sync_runs for select to authenticated using (public.is_workspace_member(workspace_id));
create policy "activity_select_member" on public.activity_log for select to authenticated using (public.is_workspace_member(workspace_id));

-- Générations IA : lecture par les membres ; création et mise à jour du statut
-- par les membres, pour leur propre compte.
create policy "ai_select_member" on public.ai_generations for select to authenticated using (public.is_workspace_member(workspace_id));
create policy "ai_insert_member" on public.ai_generations for insert to authenticated
  with check (public.is_workspace_member(workspace_id) and user_id = (select auth.uid()));
create policy "ai_update_member" on public.ai_generations for update to authenticated
  using (public.is_workspace_member(workspace_id)) with check (public.is_workspace_member(workspace_id));
