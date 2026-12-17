-- Scénario de vérification RLS (voir docs/INSTALLATION.md, section Tests).
-- Résultats attendus : B ne voit rien de A, personne ne lit shop_credentials,
-- la modification du plan et les insertions illégitimes échouent.
\set ON_ERROR_STOP 0
insert into auth.users (id, email, raw_user_meta_data) values
 ('00000000-0000-0000-0000-00000000000a','a@test.fr','{"full_name":"Alice","company":"Boutique A"}'),
 ('00000000-0000-0000-0000-00000000000b','b@test.fr','{}');
select 'workspaces créés' as t, count(*) from public.workspaces;
select name from public.workspaces order by name;
-- données de la boutique de A (écrites par le service role)
insert into public.shops (workspace_id, shop_domain) select id, 'boutique-a.myshopify.com' from public.workspaces where name='Boutique A';
insert into public.shop_credentials (shop_id, access_token_enc) select id, 'v1.secret' from public.shops;
insert into public.orders (workspace_id, shop_id, shopify_id, processed_at, currency, total_price) select workspace_id, id, 1, now(), 'EUR', 10 from public.shops;

-- Connexion en tant que B
set role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-00000000000b', false), set_config('request.jwt.claim.role','authenticated', false);
select 'B voit workspaces' as t, count(*) from public.workspaces;
select 'B voit shops de A' as t, count(*) from public.shops;
select 'B voit commandes de A' as t, count(*) from public.orders;
select 'B lit credentials' as t, count(*) from public.shop_credentials;
update public.workspaces set name='piraté' where name='Boutique A';
reset role;
select 'nom A intact' as t, name from public.workspaces where name in ('Boutique A','piraté');

-- Connexion en tant que A
set role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-00000000000a', false), set_config('request.jwt.claim.role','authenticated', false);
select 'A voit shops' as t, count(*) from public.shops;
select 'A voit commandes' as t, count(*) from public.orders;
select 'A lit credentials' as t, count(*) from public.shop_credentials;
update public.workspaces set name='Boutique A2' where name='Boutique A';
select 'A renomme' as t, name from public.workspaces;
update public.workspaces set plan='business';
insert into public.ai_generations (workspace_id, shop_id, user_id, tone, output, provider, model) select workspace_id, id, '00000000-0000-0000-0000-00000000000b', 'premium', '{}', 'x', 'y' from public.shops;
insert into public.ai_generations (workspace_id, shop_id, user_id, tone, output, provider, model) select workspace_id, id, '00000000-0000-0000-0000-00000000000a', 'premium', '{}', 'x', 'y' from public.shops;
select 'A générations' as t, count(*) from public.ai_generations;
insert into public.orders (workspace_id, shop_id, shopify_id, processed_at, currency) select workspace_id, id, 2, now(), 'EUR' from public.shops;
reset role;
select 'plan inchangé' as t, plan from public.workspaces;
