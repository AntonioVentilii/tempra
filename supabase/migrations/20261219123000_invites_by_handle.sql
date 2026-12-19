-- Invites by handle (accounts correction 4, the second half; docs/ai/accounts-and-plans.md,
-- "Joining a coach"). A coach invites one person by their handle: into a squad of theirs (any coach
-- of the squad may, for its owner) or with no squad at all, as an avulso athlete such as a personal
-- trainer's client. The invite shows in the athlete's app, which accepts it, with the same answer
-- about earlier results and the same rules as a squad's link (accept_coach, shared with join_squad),
-- or declines it. One invite per coach and athlete, the latest. The coach also sees, outside any
-- squad, the athletes they hold without one, the invites they sent and those waiting for a seat.
-- Not applied yet: to project znhomweyvdkkhvgcnvdc as `invites_by_handle`, after Antonio's yes, and
-- after `explicit_accept`.

alter domain public.audit_action drop constraint if exists audit_action_check;
alter domain public.audit_action add constraint audit_action_check check (value in (
  'invite_created', 'invite_revoked', 'invite_used',
  'invite_sent', 'invite_cancelled', 'invite_declined',
  'join_requested', 'join_accepted', 'join_declined',
  'member_removed',
  'link_started', 'link_ended', 'link_moved',
  'history_answered'
));

create table if not exists public.coach_invites (
  id uuid primary key default gen_random_uuid(),
  coach_id uuid not null references auth.users (id) on delete cascade,
  athlete_id uuid not null references auth.users (id) on delete cascade,
  -- The squad it invites into, none for an avulso athlete; the squad going takes the invite along.
  squad_id uuid references public.squads (id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (coach_id, athlete_id),
  constraint coach_invites_not_self check (coach_id <> athlete_id)
);

create index if not exists coach_invites_athlete_idx on public.coach_invites (athlete_id);
create index if not exists coach_invites_squad_idx on public.coach_invites (squad_id) where squad_id is not null;

alter table public.coach_invites enable row level security;
revoke all on table public.coach_invites from anon, authenticated;

-- The signed-in athlete accepts a coach, into a squad of theirs or none, with their answer about
-- earlier results: `member` when they are in (already, moved to the squad when the coach is already
-- theirs, or now, ending the link they had), `waiting` when the coach has no seat left. Every accept
-- goes through here.
create or replace function public.accept_coach(p_coach uuid, p_squad uuid, p_shares boolean, p_shown text)
returns text
language plpgsql set search_path = public
as $$
declare
  v_link record;
begin
  select l.id, l.coach_id, l.squad_id into v_link from public.coaching_links l
  where l.athlete_id = auth.uid() and l.status <> 'ended';
  if v_link.coach_id = p_coach and v_link.squad_id is not distinct from p_squad then
    return 'member';
  end if;
  -- Already waiting for this coach there: a second accept changes nothing.
  if exists (
    select 1 from public.coaching_waits w
    where w.athlete_id = auth.uid() and w.coach_id = p_coach and w.squad_id is not distinct from p_squad
  ) then
    return 'waiting';
  end if;
  if p_shares is null then
    raise exception 'history answer required';
  end if;
  perform public.check_shown(p_shown);
  perform public.audit_history(p_squad, p_shares, p_shown);
  if v_link.coach_id = p_coach then
    update public.coaching_links set squad_id = p_squad, shares_history = p_shares where id = v_link.id;
    perform public.audit(
      'link_moved', p_squad => p_squad, p_subject => auth.uid(),
      p_details => jsonb_build_object('link', v_link.id, 'from', v_link.squad_id)
    );
    return 'member';
  end if;
  begin
    perform public.start_link(p_coach, auth.uid(), p_squad, p_shares);
  exception
    when check_violation then
      insert into public.coaching_waits (athlete_id, coach_id, squad_id, shares_history)
      values (auth.uid(), p_coach, p_squad, p_shares)
      on conflict (athlete_id) do update
      set coach_id = excluded.coach_id, squad_id = excluded.squad_id,
          shares_history = excluded.shares_history, since = now();
      perform public.audit('join_requested', p_squad => p_squad, p_details => jsonb_build_object('coach', p_coach));
      return 'waiting';
  end;
  return 'member';
end;
$$;

revoke all on function public.accept_coach(uuid, uuid, boolean, text) from public, anon, authenticated;

-- As in 20261219120000_explicit_accept.sql, the athlete's accept now through accept_coach.
create or replace function public.join_squad(p_token text, p_shares_history boolean, p_shown text)
returns table (code text, name text, role text, status text)
language plpgsql security definer set search_path = public
as $$
declare
  v_invite record;
  v_status text;
begin
  if auth.uid() is null then
    raise exception 'not signed in';
  end if;
  if not exists (select 1 from public.profiles p where p.user_id = auth.uid()) then
    raise exception 'no profile';
  end if;
  -- Locked while it is used: a second use of a coach link waits, then finds it gone.
  select i.squad_id, i.role, s.code, s.name, s.owner_id into v_invite
  from public.squad_invites i
  join public.squads s on s.id = i.squad_id
  where i.token = p_token
  for update of i;
  if not found then
    raise exception 'unknown invite';
  end if;
  -- A coach of the squad stays one, whatever link they open.
  if exists (
    select 1 from public.squad_members m where m.squad_id = v_invite.squad_id and m.user_id = auth.uid()
  ) then
    return query select v_invite.code, v_invite.name, 'coach'::text, 'member'::text;
    return;
  end if;
  if v_invite.role = 'coach' then
    insert into public.squad_members (squad_id, user_id) values (v_invite.squad_id, auth.uid());
    delete from public.squad_invites i where i.token = p_token;
    perform public.audit('invite_used', p_squad => v_invite.squad_id, p_details => jsonb_build_object('role', 'coach'));
    return query select v_invite.code, v_invite.name, 'coach'::text, 'member'::text;
    return;
  end if;
  if v_invite.owner_id is null then
    raise exception 'squad without owner';
  end if;
  v_status := public.accept_coach(v_invite.owner_id, v_invite.squad_id, p_shares_history, p_shown);
  perform public.audit('invite_used', p_squad => v_invite.squad_id, p_details => jsonb_build_object('role', 'athlete'));
  return query select
    case when v_status = 'member' then v_invite.code end, v_invite.name, 'athlete'::text, v_status;
end;
$$;

-- Who invites by handle, and into which squad: by a squad's code, any coach of it, for the owner who
-- will coach the athlete (may_invite); with no code, the signed-in coach themselves, with no squad.
create or replace function public.inviting_coach(p_code text, p_coach_key text)
returns table (coach_id uuid, squad_id uuid)
language sql set search_path = public stable
as $$
  select s.owner_id, s.id from public.squads s
  where p_code is not null and s.id = public.inviting_squad_id(p_code, p_coach_key, 'athlete')
  union all
  select auth.uid(), null::uuid where p_code is null and auth.uid() is not null;
$$;

revoke all on function public.inviting_coach(text, text) from public, anon, authenticated;

-- An invite to the person with that handle; a second one replaces the first. What happened comes
-- back for the app to say: `sent`, `unknown` (no such handle), `own` (the coach's own) or `already`
-- (that coach already trains them there).
drop function if exists public.invite_by_handle(text, text, text);
create function public.invite_by_handle(p_code text, p_coach_key text, p_handle text)
returns text
language plpgsql security definer set search_path = public
as $$
declare
  v_from record;
  v_athlete uuid;
begin
  select * into v_from from public.inviting_coach(p_code, p_coach_key);
  if not found then
    raise exception 'unauthorized';
  end if;
  select p.user_id into v_athlete from public.profiles p where p.handle = lower(trim(p_handle));
  if v_athlete is null then
    return 'unknown';
  end if;
  if v_athlete = v_from.coach_id then
    return 'own';
  end if;
  if exists (
    select 1 from public.coaching_links l
    where l.coach_id = v_from.coach_id and l.athlete_id = v_athlete and l.status <> 'ended'
      and l.squad_id is not distinct from v_from.squad_id
  ) then
    return 'already';
  end if;
  insert into public.coach_invites (coach_id, athlete_id, squad_id) values (v_from.coach_id, v_athlete, v_from.squad_id)
  on conflict (coach_id, athlete_id) do update set squad_id = excluded.squad_id, created_at = now();
  perform public.audit('invite_sent', p_squad => v_from.squad_id, p_subject => v_athlete);
  return 'sent';
end;
$$;

-- The coach takes an invite back before it is answered.
create or replace function public.cancel_handle_invite(p_code text, p_coach_key text, p_user uuid)
returns void
language plpgsql security definer set search_path = public
as $$
declare
  v_from record;
begin
  select * into v_from from public.inviting_coach(p_code, p_coach_key);
  if not found then
    raise exception 'unauthorized';
  end if;
  delete from public.coach_invites i
  where i.coach_id = v_from.coach_id and i.athlete_id = p_user and i.squad_id is not distinct from v_from.squad_id;
  if found then
    perform public.audit('invite_cancelled', p_squad => v_from.squad_id, p_subject => p_user);
  end if;
end;
$$;

-- The invites waiting for the signed-in athlete: who, into which squad, and whether accepting ends
-- a link with another coach (`switches`), with that coach's name if they have one.
drop function if exists public.my_invites();
create function public.my_invites()
returns table (id uuid, coach text, squad text, since timestamptz, switches boolean, current_coach text)
language sql security definer set search_path = public stable
as $$
  select i.id, public.person_name(i.coach_id), s.name, i.created_at, l.id is not null,
    public.person_name(l.coach_id)
  from public.coach_invites i
  left join public.squads s on s.id = i.squad_id
  left join public.coaching_links l
    on l.athlete_id = i.athlete_id and l.status <> 'ended' and l.coach_id <> i.coach_id
  where i.athlete_id = auth.uid()
  order by i.created_at desc;
$$;

-- The athlete answers an invite: accepted as a squad's link is (`member` or `waiting`), or declined.
create or replace function public.answer_invite(p_invite uuid, p_accept boolean, p_shares_history boolean, p_shown text)
returns text
language plpgsql security definer set search_path = public
as $$
declare
  v_invite record;
  v_status text;
begin
  if auth.uid() is null then
    raise exception 'not signed in';
  end if;
  delete from public.coach_invites i where i.id = p_invite and i.athlete_id = auth.uid()
  returning i.coach_id, i.squad_id into v_invite;
  if not found then
    raise exception 'unknown invite';
  end if;
  if not coalesce(p_accept, false) then
    perform public.audit('invite_declined', p_squad => v_invite.squad_id, p_details => jsonb_build_object('coach', v_invite.coach_id));
    return 'declined';
  end if;
  v_status := public.accept_coach(v_invite.coach_id, v_invite.squad_id, p_shares_history, p_shown);
  perform public.audit('invite_used', p_squad => v_invite.squad_id, p_details => jsonb_build_object('coach', v_invite.coach_id));
  return v_status;
end;
$$;

-- The signed-in coach's people without a squad: their seats, the avulso athletes they hold, the
-- invites they sent with no squad and the athletes waiting for a seat outside any squad.
create or replace function public.my_athletes()
returns jsonb
language plpgsql security definer set search_path = public stable
as $$
begin
  if auth.uid() is null then
    raise exception 'not signed in';
  end if;
  return jsonb_build_object(
    'seats', public.coach_seats(),
    'athletes', public.coach_athletes(auth.uid()),
    'full', public.coach_full(auth.uid()),
    'avulso', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'user_id', l.athlete_id, 'name', public.person_name(l.athlete_id), 'since', l.started_at
      ) order by l.started_at), '[]'::jsonb)
      from public.coaching_links l
      where l.coach_id = auth.uid() and l.squad_id is null and l.status <> 'ended'
    ),
    'invites', public.handle_invites_of(auth.uid(), null),
    'waiting', public.waiting_of(auth.uid(), null)
  );
end;
$$;

-- The coach lets an athlete waiting outside any squad in (refused while full), or says no.
create or replace function public.admit_waiting(p_user uuid)
returns void
language plpgsql security definer set search_path = public
as $$
declare
  v_shares boolean;
begin
  select w.shares_history into v_shares from public.coaching_waits w
  where w.coach_id = auth.uid() and w.athlete_id = p_user and w.squad_id is null;
  if not found then
    raise exception 'no request';
  end if;
  perform public.start_link(auth.uid(), p_user, null, v_shares);
  perform public.audit('join_accepted', p_subject => p_user);
end;
$$;

create or replace function public.decline_waiting(p_user uuid)
returns void
language plpgsql security definer set search_path = public
as $$
begin
  delete from public.coaching_waits w where w.coach_id = auth.uid() and w.athlete_id = p_user and w.squad_id is null;
  if found then
    perform public.audit('join_declined', p_subject => p_user);
  end if;
end;
$$;

-- The coach ends their link with an athlete outside any squad, with its grace; results stay theirs.
create or replace function public.remove_avulso(p_user uuid)
returns void
language plpgsql security definer set search_path = public
as $$
begin
  perform public.end_link(l.id, 'removed')
  from public.coaching_links l
  where l.coach_id = auth.uid() and l.athlete_id = p_user and l.squad_id is null and l.status <> 'ended';
end;
$$;

-- A coach's lists, in a squad or (with none) outside any: the invites by handle not answered yet,
-- and the athletes waiting for a seat. squad_people and my_athletes read them.
create or replace function public.handle_invites_of(p_coach uuid, p_squad uuid)
returns jsonb
language sql set search_path = public stable
as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'user_id', i.athlete_id, 'name', public.person_name(i.athlete_id), 'since', i.created_at
  ) order by i.created_at), '[]'::jsonb)
  from public.coach_invites i
  where i.coach_id = p_coach and i.squad_id is not distinct from p_squad;
$$;

create or replace function public.waiting_of(p_coach uuid, p_squad uuid)
returns jsonb
language sql set search_path = public stable
as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'user_id', w.athlete_id, 'name', public.person_name(w.athlete_id), 'since', w.since
  ) order by w.since), '[]'::jsonb)
  from public.coaching_waits w
  where w.coach_id = p_coach and w.squad_id is not distinct from p_squad;
$$;

revoke all on function public.handle_invites_of(uuid, uuid) from public, anon, authenticated;
revoke all on function public.waiting_of(uuid, uuid) from public, anon, authenticated;


-- As in 20261219120000_explicit_accept.sql, with the invites by handle into the squad.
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
        'name', public.person_name(x.user_id),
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
    ),
    'requests', public.waiting_of(v_owner_id, v_id),
    'handle_invites', public.handle_invites_of(v_owner_id, v_id),
    'left', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'user_id', l.athlete_id,
        'name', public.person_name(l.athlete_id),
        'reason', l.end_reason,
        'since', l.ended_at
      ) order by l.ended_at desc), '[]'::jsonb)
      from public.coaching_links l
      where l.squad_id = v_id and l.end_reason in ('left', 'switched') and l.grace_until > now()
    )
  );
end;
$$;

revoke all on function public.invite_by_handle(text, text, text) from public;
revoke all on function public.cancel_handle_invite(text, text, uuid) from public;
grant execute on function public.invite_by_handle(text, text, text) to anon, authenticated;
grant execute on function public.cancel_handle_invite(text, text, uuid) to anon, authenticated;
-- Supabase grants every new function to anon too, which `from public` does not undo.
revoke all on function public.my_invites() from public, anon;
revoke all on function public.answer_invite(uuid, boolean, boolean, text) from public, anon;
revoke all on function public.my_athletes() from public, anon;
revoke all on function public.admit_waiting(uuid) from public, anon;
revoke all on function public.decline_waiting(uuid) from public, anon;
revoke all on function public.remove_avulso(uuid) from public, anon;
grant execute on function public.my_invites() to authenticated;
grant execute on function public.answer_invite(uuid, boolean, boolean, text) to authenticated;
grant execute on function public.my_athletes() to authenticated;
grant execute on function public.admit_waiting(uuid) to authenticated;
grant execute on function public.decline_waiting(uuid) to authenticated;
grant execute on function public.remove_avulso(uuid) to authenticated;
