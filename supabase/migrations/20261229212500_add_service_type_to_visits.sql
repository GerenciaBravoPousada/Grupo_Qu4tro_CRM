alter table grupo_qu4tro.visits add column if not exists service_type text;

create or replace view public.visits as
select id, customer_id, customer_name, customer_phone, house, visit_date, arrival_time,
       people_count, table_number, source, status, amount, notes, operator_reception,
       created_at, service_type
from grupo_qu4tro.visits;

create or replace function public.crm_save_visit(payload jsonb)
returns void
language plpgsql
set search_path to ''
as $function$
declare r grupo_qu4tro.visits;
begin
 r:=jsonb_populate_record(null::grupo_qu4tro.visits,payload);
 insert into grupo_qu4tro.visits(id,customer_id,customer_name,customer_phone,house,visit_date,arrival_time,people_count,table_number,source,status,amount,notes,operator_reception,service_type)
 values(r.id,r.customer_id,r.customer_name,r.customer_phone,r.house,r.visit_date,r.arrival_time,r.people_count,r.table_number,r.source,r.status,r.amount,r.notes,r.operator_reception,r.service_type)
 on conflict(id) do update set customer_id=excluded.customer_id,customer_name=excluded.customer_name,customer_phone=excluded.customer_phone,house=excluded.house,visit_date=excluded.visit_date,arrival_time=excluded.arrival_time,people_count=excluded.people_count,table_number=excluded.table_number,source=excluded.source,status=excluded.status,amount=excluded.amount,notes=excluded.notes,operator_reception=excluded.operator_reception,service_type=excluded.service_type;
end $function$;

notify pgrst, 'reload schema';