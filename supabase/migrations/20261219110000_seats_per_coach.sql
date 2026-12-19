-- Seats per coach (accounts correction 3, docs/ai/accounts-and-plans.md). A coach holds at most
-- coach_seats() athletes over every link they have, in any of their squads or without one, instead
-- of a number per squad: the plans (PR F) will give each coach theirs. An active link takes a seat;
-- a paused or ended one does not. The count lives in one function and is checked in one trigger, on
-- the links; a squad's people show its owner's seats, since the owner is the coach of its athletes.
-- Not applied yet: to project znhomweyvdkkhvgcnvdc as `seats_per_coach`, after Antonio's yes.

-- How many athletes a coach holds: the one place the number lives, until the plans (PR F) decide it.
create or replace function public.coach_seats()
returns int
language sql immutable set search_path = public
as $$
  select 30;
$$;

-- The athletes a coach holds now: their active links.
create or replace function public.coach_athletes(p_coach uuid)
returns int
language sql set search_path = public stable
as $$
  select count(*)::int from public.coaching_links where coach_id = p_coach and status = 'active';
$$;

-- Whether the coach's athletes take every seat: the trigger refuses one more, the app shows it.
create or replace function public.coach_full(p_coach uuid)
returns boolean
language sql set search_path = public stable
as $$
  select public.coach_athletes(p_coach) >= public.coach_seats();
$$;

-- A link that becomes active takes a seat of its coach, wherever the athlete trains. The coach is
-- locked first (a transaction lock on their id, since a coach has no row of their own), so two
-- people cannot take the last seat at once.
create or replace function public.link_seat_check()
returns trigger
language plpgsql set search_path = public
as $$
begin
  if new.status <> 'active' or new.coach_id is null
    or (tg_op = 'UPDATE' and old.status = 'active' and old.coach_id = new.coach_id) then
    return new;
  end if;
  perform pg_advisory_xact_lock(hashtextextended('coach_seats:' || new.coach_id::text, 0));
  if public.coach_full(new.coach_id) then
    raise exception 'coach full' using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

drop trigger if exists coaching_links_seats on public.coaching_links;
create trigger coaching_links_seats before insert or update of status, coach_id on public.coaching_links
  for each row execute function public.link_seat_check();

revoke all on function public.coach_seats() from public, anon, authenticated;
revoke all on function public.coach_athletes(uuid) from public, anon, authenticated;
revoke all on function public.coach_full(uuid) from public, anon, authenticated;
revoke all on function public.link_seat_check() from public, anon, authenticated;

-- Who is in the squad, with the seats of its owner, who coaches its athletes.
create or replace function public.squad_people(p_code text, p_coach_key text)
returns jsonb
language plpgsql security definer set search_path = public stable
as $$
declare
  v_id uuid := public.coached_squad_id(p_code, p_coach_key);
  v_owner boolean := public.owned_squad_id(p_code, p_coach_key) is not null;
  v_owner_id uuid;
begin
  if v_id is null then
    raise exception 'unauthorized';
  end if;
  select s.owner_id into v_owner_id from public.squads s where s.id = v_id;
  return jsonb_build_object(
    'seats', public.coach_seats(),
    'athletes', public.coach_athletes(v_owner_id),
    'full', public.coach_full(v_owner_id),
    'owner', v_owner,
    'invitable', (
      select coalesce(jsonb_agg(r.role order by r.role), '[]'::jsonb)
      from (values ('athlete'), ('coach')) r (role)
      where public.may_invite(r.role, v_owner_id is not null, v_owner)
    ),
    'invites', (
      select coalesce(jsonb_object_agg(i.role, i.token), '{}'::jsonb)
      from public.squad_invites i
      where i.squad_id = v_id and (i.role = 'athlete' or v_owner)
    ),
    'members', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'user_id', x.user_id,
        'name', coalesce(p.display_name, p.handle),
        'role', x.role,
        'owner', x.user_id is not distinct from v_owner_id,
        'removable', public.removable_member(x.role, x.user_id is not distinct from v_owner_id, v_owner),
        'since', x.since
      ) order by x.since), '[]'::jsonb)
      from (
        select m.user_id, 'coach'::text as role, m.joined_at as since
        from public.squad_members m where m.squad_id = v_id
        union all
        select l.athlete_id, 'athlete'::text, l.started_at
        from public.coaching_links l where l.squad_id = v_id and l.status <> 'ended'
      ) x
      left join public.profiles p on p.user_id = x.user_id
    ),
    'requests', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'user_id', r.user_id,
        'name', coalesce(p.display_name, p.handle),
        'since', r.requested_at
      ) order by r.requested_at), '[]'::jsonb)
      from public.squad_join_requests r
      left join public.profiles p on p.user_id = r.user_id
      where r.squad_id = v_id
    )
  );
end;
$$;

drop function if exists public.squad_full(uuid);
drop function if exists public.squad_athletes(uuid);
drop function if exists public.squad_athlete_seats();
