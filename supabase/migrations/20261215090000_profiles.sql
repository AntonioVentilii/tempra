-- Applied to project znhomweyvdkkhvgcnvdc on 2026-12-14 as `profiles`.
-- One profile per user of Supabase Auth: the handle squads will show, the name they go by and the
-- year of birth (to know a minor). Like the other tables it has no policy: it is read and written
-- only through the functions below, for the user who is signed in. The handle's shape mirrors
-- HANDLE_PATTERN in src/lib/constants/account.constants.ts.
create table public.profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  handle text not null unique check (handle ~ '^[a-z0-9_.]{3,20}$'),
  display_name text check (length(display_name) between 1 and 40),
  birth_year int check (birth_year between 1900 and 2100),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create or replace function public.my_profile()
returns table (handle text, display_name text, birth_year int)
language sql security definer set search_path = public stable
as $$
  select p.handle, p.display_name, p.birth_year from public.profiles p where p.user_id = auth.uid();
$$;

create or replace function public.save_profile(p_handle text, p_display_name text, p_birth_year int)
returns void
language plpgsql security definer set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'not signed in';
  end if;
  -- The table's checks refuse a handle or a name of the wrong shape.
  insert into public.profiles (user_id, handle, display_name, birth_year)
  values (auth.uid(), lower(trim(p_handle)), nullif(trim(p_display_name), ''), p_birth_year)
  on conflict (user_id) do update
    set handle = excluded.handle,
        display_name = excluded.display_name,
        birth_year = excluded.birth_year,
        updated_at = now();
exception
  when unique_violation then
    raise exception 'handle taken';
end;
$$;

revoke all on function public.my_profile() from public;
revoke all on function public.save_profile(text, text, int) from public;
grant execute on function public.my_profile() to authenticated;
grant execute on function public.save_profile(text, text, int) to authenticated;
