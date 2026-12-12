alter table grupo_qu4tro.app_users
  add column if not exists extra_views text[] not null default '{}'::text[];

create or replace view public.app_users as
select id, name, email, phone, password, role, houses, active, created_at, extra_views
from grupo_qu4tro.app_users;
