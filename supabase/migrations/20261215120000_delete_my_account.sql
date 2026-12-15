-- A signed-in person deletes their own account from inside the app, as Apple requires: the login
-- (auth.users with its identities, sessions and factors) and everything that hangs off it. The
-- function acts only on auth.uid(), so nobody can delete someone else, and the app never needs a
-- service-role key.
--
-- What goes with the person is decided by the foreign keys, not by this function: every table that
-- holds a person's data references auth.users (id) with `on delete cascade` (profiles today, squad
-- memberships with PR B). Records the law requires to outlive the account (payments, once there
-- are any) reference it with `on delete set null` instead and keep only what the law asks for:
-- that is where the exception plugs in, without changing this function.
--
-- Applied to project znhomweyvdkkhvgcnvdc on 2026-12-15 as `delete_my_account` and
-- `delete_my_account_revoke_anon` (Supabase had granted it to anon by default).
create or replace function public.delete_my_account()
returns void
language plpgsql security definer set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'not signed in';
  end if;

  delete from auth.users where id = auth.uid();
end;
$$;

-- Supabase grants new functions to anon by default: this one is for signed-in people only.
revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
