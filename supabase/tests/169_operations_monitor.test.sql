begin;
set local search_path=extensions,public;
set local timezone='UTC';
select plan(13);
select ok(not has_function_privilege('anon','public.run_operations_monitor()','execute'),'anonymous access denied');
select ok(not has_function_privilege('authenticated','public.run_operations_monitor()','execute'),'user access denied');
select ok(has_function_privilege('service_role','public.run_operations_monitor()','execute'),'worker can run');
select ok(not has_table_privilege('service_role','private.analytics_policy','update'),'worker cannot release holds');
insert into public.organizations(id,name,slug) values ('94100000-0000-4000-8000-000000000169','Monitor Org','monitor-org');
insert into public.analytics_outbox_events(organization_id,event_name,workflow,correlation_id,created_at)
  select '94100000-0000-4000-8000-000000000169','workflow.completed','checkin','sample_'||n,current_date-n
  from unnest(array[366,365,31,30,1,0]) n;
set local timezone='America/Edmonton';
select is((public.run_operations_monitor()->>'expired')::integer,0,'default is non-destructive');
select is((select count(*) from private.analytics_daily),4::bigint,'only completed days inside the year');
update private.analytics_policy set expiry_enabled=true,legal_hold=true;
select is((public.run_operations_monitor()->>'expired')::integer,0,'hold prevents expiration');
select throws_ok($$delete from public.analytics_outbox_events where correlation_id='sample_31'$$,'55000',null,'direct delete denied');
update private.analytics_policy set legal_hold=false;
select is((public.run_operations_monitor()->>'expired')::integer,3,'only expired raw rows are removed');
select is((public.run_operations_monitor()->>'expired')::integer,0,'same-day repeat does not delete twice');
select is((select sum(events) from private.analytics_daily),4::numeric,'totals survive raw expiry without double counting');
select throws_ok($$update public.analytics_outbox_events set workflow='billing' where correlation_id='sample_30'$$,'55000',null,'update denied');
select throws_ok($$truncate public.analytics_outbox_events$$,'55000',null,'truncate denied');
select * from finish();
rollback;
