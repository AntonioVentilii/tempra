-- squad_config is readable only by whoever holds the squad code.
-- Until now an open SELECT policy let anyone with the publishable key list
-- every squad's parameters (and their codes). Realtime postgres_changes was
-- the only reason for it: Realtime checks the table's RLS, and with no
-- accounts a row filter cannot know which code the caller holds.
-- Now nothing outside the RPCs reads the table:
--   * one-off reads go through get_squad(p_code), SECURITY DEFINER, as before;
--   * live pushes go through a trigger that broadcasts a `config` signal on
--     the public channel `squad:<code>`, the one athletes already join for
--     presence. The signal carries no config: any client on a public topic
--     can send the same event, so athletes only take it as "read it again"
--     and fetch the config through get_squad. A forged signal costs one read.
-- The topic and the event name mirror joinSquadChannel and CONFIG_EVENT in
-- src/lib/services/realtime.service.ts: change them together.
-- Apply it after the client that listens to the broadcast is deployed: an
-- older client still subscribes to postgres_changes on this table, and the
-- revoked SELECT makes Realtime refuse that subscription.
-- Applied to project znhomweyvdkkhvgcnvdc on 2026-12-13 as `squad_config_by_code_only`.

create or replace function public.broadcast_squad_config()
returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  perform realtime.send(
    jsonb_build_object('updated_at', new.updated_at),
    'config',
    'squad:' || new.code,
    false
  );
  return null;
end;
$$;

revoke all on function public.broadcast_squad_config() from public, anon, authenticated;

drop trigger if exists squad_config_broadcast on public.squad_config;
create trigger squad_config_broadcast
  after update on public.squad_config
  for each row execute function public.broadcast_squad_config();

drop policy if exists "squad_config is public to read" on public.squad_config;
revoke all on table public.squad_config from anon, authenticated;

do $$
begin
  if exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'squad_config'
  ) then
    alter publication supabase_realtime drop table public.squad_config;
  end if;
end;
$$;
