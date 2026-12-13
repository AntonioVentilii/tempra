-- squad_config is readable only by whoever holds the squad code: no policy,
-- no grant, out of the Realtime publication. Reads go through get_squad; after
-- each update a trigger sends an empty `config` signal on `squad:<code>` and
-- athletes read again (why it is empty: docs/ai/backend/README.md, Realtime).
-- The event and the topic mirror CONFIG_EVENT and joinSquadChannel in
-- src/lib/services/realtime.service.ts: change them together.
-- Apply it after the client that listens to the broadcast is deployed: an
-- older client still subscribes to postgres_changes on this table, and the
-- revoked SELECT makes Realtime refuse that subscription.
-- Applied to project znhomweyvdkkhvgcnvdc on <date> as `squad_config_by_code_only`.

create or replace function public.broadcast_squad_config()
returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  perform realtime.send(
    '{}'::jsonb,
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
