-- Grimm Triage: Chinese-classic monster avatars (Profile page).
--
-- Run once in the Supabase dashboard after 0002_profile_avatar.sql: SQL Editor > New query > paste
-- this file > Run. It runs as the default `postgres` role. Everything is in one transaction: if any
-- statement or the self-test at the end fails, nothing changes. Safe to run again.
--
-- What it changes: only the check constraint profiles_avatar_valid on public.profiles.avatar. It
-- is dropped and added again so it allows the 12 classic monster ids from 0002 plus 12 Chinese
-- monsters (AVATAR_IDS in src/accounts.js; test/cnavatars.test.js checks the lists agree), or null
-- for "no avatar". No other table, column, policy, grant or function is touched.
--   西游记 Journey to the West:  baigujing 白骨精, niumowang 牛魔王, tieshan 铁扇公主,
--                                honghaier 红孩儿, zhizhujing 蜘蛛精, jinjiao 金角大王
--   聊斋志异 Strange Tales:      niexiaoqian 聂小倩, huapi 画皮, huxian 狐仙,
--                                shuyao 树妖姥姥, yingning 婴宁, xiaoxie 小谢
--
-- Until this file is run the game still works: the Chinese monsters show in the picker, and saving
-- one shows the gentle "not switched on yet" note while the classic avatars save as before.

begin;

alter table public.profiles drop constraint if exists profiles_avatar_valid;
alter table public.profiles add constraint profiles_avatar_valid check (
  avatar is null or avatar in (
    'vampire', 'zombie', 'ghost', 'pumpkin', 'bat', 'witch',
    'wolf', 'skull', 'spider', 'troll', 'alien', 'robot',
    'baigujing', 'niumowang', 'tieshan', 'honghaier', 'zhizhujing', 'jinjiao',
    'niexiaoqian', 'huapi', 'huxian', 'shuyao', 'yingning', 'xiaoxie'
  )
);

-- ---------------------------------------------------------------------------------------------
-- Self-test: the constraint exists, is validated, and names every allowed id.
do $$
declare
  def text;
  id text;
begin
  select pg_get_constraintdef(c.oid) into def
  from pg_constraint c
  where c.conname = 'profiles_avatar_valid' and c.conrelid = 'public.profiles'::regclass and c.contype = 'c' and c.convalidated;
  assert def is not null, 'profiles_avatar_valid is missing or not validated';
  foreach id in array array[
    'vampire', 'zombie', 'ghost', 'pumpkin', 'bat', 'witch',
    'wolf', 'skull', 'spider', 'troll', 'alien', 'robot',
    'baigujing', 'niumowang', 'tieshan', 'honghaier', 'zhizhujing', 'jinjiao',
    'niexiaoqian', 'huapi', 'huxian', 'shuyao', 'yingning', 'xiaoxie'
  ] loop
    assert position('''' || id || '''' in def) > 0, format('profiles_avatar_valid does not allow %s', id);
  end loop;
  assert (
    select count(*) from pg_constraint
    where conname = 'profiles_avatar_valid' and conrelid = 'public.profiles'::regclass
  ) = 1, 'expected exactly one profiles_avatar_valid';
end;
$$;

commit;
