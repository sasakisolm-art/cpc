-- =====================================================================
-- Relance Pro — schéma initial
-- Multi-entreprises (organizations), isolation stricte par Row Level Security.
-- =====================================================================

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------
-- Types
-- ---------------------------------------------------------------------
create type public.member_role as enum ('owner', 'admin', 'member');
create type public.plan_tier as enum ('trial', 'starter', 'pro', 'business', 'none');
create type public.client_status as enum ('prospect', 'active', 'inactive');
create type public.quote_status as enum ('draft', 'sent', 'pending', 'followed_up', 'accepted', 'refused', 'expired', 'cancelled');
create type public.followup_status as enum ('scheduled', 'sending', 'sent', 'delivered', 'bounced', 'failed', 'cancelled');
create type public.followup_trigger as enum ('manual', 'automatic');
create type public.message_channel as enum ('email');
create type public.template_kind as enum ('first_followup', 'second_followup', 'last_followup', 'after_expiry', 'reply_interested', 'custom');

-- ---------------------------------------------------------------------
-- Profils (1 par utilisateur Supabase Auth)
-- ---------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text,
  email text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Entreprises
-- ---------------------------------------------------------------------
create table public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 160),
  legal_id text,                -- SIRET / n° d'entreprise
  email text,                   -- adresse de réponse des relances
  phone text,
  address text,
  sender_name text,             -- nom affiché dans les emails
  signature text,               -- signature ajoutée aux emails
  trade text,                   -- métier / activité
  plan public.plan_tier not null default 'trial',
  trial_ends_at timestamptz default (now() + interval '14 days'),
  stripe_customer_id text unique,
  stripe_subscription_id text unique,
  stripe_price_id text,
  subscription_status text,
  current_period_end timestamptz,
  cancel_at_period_end boolean not null default false,
  onboarding_completed boolean not null default false,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.memberships (
  organization_id uuid not null references public.organizations (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role public.member_role not null default 'member',
  created_at timestamptz not null default now(),
  primary key (organization_id, user_id)
);
create index memberships_user_idx on public.memberships (user_id);

-- Permet l'embarquement membership -> profil dans l'API (le profil est créé à l'inscription)
alter table public.memberships
  add constraint memberships_profile_fkey foreign key (user_id) references public.profiles (id) on delete cascade;

-- ---------------------------------------------------------------------
-- Clients
-- ---------------------------------------------------------------------
create table public.clients (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  first_name text not null default '',
  last_name text not null default '',
  company text,
  email text,
  phone text,
  address text,
  notes text,
  status public.client_status not null default 'prospect',
  -- RGPD : opposition aux communications commerciales
  do_not_contact boolean not null default false,
  do_not_contact_at timestamptz,
  do_not_contact_source text,  -- 'user' | 'unsubscribe_link'
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint clients_name_present check (char_length(trim(first_name || last_name || coalesce(company, ''))) > 0)
);
create index clients_org_idx on public.clients (organization_id, created_at desc);

-- ---------------------------------------------------------------------
-- Devis
-- ---------------------------------------------------------------------
create table public.quotes (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  client_id uuid not null references public.clients (id) on delete cascade,
  reference text not null,
  title text not null,
  service_type text,
  amount numeric(12, 2) not null default 0 check (amount >= 0),
  currency text not null default 'EUR',
  issued_at date not null default current_date,
  valid_until date,
  sent_at date,
  status public.quote_status not null default 'draft',
  status_changed_at timestamptz not null default now(),
  pdf_path text,
  notes text,
  automation_enabled boolean not null default true,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint quotes_validity check (valid_until is null or valid_until >= issued_at),
  unique (organization_id, reference)
);
create index quotes_org_status_idx on public.quotes (organization_id, status);
create index quotes_client_idx on public.quotes (client_id);

-- ---------------------------------------------------------------------
-- Modèles de messages
-- ---------------------------------------------------------------------
create table public.message_templates (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  name text not null,
  kind public.template_kind not null default 'custom',
  subject text not null,
  body text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index templates_org_idx on public.message_templates (organization_id);

-- ---------------------------------------------------------------------
-- Automatisation des relances
-- ---------------------------------------------------------------------
create table public.automation_settings (
  organization_id uuid primary key references public.organizations (id) on delete cascade,
  enabled boolean not null default false,
  channel public.message_channel not null default 'email',
  -- l'utilisateur doit valider explicitement son scénario avant le 1er envoi
  validated_at timestamptz,
  validated_by uuid references auth.users (id) on delete set null,
  updated_at timestamptz not null default now()
);

create table public.automation_steps (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  position smallint not null check (position between 1 and 10),
  delay_days smallint not null check (delay_days between 1 and 180),
  template_id uuid references public.message_templates (id) on delete set null,
  enabled boolean not null default true,
  created_at timestamptz not null default now(),
  unique (organization_id, position)
);

-- ---------------------------------------------------------------------
-- Relances (historique des envois)
-- ---------------------------------------------------------------------
create table public.followups (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  quote_id uuid not null references public.quotes (id) on delete cascade,
  client_id uuid not null references public.clients (id) on delete cascade,
  step_position smallint,                -- étape du scénario (null = manuelle)
  trigger public.followup_trigger not null,
  channel public.message_channel not null default 'email',
  recipient text not null,
  subject text not null,
  body text not null,
  status public.followup_status not null default 'sending',
  provider_message_id text,
  error text,
  sent_at timestamptz,
  delivered_at timestamptz,
  client_reply text,
  replied_at timestamptz,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);
create index followups_org_idx on public.followups (organization_id, created_at desc);
create index followups_quote_idx on public.followups (quote_id);
create index followups_provider_idx on public.followups (provider_message_id);
-- Anti-doublon : une seule relance automatique par devis et par étape
create unique index followups_auto_unique on public.followups (quote_id, step_position)
  where trigger = 'automatic';

-- ---------------------------------------------------------------------
-- Journal d'activité / audit
-- ---------------------------------------------------------------------
create table public.activity_log (
  id bigint generated always as identity primary key,
  organization_id uuid not null references public.organizations (id) on delete cascade,
  actor_id uuid references auth.users (id) on delete set null,
  type text not null,
  quote_id uuid references public.quotes (id) on delete set null,
  client_id uuid references public.clients (id) on delete set null,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index activity_org_idx on public.activity_log (organization_id, created_at desc);
create index activity_type_idx on public.activity_log (organization_id, type, created_at desc);

-- ---------------------------------------------------------------------
-- Intégrations (état réel des connexions — aucune n'est simulée)
-- ---------------------------------------------------------------------
create table public.integrations (
  organization_id uuid not null references public.organizations (id) on delete cascade,
  provider text not null check (provider in ('gmail', 'outlook', 'stripe', 'google_calendar', 'whatsapp')),
  status text not null default 'disconnected' check (status in ('connected', 'disconnected', 'error')),
  account_label text,
  connected_at timestamptz,
  updated_at timestamptz not null default now(),
  primary key (organization_id, provider)
);

-- Événements Stripe déjà traités (idempotence des webhooks)
create table public.stripe_events (
  id text primary key,
  type text not null,
  processed_at timestamptz not null default now()
);

-- =====================================================================
-- Fonctions utilitaires
-- =====================================================================

create or replace function public.set_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

create trigger trg_profiles_updated before update on public.profiles for each row execute function public.set_updated_at();
create trigger trg_orgs_updated before update on public.organizations for each row execute function public.set_updated_at();
create trigger trg_clients_updated before update on public.clients for each row execute function public.set_updated_at();
create trigger trg_quotes_updated before update on public.quotes for each row execute function public.set_updated_at();
create trigger trg_templates_updated before update on public.message_templates for each row execute function public.set_updated_at();

-- Date de changement de statut d'un devis
create or replace function public.quote_status_changed() returns trigger
language plpgsql as $$
begin
  if new.status is distinct from old.status then
    new.status_changed_at = now();
  end if;
  return new;
end $$;
create trigger trg_quotes_status before update on public.quotes for each row execute function public.quote_status_changed();

-- Appartenance (security definer pour éviter la récursion RLS)
create or replace function public.is_org_member(org uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.memberships m
    where m.organization_id = org and m.user_id = auth.uid()
  );
$$;

create or replace function public.has_org_role(org uuid, roles public.member_role[]) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.memberships m
    where m.organization_id = org and m.user_id = auth.uid() and m.role = any (roles)
  );
$$;

-- Création automatique du profil à l'inscription
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name, email)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', ''), new.email)
  on conflict (id) do nothing;
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Création d'une entreprise + rôle propriétaire + modèles et scénario par défaut
create or replace function public.create_organization(
  p_name text,
  p_trade text default null,
  p_email text default null,
  p_phone text default null,
  p_address text default null,
  p_legal_id text default null
) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_org uuid;
  v_uid uuid := auth.uid();
  t1 uuid; t2 uuid; t3 uuid;
begin
  if v_uid is null then
    raise exception 'not_authenticated';
  end if;
  if p_name is null or char_length(trim(p_name)) = 0 then
    raise exception 'invalid_name';
  end if;

  insert into public.organizations (name, trade, email, phone, address, legal_id, sender_name, created_by)
  values (trim(p_name), p_trade, p_email, p_phone, p_address, p_legal_id, trim(p_name), v_uid)
  returning id into v_org;

  insert into public.memberships (organization_id, user_id, role) values (v_org, v_uid, 'owner');
  insert into public.automation_settings (organization_id) values (v_org);

  insert into public.message_templates (organization_id, name, kind, subject, body) values
    (v_org, 'Première relance', 'first_followup',
     'Votre devis {{devis_reference}} — {{entreprise}}',
     E'Bonjour {{client_prenom}},\n\nJe me permets de revenir vers vous concernant le devis {{devis_reference}} ({{devis_titre}}) d''un montant de {{devis_montant}}, envoyé le {{devis_date_envoi}}.\n\nAvez-vous eu le temps d''en prendre connaissance ? Je reste à votre disposition pour toute question ou ajustement.\n\nBien cordialement,\n{{expediteur}}')
    returning id into t1;
  insert into public.message_templates (organization_id, name, kind, subject, body) values
    (v_org, 'Deuxième relance', 'second_followup',
     'Suivi de votre devis {{devis_reference}}',
     E'Bonjour {{client_prenom}},\n\nJe reviens vers vous au sujet du devis {{devis_reference}} pour « {{devis_titre}} ».\n\nSi vous souhaitez en discuter ou adapter certains points, je peux vous rappeler au moment qui vous convient.\n\nBien cordialement,\n{{expediteur}}')
    returning id into t2;
  insert into public.message_templates (organization_id, name, kind, subject, body) values
    (v_org, 'Dernière relance', 'last_followup',
     'Dernier suivi — devis {{devis_reference}}',
     E'Bonjour {{client_prenom}},\n\nSans retour de votre part, je me permets un dernier message concernant le devis {{devis_reference}} ({{devis_montant}}). Il reste valable jusqu''au {{devis_date_validite}}.\n\nSi votre projet a évolué, n''hésitez pas à me le dire : cela m''aidera à organiser mon planning.\n\nBien cordialement,\n{{expediteur}}')
    returning id into t3;
  insert into public.message_templates (organization_id, name, kind, subject, body) values
    (v_org, 'Relance après expiration', 'after_expiry',
     'Votre devis {{devis_reference}} a expiré',
     E'Bonjour {{client_prenom}},\n\nLe devis {{devis_reference}} est arrivé à expiration. Si votre projet est toujours d''actualité, je peux vous établir un devis actualisé rapidement.\n\nBien cordialement,\n{{expediteur}}'),
    (v_org, 'Réponse à un client intéressé', 'reply_interested',
     'Re : devis {{devis_reference}}',
     E'Bonjour {{client_prenom}},\n\nMerci pour votre retour ! Je vous propose d''échanger rapidement pour valider les derniers détails et planifier l''intervention.\n\nQuelles sont vos disponibilités cette semaine ?\n\nBien cordialement,\n{{expediteur}}');

  insert into public.automation_steps (organization_id, position, delay_days, template_id) values
    (v_org, 1, 3, t1), (v_org, 2, 7, t2), (v_org, 3, 14, t3);

  insert into public.activity_log (organization_id, actor_id, type, payload)
  values (v_org, v_uid, 'organization.created', jsonb_build_object('name', trim(p_name)));

  return v_org;
end $$;

revoke all on function public.create_organization(text, text, text, text, text, text) from public;
grant execute on function public.create_organization(text, text, text, text, text, text) to authenticated;

-- =====================================================================
-- Row Level Security
-- =====================================================================
alter table public.profiles enable row level security;
alter table public.organizations enable row level security;
alter table public.memberships enable row level security;
alter table public.clients enable row level security;
alter table public.quotes enable row level security;
alter table public.message_templates enable row level security;
alter table public.automation_settings enable row level security;
alter table public.automation_steps enable row level security;
alter table public.followups enable row level security;
alter table public.activity_log enable row level security;
alter table public.integrations enable row level security;
alter table public.stripe_events enable row level security; -- aucune policy : service role uniquement

-- Profils : chacun le sien + ceux des membres de ses entreprises
create policy profiles_select on public.profiles for select using (
  id = auth.uid() or exists (
    select 1 from public.memberships a join public.memberships b on a.organization_id = b.organization_id
    where a.user_id = auth.uid() and b.user_id = profiles.id
  )
);
create policy profiles_update on public.profiles for update using (id = auth.uid()) with check (id = auth.uid());

-- Entreprises : lecture membres ; modification admin/owner.
-- Les colonnes d'abonnement ne sont modifiables que par le service role (voir trigger ci-dessous).
create policy orgs_select on public.organizations for select using (public.is_org_member(id));
create policy orgs_update on public.organizations for update
  using (public.has_org_role(id, array['owner', 'admin']::public.member_role[]))
  with check (public.has_org_role(id, array['owner', 'admin']::public.member_role[]));

create or replace function public.protect_billing_columns() returns trigger
language plpgsql as $$
begin
  -- auth.role() = 'service_role' pour le backend (webhooks Stripe)
  if coalesce(auth.role(), '') <> 'service_role' then
    new.plan := old.plan;
    new.trial_ends_at := old.trial_ends_at;
    new.stripe_customer_id := old.stripe_customer_id;
    new.stripe_subscription_id := old.stripe_subscription_id;
    new.stripe_price_id := old.stripe_price_id;
    new.subscription_status := old.subscription_status;
    new.current_period_end := old.current_period_end;
    new.cancel_at_period_end := old.cancel_at_period_end;
    new.created_by := old.created_by;
  end if;
  return new;
end $$;
create trigger trg_orgs_protect_billing before update on public.organizations
  for each row execute function public.protect_billing_columns();

-- Adhésions : lecture par les membres ; gestion par owner/admin (jamais de promotion en owner hors service role)
create policy memberships_select on public.memberships for select using (public.is_org_member(organization_id));
create policy memberships_delete on public.memberships for delete using (
  public.has_org_role(organization_id, array['owner', 'admin']::public.member_role[]) and role <> 'owner'
);
create policy memberships_update on public.memberships for update
  using (public.has_org_role(organization_id, array['owner', 'admin']::public.member_role[]) and role <> 'owner')
  with check (role <> 'owner');

-- Données métier : accès complet pour tout membre de l'entreprise
create policy clients_all on public.clients for all
  using (public.is_org_member(organization_id)) with check (public.is_org_member(organization_id));

create policy quotes_all on public.quotes for all
  using (public.is_org_member(organization_id)) with check (
    public.is_org_member(organization_id)
    and exists (select 1 from public.clients c where c.id = client_id and c.organization_id = quotes.organization_id)
  );

create policy templates_all on public.message_templates for all
  using (public.is_org_member(organization_id)) with check (public.is_org_member(organization_id));

-- Paramètres d'automatisation : lecture membres, écriture owner/admin
create policy automation_settings_select on public.automation_settings for select using (public.is_org_member(organization_id));
create policy automation_settings_write on public.automation_settings for update
  using (public.has_org_role(organization_id, array['owner', 'admin']::public.member_role[]))
  with check (public.has_org_role(organization_id, array['owner', 'admin']::public.member_role[]));

create policy automation_steps_select on public.automation_steps for select using (public.is_org_member(organization_id));
create policy automation_steps_insert on public.automation_steps for insert
  with check (public.has_org_role(organization_id, array['owner', 'admin']::public.member_role[]));
create policy automation_steps_update on public.automation_steps for update
  using (public.has_org_role(organization_id, array['owner', 'admin']::public.member_role[]))
  with check (public.has_org_role(organization_id, array['owner', 'admin']::public.member_role[]));
create policy automation_steps_delete on public.automation_steps for delete
  using (public.has_org_role(organization_id, array['owner', 'admin']::public.member_role[]));

-- Relances : lecture + saisie de la réponse client par les membres.
-- L'insertion se fait côté serveur après contrôles (envoi réel).
create policy followups_select on public.followups for select using (public.is_org_member(organization_id));
create policy followups_insert on public.followups for insert with check (
  public.is_org_member(organization_id)
  and exists (select 1 from public.quotes q where q.id = quote_id and q.organization_id = followups.organization_id)
);
create policy followups_update on public.followups for update
  using (public.is_org_member(organization_id)) with check (public.is_org_member(organization_id));

create policy activity_select on public.activity_log for select using (public.is_org_member(organization_id));
create policy activity_insert on public.activity_log for insert with check (
  public.is_org_member(organization_id) and actor_id = auth.uid()
);

create policy integrations_select on public.integrations for select using (public.is_org_member(organization_id));

-- =====================================================================
-- Stockage des PDF de devis (bucket privé, dossier = id de l'entreprise)
-- =====================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('quotes', 'quotes', false, 10485760, array['application/pdf'])
on conflict (id) do nothing;

create policy quotes_files_select on storage.objects for select using (
  bucket_id = 'quotes' and public.is_org_member(((storage.foldername(name))[1])::uuid)
);
create policy quotes_files_insert on storage.objects for insert with check (
  bucket_id = 'quotes' and public.is_org_member(((storage.foldername(name))[1])::uuid)
);
create policy quotes_files_delete on storage.objects for delete using (
  bucket_id = 'quotes' and public.is_org_member(((storage.foldername(name))[1])::uuid)
);
-- Nécessaire pour remplacer un PDF existant (upload avec upsert)
create policy quotes_files_update on storage.objects for update
  using (bucket_id = 'quotes' and public.is_org_member(((storage.foldername(name))[1])::uuid))
  with check (bucket_id = 'quotes' and public.is_org_member(((storage.foldername(name))[1])::uuid));
