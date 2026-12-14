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
