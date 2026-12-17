-- Installing the monitor does not activate expiration. Only an operator can
-- enable it or release a hold. A hold freezes both tiers across all tenants.
create table private.analytics_policy (
  singleton boolean primary key default true check (singleton),
  expiry_enabled boolean not null default false,
  legal_hold boolean not null default false,
  rolled_through date,
  checked_at timestamptz,
  deleting_xid xid8
);
insert into private.analytics_policy default values;
create table private.analytics_daily (
  day date not null,
  workflow text not null,
  event_name text not null,
  events bigint not null check (events > 0),
  primary key (day, workflow, event_name)
);
alter table private.analytics_policy enable row level security;
alter table private.analytics_daily enable row level security;
revoke all on private.analytics_policy, private.analytics_daily from public,anon,authenticated,service_role;
create index analytics_retention_created on public.analytics_outbox_events(created_at,id);

-- The existing update/delete trigger and separate TRUNCATE denial remain installed.
-- Never trust an app-controlled session setting to authorize a deletion.
create or replace function public.prevent_analytics_outbox_mutation()
returns trigger language plpgsql set search_path='' as $$
begin
  if tg_op='DELETE' and old.created_at < date_trunc('day',now(),'UTC') - interval '720 hours' then
    if exists (select from private.analytics_policy where singleton and expiry_enabled
        and not legal_hold and deleting_xid=pg_current_xact_id()
        and rolled_through >= (old.created_at at time zone 'UTC')::date) then
      return old;
    end if;
  end if;
  raise object_not_in_prerequisite_state using message='analytics outbox evidence is append-only';
end;
$$;

create function public.run_operations_monitor() returns jsonb
language plpgsql security definer set search_path='' as $$
declare
  policy private.analytics_policy%rowtype;
  today date := (now() at time zone 'UTC')::date;
  cutoff timestamptz := (today-30)::timestamp at time zone 'UTC';
  expired integer := 0;
  issues jsonb;
begin
  select * into strict policy from private.analytics_policy where singleton for update;
  -- Rebuild complete days once. Include the last completed day on catch-up
  -- to pick up inserts committed around midnight. Never sum previous totals.
  if policy.rolled_through is null or policy.rolled_through < today-1 then
    insert into private.analytics_daily(day,workflow,event_name,events)
      select (created_at at time zone 'UTC')::date,workflow,event_name,count(*)
      from public.analytics_outbox_events
      where created_at >= greatest(today-365,coalesce(policy.rolled_through,today-365))::timestamp at time zone 'UTC'
        and created_at < today::timestamp at time zone 'UTC'
      group by 1,2,3
      on conflict(day,workflow,event_name) do update set events=excluded.events;
    update private.analytics_policy set rolled_through=today-1 where singleton;
  end if;
  if policy.expiry_enabled and not policy.legal_hold then
    update private.analytics_policy set deleting_xid=pg_current_xact_id() where singleton;
    with batch as (
      select id from public.analytics_outbox_events where created_at<cutoff
      order by created_at,id limit 5000 for update skip locked
    )
    delete from public.analytics_outbox_events e using batch b where e.id=b.id;
    get diagnostics expired = row_count;
    update private.analytics_policy set deleting_xid=null where singleton;
    delete from private.analytics_daily where day<today-365;
  end if;
  update private.analytics_policy set checked_at=clock_timestamp() where singleton;
  select jsonb_build_object(
    'jobs',exists(select from public.outbox_jobs where status in ('dead_letter','needs_attention'))
        or exists(select from public.integration_outbox_jobs where status in ('dead_letter','needs_attention')),
    'communications',exists(select from public.outbox_jobs where status in ('dead_letter','needs_attention')),
    'integrations',exists(select from public.integration_sync_jobs where state in ('failed','needs_attention')),
    'sync',exists(select from public.integration_sync_items where state in ('failed','requires_review')),
    'webhooks',exists(select from public.subscription_events where outcome in
      ('unknown_price','unbound','customer_conflict','subscription_conflict','invalid_state','event_conflict'))
      or exists(select from public.billing_deliveries where processing_status='failed'
        or (processing_status='processing' and last_received_at<now()-interval '15 minutes')),
    'backlog',policy.expiry_enabled and not policy.legal_hold and exists(
       select from public.analytics_outbox_events where created_at<cutoff),
    'late',policy.checked_at is not null and policy.checked_at<now()-interval '35 minutes'
  ) into issues;
  return jsonb_build_object('issues',issues,'expired',expired,'enabled',policy.expiry_enabled,'hold',policy.legal_hold);
end;
$$;
revoke all on function public.run_operations_monitor() from public,anon,authenticated,service_role;
grant execute on function public.run_operations_monitor() to service_role;
