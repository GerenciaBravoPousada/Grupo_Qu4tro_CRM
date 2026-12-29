alter table grupo_qu4tro.app_settings
  add column if not exists service_types jsonb not null default '[]'::jsonb;

alter table grupo_qu4tro.app_settings
  drop constraint if exists app_settings_service_types_array_check;

alter table grupo_qu4tro.app_settings
  add constraint app_settings_service_types_array_check
  check (jsonb_typeof(service_types) = 'array');

update grupo_qu4tro.app_settings
set service_types = case id
  when 'Íconico' then '["À la carte","Rodízio Iconiko","Rodízio Niko"]'::jsonb
  when 'Bravo Café' then '["Day Use — R$ 150,00 de consumo","Day Use — R$ 200,00 de consumo","À la carte","Promoção Café com Day Use"]'::jsonb
  else service_types
end
where id in ('Íconico', 'Bravo Café');

create or replace view public.app_settings as
select id,
       reservation_cutoff_time,
       max_people_per_res,
       max_reservations_per_day,
       max_daily_people,
       restrict_weekends,
       updated_at,
       service_types
from grupo_qu4tro.app_settings;

notify pgrst, 'reload schema';
