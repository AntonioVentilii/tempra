-- Product analytics (stage 1, PR A). The app, always on, sends batches of pseudonymous events through track_events: a random install id made only
-- for analytics (not the presence device id), never a name or free text. The catalog of
-- events lives in src/lib/constants/analytics.constants.ts; the table refuses any other
-- event name and any prop that is not a closed value.
-- Nobody reads the events from the browser: RLS on, no policies, no table grants, like
-- results. Erasing the device from the privacy page calls forget_analytics.
-- Events expire after 13 months, deleted every night by pg_cron; anonymous monthly totals
-- without the install id are kept. Antonio approved this automatic deletion for analytics
-- events only on 2026-12-13; results keep their no-expiry rule.
-- Not applied yet: Antonio applies it after review.
-- Applied to project znhomweyvdkkhvgcnvdc on <date> as `analytics_events`.

-- Props carry closed values only, as the client catalog types them: numbers, flags, short keys
-- and lists of short keys. A string with a space, punctuation or more than 24 characters is
-- refused, so free text (a name, a message) cannot be stored even by a hand-made call.
create or replace function public.analytics_props_closed(p_props jsonb)
returns boolean
language sql immutable set search_path = public
as $$
  select coalesce(bool_and(
    key ~ '^[a-z][a-z0-9_]{0,31}$'
    and case jsonb_typeof(value)
      when 'number' then true
      when 'boolean' then true
      when 'string' then value #>> '{}' ~ '^[A-Za-z0-9_-]{1,24}$'
      when 'array' then jsonb_array_length(value) <= 16 and not exists (
        select 1 from jsonb_array_elements(value) as item
        where jsonb_typeof(item) <> 'string' or item #>> '{}' !~ '^[A-Za-z0-9_-]{1,24}$'
      )
      else false
    end
  ), true)
  from jsonb_each(p_props);
$$;

revoke all on function public.analytics_props_closed(jsonb) from public, anon, authenticated;

create table if not exists public.analytics_events (
  -- Made on the device, so a batch sent twice inserts once.
  id uuid primary key,
  -- Mirrors ANALYTICS_EVENTS in src/lib/constants/analytics.constants.ts: a new event needs a
  -- migration that replaces this constraint, or track_events drops it.
  name text not null constraint analytics_events_name_known check (name in (
    'app_opened', 'squad_created', 'squad_restored', 'squad_deleted', 'squad_joined',
    'squad_left', 'config_published', 'block_started', 'block_finished', 'block_aborted',
    'athlete_history_opened', 'athlete_results_deleted', 'locale_changed', 'haptics_changed',
    'look_changed', 'look_offer_shown', 'look_offer_answered', 'squad_look_default_set'
  )),
  occurred_at timestamptz not null,
  received_at timestamptz not null default now(),
  install_id uuid not null,
  session_id uuid not null,
  role text not null check (role in ('coach', 'athlete', 'visitor')),
  squad_code text check (squad_code ~ '^[A-Z0-9]{6}$'),
  look text not null check (look ~ '^[a-z][a-z0-9_]{1,23}$'),
  locale text not null check (locale ~ '^[a-z]{2}(-[A-Z]{2})?$'),
  platform text not null check (platform in ('web', 'ios', 'android')),
  app_version text not null check (length(app_version) between 1 and 32),
  screen text not null check (screen in ('phone', 'tablet', 'desktop')),
  props jsonb not null default '{}'::jsonb
    check (
      jsonb_typeof(props) = 'object'
      and pg_column_size(props) <= 2048
      and public.analytics_props_closed(props)
    ),
  -- A device may stay offline for a while, never for months, and its clock is never days ahead.
  check (occurred_at between received_at - interval '30 days' and received_at + interval '1 day')
);

-- Serves forget_analytics and the latest look per install (analytics_looks_in_use).
create index if not exists analytics_events_install_id_idx
  on public.analytics_events (install_id, occurred_at desc);
create index if not exists analytics_events_occurred_at_idx on public.analytics_events (occurred_at);

alter table public.analytics_events enable row level security;
revoke all on table public.analytics_events from anon, authenticated;

-- What stays after 13 months: totals per month, with no install id.
create table if not exists public.analytics_monthly (
  month date not null,
  name text not null,
  role text not null,
  platform text not null,
  locale text not null,
  screen text not null,
  look text not null,
  events int not null,
  installs int not null,
  squads int not null,
  primary key (month, name, role, platform, locale, screen, look)
);

alter table public.analytics_monthly enable row level security;
revoke all on table public.analytics_monthly from anon, authenticated;

-- Mirrors ANALYTICS_BATCH_MAX in analytics.constants.ts (50 events per call).
create or replace function public.track_events(p_events jsonb)
returns int
language plpgsql security definer set search_path = public
as $$
declare
  v_event jsonb;
  v_rows int;
  v_count int := 0;
begin
  if p_events is null or jsonb_typeof(p_events) <> 'array' then
    raise exception 'invalid events';
  end if;
  if jsonb_array_length(p_events) > 50 then
    raise exception 'too many events';
  end if;
  if pg_column_size(p_events) > 131072 then
    raise exception 'events too large';
  end if;
  for v_event in select value from jsonb_array_elements(p_events) loop
    begin
      insert into public.analytics_events (
        id, name, occurred_at, install_id, session_id, role, squad_code,
        look, locale, platform, app_version, screen, props
      )
      values (
        (v_event->>'id')::uuid,
        v_event->>'name',
        (v_event->>'occurred_at')::timestamptz,
        (v_event->>'install_id')::uuid,
        (v_event->>'session_id')::uuid,
        v_event->>'role',
        v_event->>'squad_code',
        v_event->>'look',
        v_event->>'locale',
        v_event->>'platform',
        v_event->>'app_version',
        v_event->>'screen',
        coalesce(v_event->'props', '{}'::jsonb)
      )
      on conflict (id) do nothing;
      get diagnostics v_rows = row_count;
      v_count := v_count + v_rows;
    exception when others then
      -- A malformed event is dropped alone: it never blocks the rest of the batch, nor
      -- the device's queue, which would otherwise retry it forever.
      null;
    end;
  end loop;
  return v_count;
end;
$$;

create or replace function public.forget_analytics(p_install_id uuid)
returns int
language plpgsql security definer set search_path = public
as $$
declare
  v_count int;
begin
  if p_install_id is null then
    raise exception 'invalid install id';
  end if;
  delete from public.analytics_events where install_id = p_install_id;
  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

revoke all on function public.track_events(jsonb) from public;
revoke all on function public.forget_analytics(uuid) from public;
grant execute on function public.track_events(jsonb) to anon, authenticated;
grant execute on function public.forget_analytics(uuid) to anon, authenticated;

-- Nightly: refresh the totals of this month and the last one, then delete what is older than
-- 13 months. Rerunning it the same night changes nothing.
create or replace function public.analytics_nightly()
returns void
language plpgsql security definer set search_path = public
as $$
begin
  insert into public.analytics_monthly (
    month, name, role, platform, locale, screen, look, events, installs, squads
  )
  select
    date_trunc('month', occurred_at)::date,
    name, role, platform, locale, screen, look,
    count(*),
    count(distinct install_id),
    count(distinct squad_code)
  from public.analytics_events
  where occurred_at >= date_trunc('month', now()) - interval '1 month'
  group by 1, 2, 3, 4, 5, 6, 7
  on conflict (month, name, role, platform, locale, screen, look) do update
    set events = excluded.events, installs = excluded.installs, squads = excluded.squads;

  -- Mirrors ANALYTICS_RETENTION_MONTHS in analytics.constants.ts, shown in the privacy copy.
  delete from public.analytics_events where occurred_at < now() - interval '13 months';
end;
$$;

revoke all on function public.analytics_nightly() from public, anon, authenticated;

create extension if not exists pg_cron with schema pg_catalog;
grant usage on schema cron to postgres;
-- A job with the same name is replaced, so the schedule is set once however often this runs.
select cron.schedule('analytics-nightly', '17 3 * * *', 'select public.analytics_nightly()');

-- Ready-made views for the SQL editor (docs/ai/backend/README.md, "Analytics"). They run
-- with the caller's rights and have no grants, so the browser cannot read them either.

create or replace view public.analytics_user_types with (security_invoker = true) as
select role, platform, locale, screen, count(distinct install_id) as installs
from public.analytics_events
where occurred_at >= now() - interval '30 days'
group by role, platform, locale, screen;

create or replace view public.analytics_looks_in_use with (security_invoker = true) as
select look, count(*) as installs
from (
  select distinct on (install_id) install_id, look
  from public.analytics_events
  where occurred_at >= now() - interval '30 days'
  order by install_id, occurred_at desc
) latest
group by look;

create or replace view public.analytics_look_changes with (security_invoker = true) as
select
  occurred_at::date as day,
  props->>'from' as from_look,
  props->>'to' as to_look,
  props->>'source' as source,
  count(*) as changes
from public.analytics_events
where name = 'look_changed'
group by 1, 2, 3, 4;

create or replace view public.analytics_look_offers with (security_invoker = true) as
select
  look,
  count(*) filter (where name = 'look_offer_shown') as shown,
  count(*) filter (where name = 'look_offer_answered' and (props->>'kept')::boolean) as kept,
  count(*) filter (where name = 'look_offer_answered' and not (props->>'kept')::boolean) as changed
from public.analytics_events
where name in ('look_offer_shown', 'look_offer_answered')
group by look;

create or replace view public.analytics_activity with (security_invoker = true) as
select
  occurred_at::date as day,
  count(*) filter (where name = 'block_started') as blocks_started,
  count(*) filter (where name = 'block_finished') as blocks_finished,
  count(*) filter (where name = 'block_aborted') as blocks_aborted,
  count(distinct squad_code) as active_squads,
  count(distinct install_id) as active_installs
from public.analytics_events
group by 1;

create or replace view public.analytics_block_setups with (security_invoker = true) as
select
  (props->>'difficulty')::int as difficulty,
  (props->>'block_duration_s')::int as block_duration_s,
  (props->>'game_duration_s')::int as game_duration_s,
  (props->>'games')::int as games,
  (props->>'time_pressure')::boolean as time_pressure,
  (props->>'distractors')::boolean as distractors,
  count(*) as blocks
from public.analytics_events
where name = 'block_started'
group by 1, 2, 3, 4, 5, 6;

create or replace view public.analytics_config_changes with (security_invoker = true) as
select changed.parameter, count(*) as publishes
from public.analytics_events e
-- Guarded anyway: the view keeps working even if a row ever holds something else there.
cross join lateral jsonb_array_elements_text(
  case when jsonb_typeof(e.props->'changed') = 'array' then e.props->'changed' else '[]'::jsonb end
) as changed(parameter)
where e.name = 'config_published'
group by changed.parameter;

revoke all on table
  public.analytics_user_types,
  public.analytics_looks_in_use,
  public.analytics_look_changes,
  public.analytics_look_offers,
  public.analytics_activity,
  public.analytics_block_setups,
  public.analytics_config_changes
from anon, authenticated;
