-- Grimm Triage: all-time total score leaderboard.
--
-- Run once in the Supabase dashboard after 0001_accounts.sql and 0002_profile_avatar.sql:
-- SQL Editor > New query > paste this file > Run. It runs as the default `postgres` role.
-- Everything is in one transaction: if any statement or the self-test at the end fails, nothing
-- changes. Safe to run again.
--
-- What it changes:
--   - Adds public.leaderboard_total(): the top 50 players by the sum of every saved night's score,
--     plus the caller's own row when outside the top 50. Ties on the total are broken by the best
--     single night, then by who signed up first.
--   - It exposes only rank, display name, avatar, total score, nights played, best score and
--     whether the row is the caller's: never an email, user id or sign-in provider.
--   - leaderboard() (best single night) is NOT changed.
--
-- Until this file is run the game still works: the "All-time total" view of the Leaderboard shows
-- a gentle "not available yet" note, and the "Best night" view is unaffected.

begin;

-- ---------------------------------------------------------------------------------------------
-- leaderboard_total(): security definer so it can read every player's results and profile, which
-- row level security otherwise limits to the caller's own rows.
drop function if exists public.leaderboard_total();

create function public.leaderboard_total()
returns table (
  rank bigint,
  display_name text,
  avatar text,
  total_score bigint,
  nights_played bigint,
  best_score integer,
  is_me boolean
)
language sql
stable
security definer
set search_path = ''
as $$
  with stats as (
    select
      r.user_id,
      sum(r.score)::bigint as total_score,
      count(*) as nights_played,
      max(r.score) as best_score
    from public.results r
    group by r.user_id
  ),
  ranked as (
    select
      rank() over (order by s.total_score desc, s.best_score desc) as rank,
      row_number() over (order by s.total_score desc, s.best_score desc, p.created_at, p.id) as pos,
      p.display_name,
      p.avatar,
      s.total_score,
      s.nights_played,
      s.best_score,
      coalesce(s.user_id = auth.uid(), false) as is_me
    from stats s
    join public.profiles p on p.id = s.user_id
  )
  select k.rank, k.display_name, k.avatar, k.total_score, k.nights_played, k.best_score, k.is_me
  from ranked k
  where k.pos <= 50 or k.is_me
  order by k.pos;
$$;

revoke all on function public.leaderboard_total() from public, anon, authenticated;
grant execute on function public.leaderboard_total() to anon, authenticated;

-- ---------------------------------------------------------------------------------------------
-- Self-test: the new function exists with the expected columns and privileges, and the
-- best-night leaderboard() from 0002 is still there.
do $$
begin
  assert exists (
    select 1 from pg_proc
    where oid = 'public.leaderboard_total()'::regprocedure and prosecdef
  ), 'leaderboard_total() is missing or not security definer';
  assert exists (
    select 1 from information_schema.routines r
    join information_schema.parameters p on p.specific_name = r.specific_name
    where r.routine_schema = 'public' and r.routine_name = 'leaderboard_total' and p.parameter_name = 'total_score'
  ), 'leaderboard_total() does not return total_score';
  assert not exists (
    select 1 from information_schema.routines r
    join information_schema.parameters p on p.specific_name = r.specific_name
    where r.routine_schema = 'public' and r.routine_name = 'leaderboard_total'
      and p.parameter_name in ('user_id', 'id', 'email', 'provider')
  ), 'leaderboard_total() exposes a private column';
  assert has_function_privilege('anon', 'public.leaderboard_total()', 'execute'), 'anon cannot run leaderboard_total()';
  assert has_function_privilege('authenticated', 'public.leaderboard_total()', 'execute'), 'authenticated cannot run leaderboard_total()';
  assert exists (
    select 1 from information_schema.routines r
    join information_schema.parameters p on p.specific_name = r.specific_name
    where r.routine_schema = 'public' and r.routine_name = 'leaderboard' and p.parameter_name = 'avatar'
  ), 'leaderboard() from 0002 is missing';
end;
$$;

commit;
