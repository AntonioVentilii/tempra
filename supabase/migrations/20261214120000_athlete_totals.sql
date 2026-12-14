-- Applied to project znhomweyvdkkhvgcnvdc on 2026-12-14 as `athlete_totals`.
-- Every athlete's totals in a squad, for the coach, over all their results: the XP their blocks
-- earned (each block its score) and how many blocks. `list_results`
-- returns at most the latest 1000 rows; these count every one, so a level or a record never
-- falls as a squad grows. Read with the coach key, like the results themselves.
create or replace function public.athlete_totals(p_code text, p_coach_key text)
returns table (athlete text, xp int, blocks int)
language sql security definer set search_path = public stable
as $$
  select
    r.athlete,
    sum(r.score)::int,
    count(*)::int
  from public.results r
  join public.squads s on s.id = r.squad_id
  where s.code = upper(trim(p_code)) and s.coach_key = p_coach_key and r.code = s.code
  group by r.athlete;
$$;

revoke all on function public.athlete_totals(text, text) from public;
grant execute on function public.athlete_totals(text, text) to anon, authenticated;

-- Totals that never fall need every result counted once and never below zero. A result sent
-- twice (the outbox retries after an answer lost on the way back) is stored once: the time the
-- device gave the block, in params, identifies it within the athlete's squad; apps from before
-- send none and keep today's behaviour. A score below zero is refused.
create unique index if not exists results_once_idx
  on public.results (squad_id, athlete, (params->>'at'))
  where params ? 'at';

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
  insert into public.results (squad_id, code, athlete, game, difficulty, score, accuracy, mean_rt_ms, trials, duration_ms, params)
  values (v_id, upper(trim(p_code)), trim(p_athlete), p_game, p_difficulty, p_score, p_accuracy, p_mean_rt_ms, p_trials, p_duration_ms, coalesce(p_params, '{}'::jsonb))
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
