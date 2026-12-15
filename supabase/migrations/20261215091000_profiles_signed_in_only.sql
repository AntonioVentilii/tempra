-- Applied to project znhomweyvdkkhvgcnvdc on 2026-12-14 as `profiles_signed_in_only`.
-- Supabase grants every new table and function in public to anon and authenticated by default,
-- which `revoke ... from public` does not undo. As for the other tables, profiles is reached only
-- through its functions, and those are for the signed-in user only.
revoke all on table public.profiles from anon, authenticated;
revoke execute on function public.my_profile() from anon;
revoke execute on function public.save_profile(text, text, int) from anon;
