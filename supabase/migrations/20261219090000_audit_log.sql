-- The audit log (accounts correction 1, docs/ai/accounts-and-plans.md): one row for every question
-- asked and every right granted or taken back, so who agreed to what, and when, is never lost. Rows
-- are only ever added: no role may change or delete one, the database owner included (the trigger
-- below), and only the functions that do the thing write its row (`audit`, callable by them alone).
-- A row names people and squads by id without a foreign key, so it outlives them: whether it should
-- outlive a deleted account, and with what, is open with the lawyer; until then it keeps ids only,
-- never a name or an e-mail.
-- What gets logged today: a squad's links made, revoked and used, the requests of a full squad and
-- their answers, and members removed. Coaching links, consents and plans add their actions as they
-- arrive.
-- Not applied yet: to project znhomweyvdkkhvgcnvdc as `audit_log`, after Antonio's yes.

-- What happened: the one list of actions, which a new kind of row extends here first.
do $$
begin
  create domain public.audit_action as text check (value in (
    'invite_created', 'invite_revoked', 'invite_used',
    'join_requested', 'join_accepted', 'join_declined',
    'member_removed'
  ));
exception
  when duplicate_object then null;
end;
$$;

create table if not exists public.audit_log (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  action public.audit_action not null,
  -- Who did it: the account signed in, none for the key of a squad without owner.
  actor uuid,
  -- Who it is about, when that is someone else: the person let in, refused or removed.
  subject uuid,
  squad_id uuid,
  -- The text the person was shown, as its catalog key with its version, and what they answered.
  shown text check (length(shown) <= 80),
  answer text check (length(answer) <= 40),
  details jsonb not null default '{}'::jsonb check (pg_column_size(details) <= 2048)
);

alter table public.audit_log enable row level security;
revoke all on table public.audit_log from anon, authenticated;

create or replace function public.audit_log_append_only()
returns trigger
language plpgsql set search_path = public
as $$
begin
  raise exception 'audit log is append-only';
end;
$$;

drop trigger if exists audit_log_no_change on public.audit_log;
create trigger audit_log_no_change before update or delete on public.audit_log
  for each row execute function public.audit_log_append_only();
drop trigger if exists audit_log_no_truncate on public.audit_log;
create trigger audit_log_no_truncate before truncate on public.audit_log
  for each statement execute function public.audit_log_append_only();

-- One row, by whoever is signed in. Only the functions below call it.
create or replace function public.audit(
  p_action public.audit_action,
  p_squad uuid default null,
  p_subject uuid default null,
  p_details jsonb default '{}'::jsonb,
  p_shown text default null,
  p_answer text default null
)
returns void
language sql set search_path = public
as $$
  insert into public.audit_log (action, actor, subject, squad_id, details, shown, answer)
  values (p_action, auth.uid(), p_subject, p_squad, coalesce(p_details, '{}'::jsonb), p_shown, p_answer);
$$;

revoke all on function public.audit_log_append_only() from public, anon, authenticated;
revoke all on function public.audit(public.audit_action, uuid, uuid, jsonb, text, text) from public, anon, authenticated;

-- The functions of 20261215140000_squad_invites.sql, each now writing its row.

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
  if found then
    perform public.audit('invite_created', p_squad => v_id, p_details => jsonb_build_object('role', p_role));
  end if;
end;
$$;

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
  if found then
    perform public.audit('invite_revoked', p_squad => v_id, p_details => jsonb_build_object('role', p_role));
  end if;
end;
$$;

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
        if found then
          perform public.audit('join_requested', p_squad => v_invite.squad_id);
        end if;
        return query select null::text, v_invite.name, 'athlete'::text, 'requested'::text;
        return;
    end;
  end if;
  delete from public.squad_join_requests r
  where r.squad_id = v_invite.squad_id and r.user_id = auth.uid();
  perform public.audit(
    'invite_used', p_squad => v_invite.squad_id, p_details => jsonb_build_object('role', v_invite.role)
  );
  return query select v_invite.code, v_invite.name, v_invite.role::text, 'member'::text;
end;
$$;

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
    perform public.audit('join_accepted', p_squad => v_id, p_subject => p_user);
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
  if found then
    perform public.audit('join_declined', p_squad => v_id, p_subject => p_user);
  end if;
end;
$$;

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
  if found then
    perform public.audit(
      'member_removed', p_squad => v_id, p_subject => p_user, p_details => jsonb_build_object('role', v_role)
    );
  end if;
end;
$$;
