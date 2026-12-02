-- Grimm Triage: profile avatars (Profile page).
--
-- Run once in the Supabase dashboard after 0001_accounts.sql: SQL Editor > New query > paste this
-- file > Run. It runs as the default `postgres` role. Everything is in one transaction: if any
-- statement or the self-test at the end fails, nothing changes. Safe to run again.
--
-- What it changes:
--   - public.profiles gets a nullable `avatar` column: the short id of one of the 12 monster
--     avatars (AVATAR_IDS in src/accounts.js; test/profile.test.js checks the lists agree), or null
--     for "no avatar" (the game shows 👤). Any other value is rejected by a check constraint.
--   - Players may update their own avatar (column privilege + the existing "rename own" policy:
--     row level security still limits every update to the caller's own row).
--   - leaderboard() also returns each player's avatar. Its return type changes, so it is dropped
--     and created again (with the same privileges).
-- The email address and sign-in provider are never copied into public tables.
--
-- Until this file is run the game still works: it reads profiles without the avatar column, the
-- leaderboard shows 👤 for everyone, and saving an avatar shows a gentle "not switched on yet" note.

begin;

-- ---------------------------------------------------------------------------------------------
-- The avatar column and its allowed values.
alter table public.profiles add column if not exists avatar text;

alter table public.profiles drop constraint if exists profiles_avatar_valid;
alter table public.profiles add constraint profiles_avatar_valid check (
  avatar is null or avatar in (
    'vampire', 'zombie', 'ghost', 'pumpkin', 'bat', 'witch',
    'wolf', 'skull', 'spider', 'troll', 'alien', 'robot'
  )
);

-- ---------------------------------------------------------------------------------------------
-- Row level security: unchanged from 0001, restated so this file is safe on its own. Players can
-- read and update only their own profile row.
alter table public.profiles enable row level security;

drop policy if exists "profiles: read own" on public.profiles;
create policy "profiles: read own" on public.profiles
  for select to authenticated using ((select auth.uid()) = id);

drop policy if exists "profiles: rename own" on public.profiles;
create policy "profiles: rename own" on public.profiles
  for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

-- Column privileges: players may change only their display name and avatar. Signed-out visitors
-- still get nothing (no grant to anon).
revoke update on table public.profiles from anon, authenticated;
grant update (display_name, avatar) on table public.profiles to authenticated;

-- ---------------------------------------------------------------------------------------------
-- leaderboard(): as in 0001, plus the avatar id. Top 50 players by best single-night score, plus
-- the caller's own row when outside the top 50. Exposes only rank, display name, avatar, best
-- score, nights played and whether the row is the caller's.
drop function if exists public.leaderboard();

create function public.leaderboard()
returns table (
  rank bigint,
  display_name text,
  avatar text,
  best_score integer,
  nights_played bigint,
  is_me boolean
)
language sql
stable
security definer
set search_path = ''
as $$
  with stats as (
    select r.user_id, max(r.score) as best_score, count(*) as nights_played
    from public.results r
    group by r.user_id
  ),
  ranked as (
    select
      rank() over (order by s.best_score desc) as rank,
      row_number() over (order by s.best_score desc, s.nights_played desc, p.created_at, p.id) as pos,
      p.display_name,
      p.avatar,
      s.best_score,
      s.nights_played,
      coalesce(s.user_id = auth.uid(), false) as is_me
    from stats s
    join public.profiles p on p.id = s.user_id
  )
  select k.rank, k.display_name, k.avatar, k.best_score, k.nights_played, k.is_me
  from ranked k
  where k.pos <= 50 or k.is_me
  order by k.pos;
$$;

revoke all on function public.leaderboard() from public, anon, authenticated;
grant execute on function public.leaderboard() to anon, authenticated;

-- ---------------------------------------------------------------------------------------------
-- Self-test: the column, the constraint and the new leaderboard column exist.
do $$
begin
  assert exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'profiles' and column_name = 'avatar'
  ), 'profiles.avatar is missing';
  assert exists (
    select 1 from pg_constraint
    where conname = 'profiles_avatar_valid' and conrelid = 'public.profiles'::regclass
  ), 'profiles_avatar_valid is missing';
  assert exists (
    select 1 from information_schema.routines r
    join information_schema.parameters p on p.specific_name = r.specific_name
    where r.routine_schema = 'public' and r.routine_name = 'leaderboard' and p.parameter_name = 'avatar'
  ), 'leaderboard() does not return avatar';
end;
$$;

commit;
