-- One visibility rule (accounts correction 6, docs/ai/accounts-and-plans.md, "Who sees what"). A
-- person's result is seen by a coach only when one of the athlete's links shows it (link_shows), and
-- every read of results asks it, for one coach (may_see_result) or for a squad (squad_results):
-- - it was played in the athlete's link with that coach while the link lasts, or the coach is an
--   assistant of the squad the athlete is in now;
-- - it was played before the link, and the athlete shares their earlier history with that coach.
-- When the link ends the coach stops seeing the athlete, and their results leave the squad's roster.
-- Results sent without an account are names in a squad: the squad's coaches see them as before.
-- Not yet here: the archive a former coach may be granted, which needs the athlete's permission
-- first (a later PR adds both).
-- Not applied yet: to project znhomweyvdkkhvgcnvdc as `one_visibility_rule`, after Antonio's yes,
-- and after `results_of_the_person`.

-- Which of a person's results a link of theirs shows: those played in it, and the ones played
-- before it when the athlete shares them. Both go by when the block was played, not when it arrived. The one rule, which may_see_result and squad_results apply.
create or replace function public.link_shows(p_link public.coaching_links, p_result public.results)
returns boolean
language sql set search_path = public immutable
as $$
  select p_link.athlete_id = p_result.user_id
    and p_link.status <> 'ended'
    and (p_link.id = p_result.link_id or (p_link.shares_history and p_result.played_at < p_link.started_at));
$$;

-- Whether a coach may see a person's result: a live link of the athlete with them, or in a squad
-- they assist, shows it. A link counts while it lasts (active or paused); a paused link records no
-- new results, so the coach sees none of them.
create or replace function public.may_see_result(p_viewer uuid, p_result public.results)
returns boolean
language sql set search_path = public stable
as $$
  select exists (
    select 1 from public.coaching_links l
    where l.athlete_id = p_result.user_id
      and (
        l.coach_id = p_viewer
        or exists (select 1 from public.squad_members m where m.squad_id = l.squad_id and m.user_id = p_viewer)
      )
      and public.link_shows(l, p_result)
  );
$$;

-- What a squad's coaches read of its results, once the caller is known to coach it: the names sent
-- without an account, and what the links in the squad now show of their athletes.
create or replace function public.squad_results(p_squad uuid)
returns setof public.results
language sql set search_path = public stable
as $$
  select r.* from public.results r
  where r.squad_id = p_squad and r.user_id is null
  union all
  select r.* from public.coaching_links l
  join public.results r on r.user_id = l.athlete_id
  where l.squad_id = p_squad and l.status <> 'ended' and public.link_shows(l, r);
$$;

revoke all on function public.link_shows(public.coaching_links, public.results) from public, anon, authenticated;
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
  -- A name sent both with and without an account is one row of the roster, as the app groups it.
  with squad as (select public.coached_squad_id(p_code, p_coach_key) as id),
  parts as (
    select p.athlete, p.xp::bigint as xp, p.blocks
    from public.squad_progress p, squad
    where p.squad_id = squad.id
    union all
    select r.athlete, sum(r.score), count(*)::int
    from squad, public.squad_results(squad.id) r
    where r.user_id is not null
    group by r.athlete
  )
  select athlete, least(sum(xp), 2147483647)::int, sum(blocks)::int from parts group by athlete;
$$;
