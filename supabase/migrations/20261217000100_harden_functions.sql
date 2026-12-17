-- Durcissement suite à l'audit de sécurité Supabase.
-- Fonctions trigger : jamais appelables via l'API.
revoke execute on function public.handle_new_user() from public, anon, authenticated;

-- Création d'entreprise : utilisateurs connectés uniquement.
revoke execute on function public.create_organization(text, text, text, text, text, text) from anon;

-- Fonctions utilisées par les politiques RLS : nécessaires aux utilisateurs connectés, pas aux visiteurs.
revoke execute on function public.is_org_member(uuid) from public, anon;
revoke execute on function public.has_org_role(uuid, public.member_role[]) from public, anon;
grant execute on function public.is_org_member(uuid) to authenticated, service_role;
grant execute on function public.has_org_role(uuid, public.member_role[]) to authenticated, service_role;

-- search_path figé sur les fonctions trigger.
alter function public.set_updated_at() set search_path = public;
alter function public.quote_status_changed() set search_path = public;
alter function public.protect_billing_columns() set search_path = public;
