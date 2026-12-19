-- The program per athlete (accounts correction 7, docs/ai/accounts-and-plans.md, "The program"). A
-- coaching link holds the athlete's own program: for an athlete in a squad, the fields the coach
-- overrides for them alone (the rest follow the squad); for an avulso athlete, their whole program,
-- kept as what differs from the default (the coach's template, until templates exist). An athlete
-- reads it without asking for it: get_squad gives a squad's athlete their own program, and
-- my_program gives it to an avulso athlete. Validated as update_squad_config does.
-- Not applied yet: to project znhomweyvdkkhvgcnvdc as `program_per_athlete`, after Antonio's yes,
-- and after `one_visibility_rule`.

alter table public.coaching_links add column if not exists program jsonb not null default '{}'::jsonb;
alter table public.coaching_links add column if not exists program_updated_at timestamptz;

-- What a program may be, the squad's or an athlete's: a JSON object of a bounded size, with at
-- least one game when it names the games. The one place the rule lives; update_squad_config and
-- set_athlete_program ask it.
create or replace function public.check_config(p_config jsonb)
returns void
language plpgsql immutable set search_path = public
as $$
begin
  if p_config is null or jsonb_typeof(p_config) <> 'object' then
    raise exception 'invalid config';
  end if;
  if pg_column_size(p_config) > 32768 then
    raise exception 'config too large';
  end if;
  if p_config ? 'games'
    and (jsonb_typeof(p_config->'games') <> 'array' or jsonb_array_length(p_config->'games') = 0) then
    raise exception 'no games';
  end if;
end;
$$;

revoke all on function public.check_config(jsonb) from public, anon, authenticated;

-- As in 20261215100000_squad_members.sql, with the check in check_config.
create or replace function public.update_squad_config(p_code text, p_coach_key text, p_config jsonb)
returns table (config jsonb, updated_at timestamptz)
language plpgsql security definer set search_path = public
as $$
declare
  v_id uuid;
begin
  perform public.check_config(p_config);
  v_id := public.coached_squad_id(p_code, p_coach_key);
  if v_id is null then
    raise exception 'unauthorized';
  end if;
  update public.squad_config set config = p_config, updated_at = now() where squad_id = v_id;
  return query select c.config, c.updated_at from public.squad_config c where c.squad_id = v_id;
end;
$$;

-- The link a coach acts on for one athlete: in a squad of theirs by its code (any coach of it, or the
-- key), or, with no code, the signed-in coach's own link with an avulso athlete.
create or replace function public.coached_link_id(p_code text, p_coach_key text, p_user uuid)
returns uuid
language sql set search_path = public stable
as $$
  select l.id from public.coaching_links l
  where l.athlete_id = p_user and l.status <> 'ended'
    and (
      (p_code is not null and l.squad_id = public.coached_squad_id(p_code, p_coach_key))
      or (p_code is null and l.squad_id is null and l.coach_id = auth.uid())
    );
$$;

revoke all on function public.coached_link_id(text, text, uuid) from public, anon, authenticated;

-- What the coach set for one athlete: the fields that differ from the squad's program, or from the
-- default for an avulso athlete. Nothing set is `{}`.
create or replace function public.athlete_program(p_code text, p_coach_key text, p_user uuid)
returns jsonb
language plpgsql security definer set search_path = public stable
as $$
declare
  v_program jsonb;
begin
  select l.program into v_program from public.coaching_links l
  where l.id = public.coached_link_id(p_code, p_coach_key, p_user);
  if not found then
    raise exception 'unauthorized';
  end if;
  return v_program;
end;
$$;

-- The coach sets one athlete's program, replacing what was set; `{}` makes them follow the squad (or
-- the default) again.
create or replace function public.set_athlete_program(p_code text, p_coach_key text, p_user uuid, p_program jsonb)
returns void
language plpgsql security definer set search_path = public
as $$
begin
  perform public.check_config(p_program);
  update public.coaching_links set program = p_program, program_updated_at = now()
  where id = public.coached_link_id(p_code, p_coach_key, p_user);
  if not found then
    raise exception 'unauthorized';
  end if;
end;
$$;

-- The `config` signal on a squad's channel, which tells its athletes to read their program again.
-- The one place its topic and event live, mirroring joinSquadChannel and CONFIG_EVENT in
-- src/lib/services/realtime.service.ts: change them together.
create or replace function public.signal_squad_config(p_code text, p_at timestamptz)
returns void
language sql security definer set search_path = public
as $$
  select realtime.send(jsonb_build_object('updated_at', p_at), 'config', 'squad:' || p_code, false);
$$;

revoke all on function public.signal_squad_config(text, timestamptz) from public, anon, authenticated;

-- As in 20261213120000_squad_config_by_code_only.sql, through signal_squad_config.
create or replace function public.broadcast_squad_config()
returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  perform public.signal_squad_config(new.code, new.updated_at);
  return null;
end;
$$;

-- An athlete's program changed: the same signal on their squad's channel, so a signed-in athlete
-- gets it live as they get the squad's. An avulso link has no channel and reads it at its next poll.
create or replace function public.broadcast_link_program()
returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  perform public.signal_squad_config(s.code, new.program_updated_at)
  from public.squads s where s.id = new.squad_id;
  return null;
end;
$$;

revoke all on function public.broadcast_link_program() from public, anon, authenticated;

drop trigger if exists coaching_links_program_broadcast on public.coaching_links;
create trigger coaching_links_program_broadcast
  after update of program on public.coaching_links
  for each row when (new.squad_id is not null and new.program is distinct from old.program)
  execute function public.broadcast_link_program();

-- As in 20261024090000_core.sql, and for a signed-in athlete linked in the squad their own program:
-- the squad's with their fields over it, changed whenever either changes.
create or replace function public.get_squad(p_code text)
returns table (code text, name text, config jsonb, updated_at timestamptz)
language sql security definer set search_path = public stable
as $$
  select s.code, s.name, c.config || coalesce(l.program, '{}'::jsonb),
    greatest(c.updated_at, l.program_updated_at)
  from public.squads s
  join public.squad_config c on c.squad_id = s.id
  left join public.coaching_links l
    on l.squad_id = s.id and l.athlete_id = auth.uid() and l.status <> 'ended'
  where s.code = upper(trim(p_code));
$$;

-- An avulso athlete's program: the default with their coach's fields over it; no row for anyone
-- else (an athlete in a squad reads theirs with get_squad).
create or replace function public.my_program()
returns table (config jsonb, updated_at timestamptz)
language sql security definer set search_path = public stable
as $$
  select public.default_squad_config() || l.program, coalesce(l.program_updated_at, l.started_at)
  from public.coaching_links l
  where l.athlete_id = auth.uid() and l.status <> 'ended' and l.squad_id is null;
$$;

revoke all on function public.athlete_program(text, text, uuid) from public;
revoke all on function public.set_athlete_program(text, text, uuid, jsonb) from public;
grant execute on function public.athlete_program(text, text, uuid) to anon, authenticated;
grant execute on function public.set_athlete_program(text, text, uuid, jsonb) to anon, authenticated;
-- Supabase grants every new function to anon too, which `from public` does not undo.
revoke all on function public.my_program() from public, anon;
grant execute on function public.my_program() to authenticated;
