-- Limits on what a block adds up to (stage 3, PR D, after 20261216090000_progress.sql). Anyone with a
-- squad's code may send a block, so one score is bounded and the running totals stop at the largest
-- int instead of failing: a total that overflowed would refuse every later block of that name, or
-- of that person. A block of the app scores 10 points per right answer (`POINTS_PER_CORRECT` in
-- src/lib/utils/scoring.utils.ts), far below the bound. Same functions, same parameters.
-- Not applied yet: to project znhomweyvdkkhvgcnvdc as `progress_limits`, after Antonio's yes.

-- As in 20261216090000_progress.sql, with the totals stopping at the largest int.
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
  on conflict (squad_id, athlete) do update
  set xp = least(p.xp::bigint + excluded.xp, 2147483647)::int, blocks = p.blocks + 1;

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

-- As before, adding up in bigint and never below zero: a total that stopped at the bound is
-- smaller than the blocks it lost.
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
    group by squad_id, athlete
  ) g
  where p.squad_id = g.squad_id and p.athlete = g.athlete;

  delete from public.squad_progress p
  using (select distinct squad_id, athlete from gone) g
  where p.squad_id = g.squad_id and p.athlete = g.athlete and p.blocks <= 0;
  return null;
end;
$$;

revoke all on function public.count_block() from public, anon, authenticated;
revoke all on function public.uncount_blocks() from public, anon, authenticated;

-- As in 20261216090000_progress.sql, with one block's score bounded.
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
  if p_score is null or p_score < 0 or p_score > 100000 then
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
