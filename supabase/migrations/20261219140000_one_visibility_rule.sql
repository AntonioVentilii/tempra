-- One visibility rule (accounts correction 6, docs/ai/accounts-and-plans.md, "Who sees what"). A
-- person's result is seen by a coach only when may_see_result says so, and every read of results
-- asks it:
-- - it was played in the athlete's link with that coach while the link lasts, or the coach is an
--   assistant of the squad the athlete is in now;
-- - it was played before the link, and the athlete shares their earlier history with that coach.
-- When the link ends the coach stops seeing the athlete, and their results leave the squad's roster.
-- Results sent without an account are names in a squad: the squad's coaches see them as before.
-- Not yet here: the archive a former coach may be granted, which needs the athlete's permission
-- first (a later PR adds both).
-- Not applied yet: to project znhomweyvdkkhvgcnvdc as `one_visibility_rule`, after Antonio's yes,
-- and after `results_of_the_person`.

-- Whether a coach may see a person's result: the one rule. A link counts while it lasts (active or
-- paused); a paused link records no new results, so the coach sees none of them.
create or replace function public.may_see_result(p_viewer uuid, p_result public.results)
returns boolean
language sql set search_path = public stable
as $$
  select p_viewer is not null and p_result.user_id is not null and exists (
    select 1 from public.coaching_links l
    where l.athlete_id = p_result.user_id
      and l.status <> 'ended'
      and (
        l.coach_id = p_viewer
        or exists (select 1 from public.squad_members m where m.squad_id = l.squad_id and m.user_id = p_viewer)
      )
      and (l.id = p_result.link_id or (l.shares_history and p_result.created_at < l.started_at))
  );
$$;

-- What a squad's coaches read of its results: the names sent without an account, and what the
-- caller may see of the athletes whose link is in the squad now.
create or replace function public.squad_results(p_squad uuid)
returns setof public.results
language sql set search_path = public stable
as $$
  select r.* from public.results r
  where r.squad_id = p_squad and r.user_id is null
  union all
  select r.* from public.results r
  join public.coaching_links l on l.athlete_id = r.user_id
  where l.squad_id = p_squad and l.status <> 'ended' and public.may_see_result(auth.uid(), r);
$$;

revoke all on function public.may_see_result(uuid, public.results) from public, anon, authenticated;
revoke all on function public.squad_results(uuid) from public, anon, authenticated;

create or replace function public.list_results(p_code text, p_coach_key text, p_limit int default 200)
returns setof public.results
language sql security definer set search_path = public stable
as $$
  select r.* from public.squad_results((select public.coached_squad_id(p_code, p_coach_key))) r
  order by r.created_at desc
  limit least(coalesce(p_limit, 200), 1000);
$$;

-- The roster: the names without an account from squad_progress, and each athlete linked in the squad
-- over what the caller may see of them.
create or replace function public.athlete_totals(p_code text, p_coach_key text)
returns table (athlete text, xp int, blocks int)
language sql security definer set search_path = public stable
as $$
  with squad as (select public.coached_squad_id(p_code, p_coach_key) as id)
  select p.athlete, p.xp, p.blocks
  from public.squad_progress p, squad
  where p.squad_id = squad.id
  union all
  select r.athlete, least(sum(r.score), 2147483647)::int, count(*)::int
  from squad, public.squad_results(squad.id) r
  where r.user_id is not null
  group by r.athlete;
$$;
