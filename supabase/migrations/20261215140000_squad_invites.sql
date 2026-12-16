-- Invites and seats (stage 3, PR C). A coach shares a link that lets signed-in people into the
-- squad, as athletes or, from the owner, as coaches; the squad code of today keeps working for
-- athletes without an account. A squad holds at most squad_athlete_seats() athlete members: with a
-- seat free the athlete is in at once, otherwise the request waits for a coach, who makes room or
-- says no. The database keeps the count, never the app.
-- What a second coach may do: everything a coach does (config, results, inviting and removing
-- athletes, answering requests). Only the owner (or the key, for a squad without owner) deletes the
-- squad, invites coaches and removes them; the owner cannot be removed.
-- An athlete's link is valid until a coach revokes it; a coach's link lets one person in and goes
-- as it is used. Removing an athlete frees the seat; the results they sent stay with the squad
-- until a coach deletes them (results are still by name until PR D).
-- The roles live in the domain squad_role, which SquadRole in src/lib/types/config.ts mirrors.
-- Applied to project znhomweyvdkkhvgcnvdc on 2026-12-16 as `squad_invites`.

-- How many athletes a squad holds: the one place the number lives, until the plans (PR F) decide
-- it. The seat check and squad_people read it; the app reads it from squad_people.
create or replace function public.squad_athlete_seats()
returns int
language sql immutable set search_path = public
as $$
  select 30;
$$;

-- One list of roles for every table that holds one.
do $$
begin
  create domain public.squad_role as text check (value in ('coach', 'athlete'));
exception
  when duplicate_object then null;
end;
$$;

-- The seat trigger reads the column: it goes while the type changes and comes back below.
drop trigger if exists squad_members_seats on public.squad_members;
alter table public.squad_members drop constraint if exists squad_members_role_check;
alter table public.squad_members alter column role type public.squad_role;

create table if not exists public.squad_invites (
  token text primary key default encode(extensions.gen_random_bytes(18), 'hex'),
  squad_id uuid not null references public.squads (id) on delete cascade,
  role public.squad_role not null,
  created_at timestamptz not null default now(),
  unique (squad_id, role)
);

create table if not exists public.squad_join_requests (
  squad_id uuid not null references public.squads (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  requested_at timestamptz not null default now(),
  primary key (squad_id, user_id)
);

create index if not exists squad_join_requests_user_idx on public.squad_join_requests (user_id);

alter table public.squad_invites enable row level security;
alter table public.squad_join_requests enable row level security;
revoke all on table public.squad_invites from anon, authenticated;
revoke all on table public.squad_join_requests from anon, authenticated;

-- How many athlete seats the squad's members take.
create or replace function public.squad_athletes(p_squad uuid)
returns int
language sql set search_path = public stable
as $$
  select count(*)::int from public.squad_members where squad_id = p_squad and role = 'athlete';
$$;

-- Whether the squad's athletes take every seat: the trigger refuses one more, the app shows it.
create or replace function public.squad_full(p_squad uuid)
returns boolean
language sql set search_path = public stable
as $$
  select public.squad_athletes(p_squad) >= public.squad_athlete_seats();
$$;

-- Every new athlete member takes a seat, whoever writes the row: the one place the limit is
-- checked. The squad's row is locked first, so two people cannot take the last seat at once.
-- `check_violation` lets join_squad turn a full squad into a request without reading the message.
create or replace function public.squad_members_seat_check()
returns trigger
language plpgsql set search_path = public
as $$
begin
  if new.role <> 'athlete' or (tg_op = 'UPDATE' and old.role = 'athlete') then
    return new;
  end if;
  perform 1 from public.squads where id = new.squad_id for update;
  if public.squad_full(new.squad_id) then
    raise exception 'squad full' using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

create trigger squad_members_seats
  before insert or update of role on public.squad_members
  for each row execute function public.squad_members_seat_check();

-- The squad its owner acts on: by its key (a squad without owner) or as its owner.
create or replace function public.owned_squad_id(p_code text, p_coach_key text)
returns uuid
language sql set search_path = public stable
as $$
  select s.id from public.squads s
  where s.code = upper(trim(p_code))
    and (s.coach_key = p_coach_key or s.owner_id = auth.uid());
$$;

-- Any coach invites athletes; only the owner invites coaches.
create or replace function public.inviting_squad_id(p_code text, p_coach_key text, p_role text)
returns uuid
language sql set search_path = public stable
as $$
  select case p_role
    when 'athlete' then public.coached_squad_id(p_code, p_coach_key)
    when 'coach' then public.owned_squad_id(p_code, p_coach_key)
  end;
$$;

-- Who a coach may take out of the squad: an athlete, or a coach when the one asking owns the
-- squad; never the owner. remove_squad_member enforces it, squad_people tells the app.
create or replace function public.removable_member(p_role text, p_is_owner boolean, p_by_owner boolean)
returns boolean
language sql immutable set search_path = public
as $$
  select not p_is_owner and (p_role = 'athlete' or p_by_owner);
$$;

revoke all on function public.squad_athlete_seats() from public, anon, authenticated;
revoke all on function public.squad_athletes(uuid) from public, anon, authenticated;
revoke all on function public.squad_full(uuid) from public, anon, authenticated;
revoke all on function public.removable_member(text, boolean, boolean) from public, anon, authenticated;
revoke all on function public.squad_members_seat_check() from public, anon, authenticated;
revoke all on function public.owned_squad_id(text, text) from public, anon, authenticated;
revoke all on function public.inviting_squad_id(text, text, text) from public, anon, authenticated;

-- The live link of a role: the one there is, or a new one.
create or replace function public.create_squad_invite(p_code text, p_coach_key text, p_role text)
returns void
language plpgsql security definer set search_path = public
as $$
declare
  v_id uuid := public.inviting_squad_id(p_code, p_coach_key, p_role);
begin
  if v_id is null then
    raise exception 'unauthorized';
  end if;
  insert into public.squad_invites (squad_id, role) values (v_id, p_role)
  on conflict (squad_id, role) do nothing;
end;
$$;

-- The link stops working; a new one can be made at any time.
create or replace function public.revoke_squad_invite(p_code text, p_coach_key text, p_role text)
returns void
language plpgsql security definer set search_path = public
as $$
declare
  v_id uuid := public.inviting_squad_id(p_code, p_coach_key, p_role);
begin
  if v_id is null then
    raise exception 'unauthorized';
  end if;
  delete from public.squad_invites where squad_id = v_id and role = p_role;
end;
$$;

-- What a link opens, for whoever holds it: the squad's name and the role it gives. No code.
create or replace function public.invite_squad(p_token text)
returns table (name text, role text)
language sql security definer set search_path = public stable
as $$
  select s.name, i.role
  from public.squad_invites i
  join public.squads s on s.id = i.squad_id
  where i.token = p_token;
$$;

-- Signed in, with a profile (coaches see who joins by its name): into the squad by its link.
-- `member` with the squad when the person is in (already, or now); `requested` when the seat
-- check finds the squad full and a coach decides. A second call changes nothing.
create or replace function public.join_squad(p_token text)
returns table (code text, name text, role text, status text)
language plpgsql security definer set search_path = public
as $$
declare
  v_invite record;
  v_role text;
begin
  if auth.uid() is null then
    raise exception 'not signed in';
  end if;
  if not exists (select 1 from public.profiles p where p.user_id = auth.uid()) then
    raise exception 'no profile';
  end if;
  -- Locked while it is used: a second use of a coach link waits, then finds it gone.
  select i.squad_id, i.role, s.code, s.name into v_invite
  from public.squad_invites i
  join public.squads s on s.id = i.squad_id
  where i.token = p_token
  for update of i;
  if not found then
    raise exception 'unknown invite';
  end if;
  select m.role into v_role from public.squad_members m
  where m.squad_id = v_invite.squad_id and m.user_id = auth.uid();
  -- Already in with this role or as a coach: the link changes nothing.
  if v_role = 'coach' or v_role = v_invite.role then
    return query select v_invite.code, v_invite.name, v_role, 'member'::text;
    return;
  end if;
  if v_invite.role = 'coach' then
    insert into public.squad_members (squad_id, user_id, role)
    values (v_invite.squad_id, auth.uid(), 'coach')
    on conflict (squad_id, user_id) do update set role = 'coach';
    delete from public.squad_invites i where i.token = p_token;
  else
    begin
      insert into public.squad_members (squad_id, user_id, role)
      values (v_invite.squad_id, auth.uid(), 'athlete');
    exception
      when check_violation then
        insert into public.squad_join_requests (squad_id, user_id)
        values (v_invite.squad_id, auth.uid())
        on conflict do nothing;
        return query select null::text, v_invite.name, 'athlete'::text, 'requested'::text;
        return;
    end;
  end if;
  delete from public.squad_join_requests r
  where r.squad_id = v_invite.squad_id and r.user_id = auth.uid();
  return query select v_invite.code, v_invite.name, v_invite.role::text, 'member'::text;
end;
$$;

-- Who is in the squad and who asks to be, for its coaches: the seats, how many are taken and
-- whether that is all of them, the
-- live links (a coach's only for the owner), the members with their profile's name and whether
-- the caller may remove them, the requests. Names stay inside the squad: the e-mail never leaves
-- Auth.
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
    'invites', (
      select coalesce(jsonb_object_agg(i.role, i.token), '{}'::jsonb)
      from public.squad_invites i
      where i.squad_id = v_id and (i.role = 'athlete' or v_owner)
    ),
    'members', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'user_id', m.user_id,
        'name', coalesce(p.display_name, p.handle),
        'role', m.role,
        'owner', m.user_id is not distinct from v_owner_id,
        'removable', public.removable_member(m.role, m.user_id is not distinct from v_owner_id, v_owner),
        'since', m.joined_at
      ) order by m.joined_at), '[]'::jsonb)
      from public.squad_members m
      left join public.profiles p on p.user_id = m.user_id
      where m.squad_id = v_id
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

-- A request let in: the seat check refuses it while the squad is full.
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
  delete from public.squad_join_requests where squad_id = v_id and user_id = p_user;
  if found then
    insert into public.squad_members (squad_id, user_id, role) values (v_id, p_user, 'athlete')
    on conflict do nothing;
  elsif not exists (select 1 from public.squad_members where squad_id = v_id and user_id = p_user) then
    raise exception 'no request';
  end if;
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
  delete from public.squad_join_requests where squad_id = v_id and user_id = p_user;
end;
$$;

-- A member out of the squad: an athlete by any coach, a coach by the owner, the owner never.
-- Their results stay until a coach deletes them.
create or replace function public.remove_squad_member(p_code text, p_coach_key text, p_user uuid)
returns void
language plpgsql security definer set search_path = public
as $$
declare
  v_id uuid := public.coached_squad_id(p_code, p_coach_key);
  v_role text;
begin
  if v_id is null then
    raise exception 'unauthorized';
  end if;
  select m.role into v_role from public.squad_members m where m.squad_id = v_id and m.user_id = p_user;
  if not found then
    return;
  end if;
  if not public.removable_member(
    v_role,
    exists (select 1 from public.squads s where s.id = v_id and s.owner_id = p_user),
    public.owned_squad_id(p_code, p_coach_key) is not null
  ) then
    raise exception 'unauthorized';
  end if;
  delete from public.squad_members where squad_id = v_id and user_id = p_user;
end;
$$;

-- Deleting the squad is the owner's alone now that a squad can have other coaches.
create or replace function public.delete_squad(p_code text, p_coach_key text)
returns void
language plpgsql security definer set search_path = public
as $$
begin
  delete from public.squads where id = public.owned_squad_id(p_code, p_coach_key);
  if not found then
    raise exception 'unauthorized';
  end if;
end;
$$;

revoke all on function public.create_squad_invite(text, text, text) from public;
revoke all on function public.revoke_squad_invite(text, text, text) from public;
revoke all on function public.invite_squad(text) from public;
revoke all on function public.squad_people(text, text) from public;
revoke all on function public.accept_join_request(text, text, uuid) from public;
revoke all on function public.decline_join_request(text, text, uuid) from public;
revoke all on function public.remove_squad_member(text, text, uuid) from public;
grant execute on function public.create_squad_invite(text, text, text) to anon, authenticated;
grant execute on function public.revoke_squad_invite(text, text, text) to anon, authenticated;
grant execute on function public.invite_squad(text) to anon, authenticated;
grant execute on function public.squad_people(text, text) to anon, authenticated;
grant execute on function public.accept_join_request(text, text, uuid) to anon, authenticated;
grant execute on function public.decline_join_request(text, text, uuid) to anon, authenticated;
grant execute on function public.remove_squad_member(text, text, uuid) to anon, authenticated;

-- Supabase grants every new function to anon too, which `from public` does not undo.
revoke all on function public.join_squad(text) from public, anon;
grant execute on function public.join_squad(text) to authenticated;
