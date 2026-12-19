-- Coaching links (accounts correction 2, docs/ai/accounts-and-plans.md). An athlete with an account
-- is trained by one coach at a time: the link between them, not a membership of the squad, says so.
-- A link has a coach and an athlete, a start, and once it is over an end, its reason and the grace
-- until which the athlete keeps what the coach's plan gave them; the squad is optional and is always
-- one the coach owns. At most one link per athlete is live (active or paused): a second one waits
-- for the first to end. Ended links stay, so who trained whom, and when, is known.
-- `squad_members` keeps the coaches only, owner and assistants: an athlete's place in a squad is
-- their link's squad. Today's athletes members of a squad with an owner become a link with that
-- owner (the latest joined, if one person was in several); members of a squad without owner have no
-- coach to be linked to and leave it (production had none).
-- What does not change yet: the seats are still counted per squad, now over the live links (per
-- coach is correction 3); joining while linked to another coach is refused (the explicit switch is
-- correction 4); results do not record their link yet (correction 5).
-- Not applied yet: to project znhomweyvdkkhvgcnvdc as `coaching_links`, after Antonio's yes.

do $$
begin
  create domain public.link_status as text check (value in ('active', 'paused', 'ended'));
exception
  when duplicate_object then null;
end;
$$;

-- Why a link ended. A new reason is added here first.
do $$
begin
  create domain public.link_end_reason as text check (value in ('removed', 'coach_deleted'));
exception
  when duplicate_object then null;
end;
$$;

alter domain public.audit_action drop constraint if exists audit_action_check;
alter domain public.audit_action add constraint audit_action_check check (value in (
  'invite_created', 'invite_revoked', 'invite_used',
  'join_requested', 'join_accepted', 'join_declined',
  'member_removed',
  'link_started', 'link_ended'
));

create table if not exists public.coaching_links (
  id uuid primary key default gen_random_uuid(),
  -- The coach's deletion ends the link (link_check) and keeps it, for the athlete's history.
  coach_id uuid references auth.users (id) on delete set null,
  athlete_id uuid not null references auth.users (id) on delete cascade,
  -- A deleted squad leaves its athletes linked to their coach, without a squad.
  squad_id uuid references public.squads (id) on delete set null,
  status public.link_status not null default 'active',
  started_at timestamptz not null default now(),
  ended_at timestamptz,
  end_reason public.link_end_reason,
  grace_until timestamptz,
  -- Whether the coach may also see the results from before the link: none until the athlete answers.
  shares_history boolean,
  constraint coaching_links_not_self check (coach_id <> athlete_id),
  constraint coaching_links_ended check (
    (status = 'ended') = (ended_at is not null)
    and (status = 'ended') = (end_reason is not null)
    and (status = 'ended' or coach_id is not null)
  )
);

create unique index if not exists coaching_links_one_live on public.coaching_links (athlete_id)
  where status <> 'ended';
create index if not exists coaching_links_coach_idx on public.coaching_links (coach_id)
  where status <> 'ended';
create index if not exists coaching_links_squad_idx on public.coaching_links (squad_id)
  where squad_id is not null;

alter table public.coaching_links enable row level security;
revoke all on table public.coaching_links from anon, authenticated;

-- How long an athlete keeps what their former coach's plan gave them: the one place the number
-- lives, until the plans (PR F) decide it.
create or replace function public.link_grace_days()
returns int
language sql immutable set search_path = public
as $$
  select 30;
$$;

-- When a grace that starts now ends.
create or replace function public.link_grace_end()
returns timestamptz
language sql stable set search_path = public
as $$
  select now() + make_interval(days => public.link_grace_days());
$$;

-- A link ends: the seat frees at once, the grace starts. Every end the RPCs make goes through here;
-- the one other, a coach's account deleted, is link_check's.
create or replace function public.end_link(p_link uuid, p_reason text)
returns void
language plpgsql set search_path = public
as $$
declare
  v_link record;
begin
  update public.coaching_links
  set status = 'ended', ended_at = now(), end_reason = p_reason,
      grace_until = public.link_grace_end()
  where id = p_link and status <> 'ended'
  returning athlete_id, squad_id into v_link;
  if found then
    perform public.audit(
      'link_ended', p_squad => v_link.squad_id, p_subject => v_link.athlete_id,
      p_details => jsonb_build_object('link', p_link, 'reason', p_reason)
    );
  end if;
end;
$$;

-- Whoever writes a link: the squad must be the coach's own, and a coach gone with their account ends
-- it, with the squad that went with them.
create or replace function public.link_check()
returns trigger
language plpgsql set search_path = public
as $$
begin
  if new.coach_id is null and new.status <> 'ended' then
    new.status := 'ended';
    new.ended_at := now();
    new.end_reason := 'coach_deleted';
    new.grace_until := public.link_grace_end();
    perform public.audit(
      'link_ended', p_squad => new.squad_id, p_subject => new.athlete_id,
      p_details => jsonb_build_object('link', new.id, 'reason', 'coach_deleted')
    );
    new.squad_id := null;
    return new;
  end if;
  if new.squad_id is not null and new.coach_id is not null and not exists (
    select 1 from public.squads s where s.id = new.squad_id and s.owner_id = new.coach_id
  ) then
    raise exception 'squad of another coach';
  end if;
  return new;
end;
$$;

drop trigger if exists coaching_links_check on public.coaching_links;
create trigger coaching_links_check before insert or update on public.coaching_links
  for each row execute function public.link_check();

-- A new link, logged: the seat check refuses it while the squad is full (`check_violation`, which the
-- caller turns into a request or lets through), and the one-live-link rule while the athlete has
-- another coach. Every start goes through here.
create or replace function public.start_link(p_coach uuid, p_athlete uuid, p_squad uuid)
returns void
language plpgsql set search_path = public
as $$
declare
  v_link uuid;
begin
  if exists (select 1 from public.coaching_links l where l.athlete_id = p_athlete and l.status <> 'ended') then
    raise exception 'already coached';
  end if;
  insert into public.coaching_links (coach_id, athlete_id, squad_id)
  values (p_coach, p_athlete, p_squad)
  returning id into v_link;
  perform public.audit(
    'link_started', p_squad => p_squad, p_subject => p_athlete, p_details => jsonb_build_object('link', v_link)
  );
end;
$$;

-- The athletes of a squad are its live links; how many take a seat, the active ones.
create or replace function public.squad_athletes(p_squad uuid)
returns int
language sql set search_path = public stable
as $$
  select count(*)::int from public.coaching_links where squad_id = p_squad and status = 'active';
$$;

-- The one place the limit is checked, now on the links: a link that becomes active in a squad
-- takes a seat. The squad's row is locked first, so two people cannot take the last seat at once.
create or replace function public.link_seat_check()
returns trigger
language plpgsql set search_path = public
as $$
begin
  if new.status <> 'active' or new.squad_id is null
    or (tg_op = 'UPDATE' and old.status = 'active' and old.squad_id is not distinct from new.squad_id) then
    return new;
  end if;
  perform 1 from public.squads where id = new.squad_id for update;
  if public.squad_full(new.squad_id) then
    raise exception 'squad full' using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

drop trigger if exists coaching_links_seats on public.coaching_links;
create trigger coaching_links_seats before insert or update of status, squad_id on public.coaching_links
  for each row execute function public.link_seat_check();

-- Today's athletes members become links, then squad_members loses them and their role. Once the
-- role is gone there is nothing left to move, so a second run skips it.
drop trigger if exists squad_members_seats on public.squad_members;
drop function if exists public.squad_members_seat_check();
do $$
declare
  v_link record;
begin
  if not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'squad_members' and column_name = 'role'
  ) then
    return;
  end if;
  -- Each link logged as start_link logs it.
  for v_link in
    insert into public.coaching_links (coach_id, athlete_id, squad_id, started_at)
    select distinct on (m.user_id) s.owner_id, m.user_id, m.squad_id, m.joined_at
    from public.squad_members m
    join public.squads s on s.id = m.squad_id
    where m.role = 'athlete' and s.owner_id is not null and s.owner_id <> m.user_id
      and not exists (select 1 from public.coaching_links l where l.athlete_id = m.user_id and l.status <> 'ended')
    order by m.user_id, m.joined_at desc
    returning id, athlete_id, squad_id
  loop
    perform public.audit(
      'link_started', p_squad => v_link.squad_id, p_subject => v_link.athlete_id,
      p_details => jsonb_build_object('link', v_link.id, 'from', 'squad_members')
    );
  end loop;
  delete from public.squad_members where role = 'athlete';
  alter table public.squad_members drop column role;
end;
$$;

revoke all on function public.link_grace_days() from public, anon, authenticated;
revoke all on function public.link_grace_end() from public, anon, authenticated;
revoke all on function public.end_link(uuid, text) from public, anon, authenticated;
revoke all on function public.link_check() from public, anon, authenticated;
revoke all on function public.start_link(uuid, uuid, uuid) from public, anon, authenticated;
revoke all on function public.link_seat_check() from public, anon, authenticated;
revoke all on function public.squad_athletes(uuid) from public, anon, authenticated;

-- Who may make a link of a role: any coach an athletes' one, in a squad with an owner to be their
-- coach (a squad without owner takes athletes by its code until it passes to an account, PR E);
-- only the owner a coaches' one. inviting_squad_id enforces it, squad_people tells the app.
create or replace function public.may_invite(p_role text, p_has_owner boolean, p_by_owner boolean)
returns boolean
language sql immutable set search_path = public
as $$
  select case p_role when 'athlete' then p_has_owner when 'coach' then p_by_owner else false end;
$$;

create or replace function public.inviting_squad_id(p_code text, p_coach_key text, p_role text)
returns uuid
language sql set search_path = public stable
as $$
  select s.id from public.squads s
  where s.id = public.coached_squad_id(p_code, p_coach_key)
    and public.may_invite(p_role, s.owner_id is not null, public.owned_squad_id(p_code, p_coach_key) is not null);
$$;

revoke all on function public.may_invite(text, boolean, boolean) from public, anon, authenticated;

-- A coach of the squad is any member: the table holds coaches only.
create or replace function public.coached_squad_id(p_code text, p_coach_key text)
returns uuid
language sql set search_path = public stable
as $$
  select s.id from public.squads s
  where s.code = upper(trim(p_code))
    and (
      s.coach_key = p_coach_key
      or exists (select 1 from public.squad_members m where m.squad_id = s.id and m.user_id = auth.uid())
    );
$$;

-- The squads the caller coaches, and the squad of their live link, the latest first.
create or replace function public.my_squads()
returns table (code text, name text, role text)
language sql security definer set search_path = public stable
as $$
  select x.code, x.name, x.role from (
    select s.code, s.name, 'coach'::text as role, m.joined_at as since
    from public.squad_members m
    join public.squads s on s.id = m.squad_id
    where m.user_id = auth.uid()
    union all
    select s.code, s.name, 'athlete'::text, l.started_at
    from public.coaching_links l
    join public.squads s on s.id = l.squad_id
    where l.athlete_id = auth.uid() and l.status <> 'ended'
  ) x
  order by x.since desc;
$$;

-- An athlete's link opens a coaching link with the squad's owner; a coach's makes an assistant.
-- `member` when the person is in (already, or now), `requested` when the squad is full. Someone
-- linked to another coach is refused for now (correction 4 makes it a switch). A second call
-- changes nothing.
create or replace function public.join_squad(p_token text)
returns table (code text, name text, role text, status text)
language plpgsql security definer set search_path = public
as $$
declare
  v_invite record;
  v_live uuid;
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
  select l.squad_id into v_live from public.coaching_links l
  where l.athlete_id = auth.uid() and l.status <> 'ended';
  if found and v_live is not distinct from v_invite.squad_id then
    return query select v_invite.code, v_invite.name, 'athlete'::text, 'member'::text;
    return;
  end if;
  if v_invite.owner_id is null then
    raise exception 'squad without owner';
  end if;
  begin
    perform public.start_link(v_invite.owner_id, auth.uid(), v_invite.squad_id);
  exception
    when check_violation then
      insert into public.squad_join_requests (squad_id, user_id)
      values (v_invite.squad_id, auth.uid())
      on conflict do nothing;
      if found then
        perform public.audit('join_requested', p_squad => v_invite.squad_id);
      end if;
      return query select null::text, v_invite.name, 'athlete'::text, 'requested'::text;
      return;
  end;
  delete from public.squad_join_requests r
  where r.squad_id = v_invite.squad_id and r.user_id = auth.uid();
  perform public.audit('invite_used', p_squad => v_invite.squad_id, p_details => jsonb_build_object('role', 'athlete'));
  return query select v_invite.code, v_invite.name, 'athlete'::text, 'member'::text;
end;
$$;

-- Who is in the squad: its coaches (squad_members) and its athletes (the live links in it), and
-- which links the caller may make (`invitable`, the rule of may_invite).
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
    'seats', public.squad_athlete_seats(),
    'athletes', public.squad_athletes(v_id),
    'full', public.squad_full(v_id),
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

-- A request let in: a link with the squad's owner, which the seat check refuses while the squad is
-- full and the one-live-link rule while the athlete has another coach.
create or replace function public.accept_join_request(p_code text, p_coach_key text, p_user uuid)
returns void
language plpgsql security definer set search_path = public
as $$
declare
  v_id uuid := public.coached_squad_id(p_code, p_coach_key);
begin
  if v_id is null then
    raise exception 'unauthorized';
  end if;
  if not exists (select 1 from public.squads s where s.id = v_id and s.owner_id is not null) then
    raise exception 'squad without owner';
  end if;
  delete from public.squad_join_requests where squad_id = v_id and user_id = p_user;
  if not found then
    if not exists (
      select 1 from public.coaching_links l where l.squad_id = v_id and l.athlete_id = p_user and l.status <> 'ended'
    ) then
      raise exception 'no request';
    end if;
    return;
  end if;
  perform public.start_link((select s.owner_id from public.squads s where s.id = v_id), p_user, v_id);
  perform public.audit('join_accepted', p_squad => v_id, p_subject => p_user);
end;
$$;

-- An athlete out of the squad ends their link, with its grace; a coach out of it stops being one.
-- An athlete's results stay.
create or replace function public.remove_squad_member(p_code text, p_coach_key text, p_user uuid)
returns void
language plpgsql security definer set search_path = public
as $$
declare
  v_id uuid := public.coached_squad_id(p_code, p_coach_key);
  v_by_owner boolean := public.owned_squad_id(p_code, p_coach_key) is not null;
  v_link uuid;
begin
  if v_id is null then
    raise exception 'unauthorized';
  end if;
  select l.id into v_link from public.coaching_links l
  where l.squad_id = v_id and l.athlete_id = p_user and l.status <> 'ended';
  if found then
    if not public.removable_member('athlete', false, v_by_owner) then
      raise exception 'unauthorized';
    end if;
    perform public.end_link(v_link, 'removed');
    return;
  end if;
  if not exists (select 1 from public.squad_members m where m.squad_id = v_id and m.user_id = p_user) then
    return;
  end if;
  if not public.removable_member(
    'coach', exists (select 1 from public.squads s where s.id = v_id and s.owner_id = p_user), v_by_owner
  ) then
    raise exception 'unauthorized';
  end if;
  delete from public.squad_members where squad_id = v_id and user_id = p_user;
  if found then
    perform public.audit(
      'member_removed', p_squad => v_id, p_subject => p_user, p_details => jsonb_build_object('role', 'coach')
    );
  end if;
end;
$$;

-- Signed in: a squad owned by the caller, who is its first coach.
create or replace function public.create_my_squad(p_name text)
returns table (code text, config jsonb)
language plpgsql security definer set search_path = public
as $$
declare
  v_squad record;
begin
  if auth.uid() is null then
    raise exception 'not signed in';
  end if;
  select * into v_squad from public.insert_squad(p_name, null, auth.uid());
  insert into public.squad_members (squad_id, user_id) values (v_squad.new_id, auth.uid());
  return query select v_squad.new_code, v_squad.new_config;
end;
$$;
