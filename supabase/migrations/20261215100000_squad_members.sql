-- Squads tied to accounts (stage 3, PR B). A person signed in with Supabase Auth belongs to
-- squads with a role, coach or athlete, one role per squad: the same account can coach one squad
-- and train in another. The coach who creates a squad while signed in owns it, and the squad has
-- no coach key: the account is the credential. Squads without an owner keep their key and work
-- exactly as before. Like every table here, squad_members has no policy: it is read and written
-- only through the functions below.
-- Seams left for the next PRs: invites add athletes and other coaches to squad_members (C);
-- results gain their user and per-user progress (D); today's squads and names move to accounts
-- by proving the key (E). Until E, a squad has either an owner or a key.
-- The roles mirror SquadRole in src/lib/types/config.ts.
-- Applied to project znhomweyvdkkhvgcnvdc on 2026-12-15 as `squad_members`.

-- An owner's squad goes with the owner's account, as delete_squad takes it with its results.
alter table public.squads add column if not exists owner_id uuid references auth.users (id) on delete cascade;
alter table public.squads alter column coach_key drop not null;
alter table public.squads drop constraint if exists squads_reachable;
alter table public.squads add constraint squads_reachable check (owner_id is not null or coach_key is not null);
create index if not exists squads_owner_idx on public.squads (owner_id) where owner_id is not null;

create table if not exists public.squad_members (
  squad_id uuid not null references public.squads (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null check (role in ('coach', 'athlete')),
  joined_at timestamptz not null default now(),
  primary key (squad_id, user_id)
);

create index if not exists squad_members_user_idx on public.squad_members (user_id);

alter table public.squad_members enable row level security;
revoke all on table public.squad_members from anon, authenticated;

-- The squad a coach acts on: by its key (a squad without owner) or, signed in, as one of its
-- coaches. Every coach function asks it, so the two ways in cannot drift apart.
create or replace function public.coached_squad_id(p_code text, p_coach_key text)
returns uuid
language sql set search_path = public stable
as $$
  select s.id from public.squads s
  where s.code = upper(trim(p_code))
    and (
      s.coach_key = p_coach_key
      or exists (
        select 1 from public.squad_members m
        where m.squad_id = s.id and m.user_id = auth.uid() and m.role = 'coach'
      )
    );
$$;

-- A new squad with its default config, under a key or an owner; the callers say which.
-- The two helpers run only inside the functions below, which run as the owner: nobody else may
-- call them.
create or replace function public.insert_squad(p_name text, p_coach_key text, p_owner uuid)
returns table (new_id uuid, new_code text, new_config jsonb)
language plpgsql set search_path = public
as $$
declare
  v_code text := public.gen_squad_code();
  v_config jsonb := public.default_squad_config();
  v_id uuid;
begin
  if p_name is null or length(trim(p_name)) = 0 or length(p_name) > 60 then
    raise exception 'invalid squad name';
  end if;
  insert into public.squads (code, name, coach_key, owner_id)
  values (v_code, trim(p_name), p_coach_key, p_owner)
  returning id into v_id;
  insert into public.squad_config (squad_id, code, config) values (v_id, v_code, v_config);
  return query select v_id, v_code, v_config;
end;
$$;

revoke all on function public.coached_squad_id(text, text) from public, anon, authenticated;
revoke all on function public.insert_squad(text, text, uuid) from public, anon, authenticated;

create or replace function public.create_squad(p_name text)
returns table (code text, coach_key text, config jsonb)
language plpgsql security definer set search_path = public
as $$
declare
  v_key text := encode(extensions.gen_random_bytes(18), 'hex');
begin
  return query select n.new_code, v_key, n.new_config from public.insert_squad(p_name, v_key, null) n;
end;
$$;

-- Signed in: a squad owned by the caller, who is its first coach. No key comes back.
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
  insert into public.squad_members (squad_id, user_id, role) values (v_squad.new_id, auth.uid(), 'coach');
  return query select v_squad.new_code, v_squad.new_config;
end;
$$;

-- Every squad the caller belongs to, with their role in it, the latest joined first.
create or replace function public.my_squads()
returns table (code text, name text, role text)
language sql security definer set search_path = public stable
as $$
  select s.code, s.name, m.role
  from public.squad_members m
  join public.squads s on s.id = m.squad_id
  where m.user_id = auth.uid()
  order by m.joined_at desc;
$$;

-- The coach functions, unchanged but for who may call them: the key, or a coach of the squad.
create or replace function public.update_squad_config(p_code text, p_coach_key text, p_config jsonb)
returns table (config jsonb, updated_at timestamptz)
language plpgsql security definer set search_path = public
as $$
declare
  v_id uuid;
begin
  if p_config is null or jsonb_typeof(p_config) <> 'object' then
    raise exception 'invalid config';
  end if;
  if pg_column_size(p_config) > 32768 then
    raise exception 'config too large';
  end if;
  v_id := public.coached_squad_id(p_code, p_coach_key);
  if v_id is null then
    raise exception 'unauthorized';
  end if;
  update public.squad_config set config = p_config, updated_at = now() where squad_id = v_id;
  return query select c.config, c.updated_at from public.squad_config c where c.squad_id = v_id;
end;
$$;

-- `r.code` keeps the results' (code, created_at) index in use; the sub-select asks once.
create or replace function public.list_results(p_code text, p_coach_key text, p_limit int default 200)
returns setof public.results
language sql security definer set search_path = public stable
as $$
  select r.* from public.results r
  where r.code = upper(trim(p_code)) and r.squad_id = (select public.coached_squad_id(p_code, p_coach_key))
  order by r.created_at desc
  limit least(coalesce(p_limit, 200), 1000);
$$;

create or replace function public.athlete_totals(p_code text, p_coach_key text)
returns table (athlete text, xp int, blocks int)
language sql security definer set search_path = public stable
as $$
  select r.athlete, sum(r.score)::int, count(*)::int
  from public.results r
  where r.code = upper(trim(p_code)) and r.squad_id = (select public.coached_squad_id(p_code, p_coach_key))
  group by r.athlete;
$$;

create or replace function public.delete_athlete_results(p_code text, p_coach_key text, p_athlete text)
returns int
language plpgsql security definer set search_path = public
as $$
declare
  v_id uuid;
  v_count int;
begin
  if p_athlete is null or length(trim(p_athlete)) = 0 or length(p_athlete) > 40 then
    raise exception 'invalid athlete name';
  end if;
  v_id := public.coached_squad_id(p_code, p_coach_key);
  if v_id is null then
    raise exception 'unauthorized';
  end if;
  delete from public.results where squad_id = v_id and athlete = trim(p_athlete);
  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

create or replace function public.delete_squad(p_code text, p_coach_key text)
returns void
language plpgsql security definer set search_path = public
as $$
begin
  delete from public.squads where id = public.coached_squad_id(p_code, p_coach_key);
  if not found then
    raise exception 'unauthorized';
  end if;
end;
$$;

-- Supabase grants every new function to anon too, which `from public` does not undo.
revoke all on function public.create_my_squad(text) from public, anon;
revoke all on function public.my_squads() from public, anon;
grant execute on function public.create_my_squad(text) to authenticated;
grant execute on function public.my_squads() to authenticated;
