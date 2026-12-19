-- Joining a coach is an explicit accept (accounts correction 4, docs/ai/accounts-and-plans.md,
-- "Joining a coach"). The athlete sees who invites them and, when they already train with someone,
-- that accepting ends it; they answer whether the new coach also sees the results from before (two
-- answers, none chosen for them) and accept. Accepting ends the previous link (`switched`), so the
-- old coach sees them among those who left; a link to another squad of the same coach only moves.
-- When the coach has no seat left the athlete waits (`coaching_waits`, which replaces the join
-- requests): a coach lets them in once a seat is free, or says no. The athlete may also change their
-- answer about earlier results and leave their coach at any time, without asking. Every answer is
-- logged with the text the athlete saw.
-- Takes away what today's app calls (`join_squad(p_token)`, `squad_join_requests`): apply right
-- after the merge deploys the app that no longer needs them.
-- Not applied yet: to project znhomweyvdkkhvgcnvdc as `explicit_accept`, after Antonio's yes.

alter domain public.link_end_reason drop constraint if exists link_end_reason_check;
alter domain public.link_end_reason add constraint link_end_reason_check
  check (value in ('removed', 'left', 'switched', 'coach_deleted'));

alter domain public.audit_action drop constraint if exists audit_action_check;
alter domain public.audit_action add constraint audit_action_check check (value in (
  'invite_created', 'invite_revoked', 'invite_used',
  'join_requested', 'join_accepted', 'join_declined',
  'member_removed',
  'link_started', 'link_ended', 'link_moved',
  'history_answered'
));

-- An athlete who accepted while their coach had no seat left: one wait per athlete, the latest.
create table if not exists public.coaching_waits (
  athlete_id uuid primary key references auth.users (id) on delete cascade,
  coach_id uuid not null references auth.users (id) on delete cascade,
  -- The squad they accepted; it going takes the wait along.
  squad_id uuid references public.squads (id) on delete cascade,
  shares_history boolean not null,
  since timestamptz not null default now(),
  constraint coaching_waits_not_self check (coach_id <> athlete_id)
);

create index if not exists coaching_waits_coach_idx on public.coaching_waits (coach_id);
create index if not exists coaching_waits_squad_idx on public.coaching_waits (squad_id) where squad_id is not null;

alter table public.coaching_waits enable row level security;
revoke all on table public.coaching_waits from anon, authenticated;

-- Today's requests wait the same way, with earlier results not shared until the athlete says so
-- from their profile; a request to a squad without owner has no coach to wait for. Once the table
-- is gone there is nothing left to move, so a second run skips it.
do $$
begin
  if to_regclass('public.squad_join_requests') is null then
    return;
  end if;
  insert into public.coaching_waits (athlete_id, coach_id, squad_id, shares_history, since)
  select distinct on (r.user_id) r.user_id, s.owner_id, r.squad_id, false, r.requested_at
  from public.squad_join_requests r
  join public.squads s on s.id = r.squad_id
  where s.owner_id is not null and s.owner_id <> r.user_id
  order by r.user_id, r.requested_at desc
  on conflict (athlete_id) do nothing;
  drop table public.squad_join_requests;
end;
$$;

-- The question about earlier results, as the app showed it: its catalog key and version.
create or replace function public.check_shown(p_shown text)
returns void
language plpgsql immutable set search_path = public
as $$
begin
  if p_shown is null or p_shown !~ '^[a-z0-9._-]{1,72}@[0-9]{1,4}$' then
    raise exception 'invalid text';
  end if;
end;
$$;

-- The athlete's answer, logged as they gave it.
create or replace function public.audit_history(p_squad uuid, p_share boolean, p_shown text)
returns void
language sql set search_path = public
as $$
  select public.audit(
    'history_answered', p_squad => p_squad, p_shown => p_shown,
    p_answer => case when p_share then 'shared' else 'not_shared' end
  );
$$;

-- A new link for the athlete, ending the one they had: the seat check refuses it while the coach is
-- full, and then nothing has changed (the caller decides whether the athlete waits). The wait, if
-- any, is over. Every start goes through here.
drop function if exists public.start_link(uuid, uuid, uuid);
create or replace function public.start_link(p_coach uuid, p_athlete uuid, p_squad uuid, p_shares boolean)
returns void
language plpgsql set search_path = public
as $$
declare
  v_link uuid;
begin
  perform public.end_link(l.id, 'switched')
  from public.coaching_links l
  where l.athlete_id = p_athlete and l.status <> 'ended';
  insert into public.coaching_links (coach_id, athlete_id, squad_id, shares_history)
  values (p_coach, p_athlete, p_squad, p_shares)
  returning id into v_link;
  delete from public.coaching_waits where athlete_id = p_athlete;
  perform public.audit(
    'link_started', p_squad => p_squad, p_subject => p_athlete, p_details => jsonb_build_object('link', v_link)
  );
end;
$$;

revoke all on function public.check_shown(text) from public, anon, authenticated;
revoke all on function public.audit_history(uuid, boolean, text) from public, anon, authenticated;
revoke all on function public.start_link(uuid, uuid, uuid, boolean) from public, anon, authenticated;

-- A profile's name as squads show it: the display name, else the handle (`profileName` in
-- src/lib/utils/account.utils.ts says the same for the app's own profile).
create or replace function public.person_name(p_user uuid)
returns text
language sql set search_path = public stable
as $$
  select coalesce(p.display_name, p.handle) from public.profiles p where p.user_id = p_user;
$$;

revoke all on function public.person_name(uuid) from public, anon, authenticated;

-- What a link opens: the squad, the role it gives and its coach (the owner); for someone signed in
-- who trains with another coach, that accepting ends it (`switches`) and that coach's name, if
-- they have one. No code.
drop function if exists public.invite_squad(text);
create function public.invite_squad(p_token text)
returns table (name text, role text, coach text, switches boolean, current_coach text)
language sql security definer set search_path = public stable
as $$
  select s.name, i.role, public.person_name(s.owner_id), l.id is not null, public.person_name(l.coach_id)
  from public.squad_invites i
  join public.squads s on s.id = i.squad_id
  left join public.coaching_links l
    on i.role = 'athlete' and l.athlete_id = auth.uid() and l.status <> 'ended'
    and l.coach_id is distinct from s.owner_id
  where i.token = p_token;
$$;

-- Into the squad by its link. A coach's link makes an assistant; an athlete's is the athlete's
-- accept, with their answer about earlier results: it ends the link they had with another coach and
-- opens one with the squad's owner, moves the link to this squad when the owner is already their
-- coach, or leaves them waiting (`waiting`) when the coach has no seat left. A second call changes
-- nothing.
drop function if exists public.join_squad(text);
create or replace function public.join_squad(p_token text, p_shares_history boolean, p_shown text)
returns table (code text, name text, role text, status text)
language plpgsql security definer set search_path = public
as $$
declare
  v_invite record;
  v_link record;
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
  select l.id, l.coach_id, l.squad_id into v_link from public.coaching_links l
  where l.athlete_id = auth.uid() and l.status <> 'ended';
  if v_link.squad_id = v_invite.squad_id then
    return query select v_invite.code, v_invite.name, 'athlete'::text, 'member'::text;
    return;
  end if;
  -- Already waiting for this squad: a second accept changes nothing.
  if exists (
    select 1 from public.coaching_waits w
    where w.athlete_id = auth.uid() and w.coach_id = v_invite.owner_id and w.squad_id = v_invite.squad_id
  ) then
    return query select null::text, v_invite.name, 'athlete'::text, 'waiting'::text;
    return;
  end if;
  if p_shares_history is null then
    raise exception 'history answer required';
  end if;
  perform public.check_shown(p_shown);
  perform public.audit_history(v_invite.squad_id, p_shares_history, p_shown);
  perform public.audit('invite_used', p_squad => v_invite.squad_id, p_details => jsonb_build_object('role', 'athlete'));
  if v_link.coach_id = v_invite.owner_id then
    update public.coaching_links set squad_id = v_invite.squad_id, shares_history = p_shares_history
    where id = v_link.id;
    perform public.audit(
      'link_moved', p_squad => v_invite.squad_id, p_subject => auth.uid(),
      p_details => jsonb_build_object('link', v_link.id, 'from', v_link.squad_id)
    );
    return query select v_invite.code, v_invite.name, 'athlete'::text, 'member'::text;
    return;
  end if;
  begin
    perform public.start_link(v_invite.owner_id, auth.uid(), v_invite.squad_id, p_shares_history);
  exception
    when check_violation then
      insert into public.coaching_waits (athlete_id, coach_id, squad_id, shares_history)
      values (auth.uid(), v_invite.owner_id, v_invite.squad_id, p_shares_history)
      on conflict (athlete_id) do update
      set coach_id = excluded.coach_id, squad_id = excluded.squad_id,
          shares_history = excluded.shares_history, since = now();
      perform public.audit('join_requested', p_squad => v_invite.squad_id);
      return query select null::text, v_invite.name, 'athlete'::text, 'waiting'::text;
      return;
  end;
  return query select v_invite.code, v_invite.name, 'athlete'::text, 'member'::text;
end;
$$;

-- Who is in the squad: its coaches, its athletes (the live links in it), the athletes waiting for a
-- seat, those who left or switched coach while still in their grace, the owner's seats and which
-- links the caller may make.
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
    'requests', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'user_id', w.athlete_id,
        'name', public.person_name(w.athlete_id),
        'since', w.since
      ) order by w.since), '[]'::jsonb)
      from public.coaching_waits w
      where w.squad_id = v_id
    ),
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

-- A waiting athlete let in, with the answer they gave: the seat check refuses it while the coach is
-- full, and the link they had ends.
create or replace function public.accept_join_request(p_code text, p_coach_key text, p_user uuid)
returns void
language plpgsql security definer set search_path = public
as $$
declare
  v_id uuid := public.coached_squad_id(p_code, p_coach_key);
  v_wait record;
begin
  if v_id is null then
    raise exception 'unauthorized';
  end if;
  -- Locked while it is used: a second acceptance waits, then finds the wait gone.
  select w.coach_id, w.shares_history into v_wait from public.coaching_waits w
  where w.squad_id = v_id and w.athlete_id = p_user
  for update;
  if not found then
    if not exists (
      select 1 from public.coaching_links l where l.squad_id = v_id and l.athlete_id = p_user and l.status <> 'ended'
    ) then
      raise exception 'no request';
    end if;
    return;
  end if;
  perform public.start_link(v_wait.coach_id, p_user, v_id, v_wait.shares_history);
  perform public.audit('join_accepted', p_squad => v_id, p_subject => p_user);
end;
$$;

create or replace function public.decline_join_request(p_code text, p_coach_key text, p_user uuid)
returns void
language plpgsql security definer set search_path = public
as $$
declare
  v_id uuid := public.coached_squad_id(p_code, p_coach_key);
begin
  if v_id is null then
    raise exception 'unauthorized';
  end if;
  delete from public.coaching_waits where squad_id = v_id and athlete_id = p_user;
  if found then
    perform public.audit('join_declined', p_squad => v_id, p_subject => p_user);
  end if;
end;
$$;

-- The caller's coach, for their profile: who, in which squad, since when, whether they see the
-- results from before (none until the athlete answers); or a wait for a coach with no seat left.
create or replace function public.my_coach()
returns table (coach text, squad text, since timestamptz, shares_history boolean, status text)
language sql security definer set search_path = public stable
as $$
  select public.person_name(l.coach_id), s.name, l.started_at, l.shares_history, l.status::text
  from public.coaching_links l
  left join public.squads s on s.id = l.squad_id
  where l.athlete_id = auth.uid() and l.status <> 'ended'
  union all
  select public.person_name(w.coach_id), s.name, w.since, w.shares_history, 'waiting'
  from public.coaching_waits w
  left join public.squads s on s.id = w.squad_id
  where w.athlete_id = auth.uid();
$$;

-- The athlete changes their answer about earlier results, from their profile.
create or replace function public.share_history(p_share boolean, p_shown text)
returns void
language plpgsql security definer set search_path = public
as $$
declare
  v_squad uuid;
begin
  if auth.uid() is null then
    raise exception 'not signed in';
  end if;
  if p_share is null then
    raise exception 'history answer required';
  end if;
  perform public.check_shown(p_shown);
  update public.coaching_links set shares_history = p_share
  where athlete_id = auth.uid() and status <> 'ended' and shares_history is distinct from p_share
  returning squad_id into v_squad;
  if found then
    perform public.audit_history(v_squad, p_share, p_shown);
  end if;
end;
$$;

-- The athlete leaves their coach; nobody's permission is needed. A wait for another coach stays.
create or replace function public.leave_coach()
returns void
language plpgsql security definer set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'not signed in';
  end if;
  perform public.end_link(l.id, 'left')
  from public.coaching_links l
  where l.athlete_id = auth.uid() and l.status <> 'ended';
end;
$$;

-- The athlete stops waiting for a coach's seat; the coach they have, if any, stays.
create or replace function public.stop_waiting()
returns void
language plpgsql security definer set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'not signed in';
  end if;
  delete from public.coaching_waits where athlete_id = auth.uid();
end;
$$;

revoke all on function public.invite_squad(text) from public;
grant execute on function public.invite_squad(text) to anon, authenticated;
-- Supabase grants every new function to anon too, which `from public` does not undo.
revoke all on function public.join_squad(text, boolean, text) from public, anon;
revoke all on function public.my_coach() from public, anon;
revoke all on function public.share_history(boolean, text) from public, anon;
revoke all on function public.leave_coach() from public, anon;
revoke all on function public.stop_waiting() from public, anon;
grant execute on function public.join_squad(text, boolean, text) to authenticated;
grant execute on function public.my_coach() to authenticated;
grant execute on function public.share_history(boolean, text) to authenticated;
grant execute on function public.leave_coach() to authenticated;
grant execute on function public.stop_waiting() to authenticated;
