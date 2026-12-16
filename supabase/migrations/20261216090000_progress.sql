-- Results and progress tied to the person (stage 3, PR D). A result saved by someone signed in
-- carries their account beside the squad and the name of today. Progress becomes two tables kept
-- up to date as each block is stored, instead of a sum over every result on each read, so it stays
-- cheap with years of history:
-- - `progress`, one row per person: what they have done wherever they played, for themselves
--   (`my_progress`). It never falls: a coach deleting results in their squad leaves it.
-- - `squad_progress`, one row per name in a squad: what the coach's roster shows (`athlete_totals`,
--   same name and parameters as before). Each coach sees only what was done in their squad.
-- The rules of 20261214120000_athlete_totals.sql hold: a block sent twice is stored, and counted,
-- once (`results_once_idx`: the second insert does nothing, so no trigger fires), and no score
-- falls below zero. The arithmetic mirrors `withBlock` in src/lib/utils/progress.utils.ts.
-- Backfill: the coach's totals from every result, as `athlete_totals` added them up until now. No
-- result carries an account before this migration, so there is no person's progress to fill;
-- matching today's names to accounts is PR E's.
-- Applied to project znhomweyvdkkhvgcnvdc on 2026-12-16 as `progress`.

-- A person's results go with their account, as their profile does; results sent by name stay.
alter table public.results add column if not exists user_id uuid references auth.users (id) on delete cascade;
create index if not exists results_user_idx on public.results (user_id) where user_id is not null;

create table if not exists public.progress (
  user_id uuid primary key references auth.users (id) on delete cascade,
  xp int not null default 0,
  blocks int not null default 0,
  -- The best Tempra index, none before a block that carries one.
  best int,
  -- The latest day played on the person's calendar, and how many days in a row end there.
  day date,
  streak int not null default 0,
  updated_at timestamptz not null default now()
);

create table if not exists public.squad_progress (
  squad_id uuid not null references public.squads (id) on delete cascade,
  athlete text not null,
  xp int not null default 0,
  blocks int not null default 0,
  primary key (squad_id, athlete)
);

alter table public.progress enable row level security;
alter table public.squad_progress enable row level security;
revoke all on table public.progress from anon, authenticated;
revoke all on table public.squad_progress from anon, authenticated;

-- One block stored: its squad's name and, signed in, its person count it. The day of the block is
-- the one on the athlete's calendar, which the app sends (`day`, YYYY-MM-DD); apps from before send
-- none and get the server's, and none is past tomorrow, wherever the device is. A day after the
-- latest lengthens the streak, a later one starts it again, an earlier one (a block sent late)
-- leaves it. The values from params are checked in statements of their own: inside one query
-- Postgres may cast them before the check.
create or replace function public.count_block()
returns trigger
language plpgsql set search_path = public
as $$
declare
  v_today date := (new.created_at at time zone 'utc')::date;
  v_day date := v_today;
  v_best int;
begin
  insert into public.squad_progress as p (squad_id, athlete, xp, blocks)
  values (new.squad_id, new.athlete, new.score, 1)
  on conflict (squad_id, athlete) do update set xp = p.xp + excluded.xp, blocks = p.blocks + 1;

  if new.user_id is null then
    return null;
  end if;

  if new.params->>'day' ~ '^\d{4}-\d{2}-\d{2}$' and pg_input_is_valid(new.params->>'day', 'date') then
    v_day := least((new.params->>'day')::date, v_today + 1);
  end if;
  if pg_input_is_valid(new.params->>'index', 'integer') then
    v_best := (new.params->>'index')::int;
  end if;

  insert into public.progress as p (user_id, xp, blocks, best, day, streak)
  values (new.user_id, new.score, 1, v_best, v_day, 1)
  on conflict (user_id) do update set
    xp = p.xp + excluded.xp,
    blocks = p.blocks + 1,
    best = greatest(p.best, excluded.best),
    streak = case
      when excluded.day = p.day + 1 then p.streak + 1
      when excluded.day > p.day then 1
      else p.streak
    end,
    day = greatest(p.day, excluded.day),
    updated_at = now();
  return null;
end;
$$;

-- Results deleted (by the coach, with their squad or with an account): the roster's totals lose
-- them, and a name with no block left leaves it. Per statement, so deleting an athlete's whole
-- history updates each name once. A person's own progress stays.
create or replace function public.uncount_blocks()
returns trigger
language plpgsql set search_path = public
as $$
begin
  update public.squad_progress p
  set xp = p.xp - g.xp, blocks = p.blocks - g.blocks
  from (
    select squad_id, athlete, sum(score)::int as xp, count(*)::int as blocks
    from gone
    group by squad_id, athlete
  ) g
  where p.squad_id = g.squad_id and p.athlete = g.athlete;

  delete from public.squad_progress p
  using (select distinct squad_id, athlete from gone) g
  where p.squad_id = g.squad_id and p.athlete = g.athlete and p.blocks <= 0;
  return null;
end;
$$;

create or replace trigger results_count after insert on public.results
  for each row execute function public.count_block();
create or replace trigger results_uncount after delete on public.results
  referencing old table as gone
  for each statement execute function public.uncount_blocks();

revoke all on function public.count_block() from public, anon, authenticated;
revoke all on function public.uncount_blocks() from public, anon, authenticated;

insert into public.squad_progress (squad_id, athlete, xp, blocks)
select r.squad_id, r.athlete, sum(r.score)::int, count(*)::int
from public.results r
group by r.squad_id, r.athlete
on conflict (squad_id, athlete) do nothing;

-- As before, plus the account of who sends it, if anyone is signed in.
create or replace function public.submit_result(
  p_code text, p_athlete text, p_game text, p_difficulty int, p_score int,
  p_accuracy numeric, p_mean_rt_ms int, p_trials int, p_duration_ms int, p_params jsonb
)
returns uuid
language plpgsql security definer set search_path = public
as $$
declare
  v_id uuid;
  v_result uuid;
begin
  select id into v_id from public.squads where code = upper(trim(p_code));
  if v_id is null then
    raise exception 'unknown squad';
  end if;
  if p_athlete is null or length(trim(p_athlete)) = 0 or length(p_athlete) > 40 then
    raise exception 'invalid athlete name';
  end if;
  if p_game is null or length(p_game) = 0 or length(p_game) > 40 then
    raise exception 'invalid game';
  end if;
  if p_score is null or p_score < 0 then
    raise exception 'invalid score';
  end if;
  if p_params is not null and pg_column_size(p_params) > 16384 then
    raise exception 'params too large';
  end if;
  insert into public.results (squad_id, code, athlete, game, difficulty, score, accuracy, mean_rt_ms, trials, duration_ms, params, user_id)
  values (v_id, upper(trim(p_code)), trim(p_athlete), p_game, p_difficulty, p_score, p_accuracy, p_mean_rt_ms, p_trials, p_duration_ms, coalesce(p_params, '{}'::jsonb), auth.uid())
  on conflict (squad_id, athlete, (params->>'at')) where params ? 'at' do nothing
  returning id into v_result;
  -- Already stored by an earlier send: answer with that row, as the first send would have.
  if v_result is null then
    select r.id into v_result from public.results r
    where r.squad_id = v_id and r.athlete = trim(p_athlete) and r.params->>'at' = p_params->>'at';
  end if;
  return v_result;
end;
$$;

-- The roster's totals, now read from the table instead of added up.
create or replace function public.athlete_totals(p_code text, p_coach_key text)
returns table (athlete text, xp int, blocks int)
language sql security definer set search_path = public stable
as $$
  select p.athlete, p.xp, p.blocks
  from public.squad_progress p
  where p.squad_id = (select public.coached_squad_id(p_code, p_coach_key));
$$;

-- The signed-in person's progress over every squad, or no row before their first block.
create or replace function public.my_progress()
returns table (xp int, blocks int, best int, day date, streak int)
language sql security definer set search_path = public stable
as $$
  select p.xp, p.blocks, p.best, p.day, p.streak from public.progress p where p.user_id = auth.uid();
$$;

-- Supabase grants every new function to anon too, which `from public` does not undo.
revoke all on function public.my_progress() from public, anon;
grant execute on function public.my_progress() to authenticated;
