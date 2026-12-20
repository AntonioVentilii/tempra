-- Results belong to the person (accounts correction 5, docs/ai/accounts-and-plans.md). A result
-- sent with an account is the person's: it follows them from coach to coach, and nobody else
-- deletes it, the coach included; it goes only with the account. So its squad is optional: deleting
-- the squad leaves it without one (`on delete set null`), and a person may train with no squad at
-- all (an avulso athlete, or nobody's athlete). Every result records the coaching link it was played
-- in, when the person had one then. Results sent without an account stay as they are, a name
-- in a squad: deleting the squad or the athlete's name deletes them, and they are the only ones the
-- coach's roster by name (`squad_progress`) counts.
-- A block sent twice is still stored once: by name in its squad without an account, by the person
-- with one (`results_once_*`).
-- Not applied yet: to project znhomweyvdkkhvgcnvdc as `results_of_the_person`, after Antonio's yes,
-- and after `progress_limits`, whose functions this one builds on.

alter table public.results alter column squad_id drop not null;
alter table public.results alter column code drop not null;
alter table public.results drop constraint if exists results_squad_id_fkey;
alter table public.results add constraint results_squad_id_fkey
  foreign key (squad_id) references public.squads (id) on delete set null;
-- A result without an account is only a name in a squad: it always has one.
alter table public.results drop constraint if exists results_owned;
alter table public.results add constraint results_owned check (user_id is not null or squad_id is not null);

alter table public.results add column if not exists link_id uuid
  references public.coaching_links (id) on delete set null;
create index if not exists results_link_idx on public.results (link_id) where link_id is not null;
-- When the block was played, by the device's clock and never later than its arrival: a block played
-- offline arrives later, and the link it belongs to is the one of that time.
alter table public.results add column if not exists played_at timestamptz;
update public.results set played_at = created_at where played_at is null;
alter table public.results alter column played_at set default now();
alter table public.results alter column played_at set not null;
-- A squad's results: its roster, and what a squad's deletion leaves without it.
create index if not exists results_squad_idx on public.results (squad_id) where squad_id is not null;

drop index if exists public.results_once_idx;
create unique index if not exists results_once_anonymous_idx
  on public.results (squad_id, athlete, (params->>'at')) where user_id is null and params ? 'at';
create unique index if not exists results_once_person_idx
  on public.results (user_id, (params->>'at')) where user_id is not null and params ? 'at';

-- A squad deleted takes its results by name along; the people's stay, without the squad.
create or replace function public.squad_drop_anonymous_results()
returns trigger
language plpgsql set search_path = public
as $$
begin
  delete from public.results where squad_id = old.id and user_id is null;
  return old;
end;
$$;

drop trigger if exists squads_drop_anonymous_results on public.squads;
create trigger squads_drop_anonymous_results before delete on public.squads
  for each row execute function public.squad_drop_anonymous_results();

revoke all on function public.squad_drop_anonymous_results() from public, anon, authenticated;

-- As in 20261216120000_progress_limits.sql, with the roster by name counting only results without
-- an account.
create or replace function public.count_block()
returns trigger
language plpgsql set search_path = public
as $$
declare
  v_today date := (new.created_at at time zone 'utc')::date;
  v_day date := v_today;
  v_best int;
begin
  if new.user_id is null then
    insert into public.squad_progress as p (squad_id, athlete, xp, blocks)
    values (new.squad_id, new.athlete, new.score, 1)
    on conflict (squad_id, athlete) do update
    set xp = least(p.xp::bigint + excluded.xp, 2147483647)::int, blocks = p.blocks + 1;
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
    xp = least(p.xp::bigint + excluded.xp, 2147483647)::int,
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

-- As in 20261216120000_progress_limits.sql, over the deleted results without an account only.
create or replace function public.uncount_blocks()
returns trigger
language plpgsql set search_path = public
as $$
begin
  update public.squad_progress p
  set xp = greatest(p.xp - g.xp, 0)::int, blocks = p.blocks - g.blocks
  from (
    select squad_id, athlete, sum(score) as xp, count(*)::int as blocks
    from gone
    where user_id is null
    group by squad_id, athlete
  ) g
  where p.squad_id = g.squad_id and p.athlete = g.athlete;

  delete from public.squad_progress p
  using (select distinct squad_id, athlete from gone where user_id is null) g
  where p.squad_id = g.squad_id and p.athlete = g.athlete and p.blocks <= 0;
  return null;
end;
$$;

revoke all on function public.count_block() from public, anon, authenticated;
revoke all on function public.uncount_blocks() from public, anon, authenticated;

-- The roster by name, counted again from the results without an account alone.
delete from public.squad_progress;
insert into public.squad_progress (squad_id, athlete, xp, blocks)
select r.squad_id, r.athlete, least(sum(r.score), 2147483647)::int, count(*)::int
from public.results r
where r.user_id is null
group by r.squad_id, r.athlete;

-- The person's link in that squad (or with no squad) at a moment: the one that had started and not
-- yet ended, the latest if two touch. Ended links count, so a block played before a switch and sent
-- after it still belongs to the link it was played in.
create or replace function public.link_at(p_athlete uuid, p_squad uuid, p_at timestamptz)
returns uuid
language sql set search_path = public stable
as $$
  select l.id from public.coaching_links l
  where l.athlete_id = p_athlete and l.squad_id is not distinct from p_squad
    and l.started_at <= p_at and (l.ended_at is null or l.ended_at > p_at)
  order by l.started_at desc
  limit 1;
$$;

revoke all on function public.link_at(uuid, uuid, timestamptz) from public, anon, authenticated;

-- The person's results stored before this: the link they were played in, from the links made of
-- the squads' members.
update public.results r
set link_id = public.link_at(r.user_id, r.squad_id, r.played_at)
where r.user_id is not null and r.link_id is null;

-- A block: by name in a squad without an account; with one, the person's, in the squad of the code
-- if any (none for someone training without a squad) and in the link they had there when they
-- played it: the squad's link, or an avulso link for a block played without a squad. A second send of the same block answers the first row.
create or replace function public.submit_result(
  p_code text, p_athlete text, p_game text, p_difficulty int, p_score int,
  p_accuracy numeric, p_mean_rt_ms int, p_trials int, p_duration_ms int, p_params jsonb
)
returns uuid
language plpgsql security definer set search_path = public
as $$
declare
  v_squad uuid;
  v_code text := upper(trim(p_code));
  v_played timestamptz := now();
  v_link uuid;
  v_result uuid;
begin
  if pg_input_is_valid(p_params->>'at', 'timestamptz') then
    v_played := least((p_params->>'at')::timestamptz, now());
  end if;
  if p_code is null and auth.uid() is null then
    raise exception 'unknown squad';
  end if;
  if p_code is not null then
    select id into v_squad from public.squads where code = v_code;
    if v_squad is null then
      raise exception 'unknown squad';
    end if;
  end if;
  if p_athlete is null or length(trim(p_athlete)) = 0 or length(p_athlete) > 40 then
    raise exception 'invalid athlete name';
  end if;
  if p_game is null or length(p_game) = 0 or length(p_game) > 40 then
    raise exception 'invalid game';
  end if;
  if p_score is null or p_score < 0 or p_score > 100000 then
    raise exception 'invalid score';
  end if;
  if p_params is not null and pg_column_size(p_params) > 16384 then
    raise exception 'params too large';
  end if;
  if auth.uid() is not null then
    v_link := public.link_at(auth.uid(), v_squad, v_played);
  end if;
  -- A second send of the block hits one of the two `results_once_*` indexes and stores nothing.
  insert into public.results (squad_id, code, athlete, game, difficulty, score, accuracy, mean_rt_ms, trials, duration_ms, params, user_id, link_id, played_at)
  values (v_squad, v_code, trim(p_athlete), p_game, p_difficulty, p_score, p_accuracy, p_mean_rt_ms, p_trials, p_duration_ms, coalesce(p_params, '{}'::jsonb), auth.uid(), v_link, v_played)
  on conflict do nothing
  returning id into v_result;
  -- Already stored by an earlier send: answer with that row, as the first send would have.
  if v_result is null then
    select r.id into v_result from public.results r
    where r.params->>'at' = p_params->>'at'
      and r.user_id is not distinct from auth.uid()
      and (r.user_id is not null or (r.squad_id = v_squad and r.athlete = trim(p_athlete)));
  end if;
  return v_result;
end;
$$;

-- The coach deletes an athlete's results by name: those without an account only, which are not
-- anybody's. A person's results are theirs.
create or replace function public.delete_athlete_results(p_code text, p_coach_key text, p_athlete text)
returns int
language plpgsql security definer set search_path = public
as $$
declare
  v_id uuid;
  v_count int;
begin
  if p_athlete is null or length(trim(p_athlete)) = 0 or length(p_athlete) > 40 then
    raise exception 'invalid athlete name';
  end if;
  v_id := public.coached_squad_id(p_code, p_coach_key);
  if v_id is null then
    raise exception 'unauthorized';
  end if;
  delete from public.results where squad_id = v_id and athlete = trim(p_athlete) and user_id is null;
  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

-- The coach's roster: the names without an account, kept in squad_progress, and the people who sent
-- results to the squad with their account, added up from those results. Correction 6 replaces the
-- second half with what the coach may see of each person.
create or replace function public.athlete_totals(p_code text, p_coach_key text)
returns table (athlete text, xp int, blocks int)
language sql security definer set search_path = public stable
as $$
  -- A name sent both with and without an account is one row of the roster, as the app groups it.
  with squad as (select public.coached_squad_id(p_code, p_coach_key) as id),
  parts as (
    select p.athlete, p.xp::bigint as xp, p.blocks
    from public.squad_progress p, squad
    where p.squad_id = squad.id
    union all
    select r.athlete, sum(r.score), count(*)::int
    from public.results r, squad
    where r.squad_id = squad.id and r.user_id is not null
    group by r.athlete
  )
  select athlete, least(sum(xp), 2147483647)::int, sum(blocks)::int from parts group by athlete;
$$;
