// Profile page: avatars (src/accounts.js), the Profile panel markup (src/accountview.js), the
// avatar on the leaderboard, the wiring in src/app.js and index.html, and the static checks on
// supabase/migrations/0002_profile_avatar.sql. Every network call goes to a mocked fetch.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  AVATARS, AVATAR_IDS, CLASSIC_AVATAR_IDS, DEFAULT_AVATAR, validateAvatar, avatarEmoji, maskEmail, myRank, leaderboardModel, createAccountService, PROFILE_KEY,
} from '../src/accounts.js';
import { profileHtml, avatarPickerHtml, accountButtonHtml, leaderboardHtml, memberSinceText } from '../src/accountview.js';
import { SESSION_KEY } from '../src/supabase.js';
import { t, LANGS, STRINGS } from '../src/i18n.js';

const root = new URL('../', import.meta.url);
const read = (path) => readFileSync(new URL(path, root), 'utf8');
const sql = read('supabase/migrations/0002_profile_avatar.sql');
const app = read('src/app.js');
const html = read('index.html');

const CONFIG = { enabled: true, url: 'https://example-project.supabase.co', key: 'sb_publishable_test_key' };
const USER = '6f1d2c3b-4a5e-4f60-8a71-92b3c4d5e6f7';
const NOW = Date.UTC(2026, 11, 2, 12, 0, 0);
const trFor = (lang) => (key, vars) => t(key, lang, vars);
// Any profile/avatar/account/progress key left untranslated in the output.
const rawKeys = (s) => [...s.matchAll(/\b(profile|avatar|account|progress|board)\.[a-z][\w.]*/g)].map((m) => m[0]).filter((k) => STRINGS[k]);

function memoryStorage(initial = {}) {
  const m = new Map(Object.entries(initial));
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), map: m };
}
const storedSession = (provider = 'email') => JSON.stringify({ access_token: 'access-1', refresh_token: 'refresh-1', expires_at: Math.floor(NOW / 1000) + 3600, user_id: USER, provider });

// A fake Supabase. `avatarColumn: false` behaves like a database without 0002 run.
function fakeSupabase({ avatarColumn = true, avatar = 'ghost', metadata = {} } = {}) {
  const calls = [];
  const fetch = async (url, init = {}) => {
    const call = { url, method: init.method ?? 'GET', body: init.body ? JSON.parse(init.body) : undefined };
    calls.push(call);
    const reply = (status, body) => ({ ok: status >= 200 && status < 300, status, text: async () => (body === undefined ? '' : JSON.stringify(body)) });
    if (call.method === 'GET' && /\/rest\/v1\/profiles\?select=/.test(url)) {
      if (/avatar/.test(url) && !avatarColumn) return reply(400, { code: '42703', message: 'column profiles.avatar does not exist' });
      return reply(200, [{ display_name: 'Night Nurse 4821', created_at: '2026-11-27T12:00:00Z', ...(avatarColumn ? { avatar } : {}) }]);
    }
    if (call.method === 'PATCH' && /\/rest\/v1\/profiles\?id=eq\./.test(url)) {
      if ('avatar' in call.body && !avatarColumn) return reply(400, { code: 'PGRST204', message: "Could not find the 'avatar' column" });
      if ('avatar' in call.body && call.body.avatar !== null && !AVATAR_IDS.includes(call.body.avatar)) return reply(400, { code: '23514' });
      return reply(204);
    }
    if (call.method === 'GET' && /\/auth\/v1\/user$/.test(url)) return reply(200, { id: USER, email: 'lqingsheng@gmail.com', app_metadata: { provider: 'email' }, user_metadata: metadata });
    if (call.method === 'PUT' && /\/auth\/v1\/user$/.test(url)) return reply(200, { id: USER });
    throw new TypeError('offline');
  };
  return { fetch, calls };
}

// ---- avatars ----

test('a fixed set of 24 monster avatars (12 classic, 12 Chinese) with unique short ids', () => {
  assert.equal(AVATARS.length, 24);
  assert.equal(new Set(AVATAR_IDS).size, 24);
  for (const a of AVATARS) {
    assert.match(a.id, /^[a-z]{2,12}$/);
    assert.ok(a.emoji && a.emoji !== DEFAULT_AVATAR);
  }
  assert.deepEqual(AVATARS.slice(0, 12).map((a) => a.emoji), ['🧛', '🧟', '👻', '🎃', '🦇', '🧙', '🐺', '💀', '🕷️', '🧌', '👽', '🤖']);
});

test('validateAvatar accepts only the allowed ids, or empty for none', () => {
  for (const id of AVATAR_IDS) assert.deepEqual(validateAvatar(id), { ok: true, value: id });
  for (const none of [null, undefined, '']) assert.deepEqual(validateAvatar(none), { ok: true, value: null });
  for (const bad of ['dragon', '🧛', 'Ghost', ' ghost', '<script>', 42, {}, ['ghost']]) assert.deepEqual(validateAvatar(bad), { ok: false, error: 'invalid' }, String(bad));
});

test('avatarEmoji maps ids to emoji and anything else to 👤', () => {
  assert.equal(avatarEmoji('vampire'), '🧛');
  assert.equal(avatarEmoji('robot'), '🤖');
  for (const x of [null, undefined, '', 'dragon', '<img>']) assert.equal(avatarEmoji(x), '👤');
});

test('maskEmail shows the first and last letter of the name and the domain', () => {
  assert.equal(maskEmail('lqingsheng@gmail.com'), 'l***g@gmail.com');
  assert.equal(maskEmail('ab@x.org'), 'a***b@x.org');
  assert.equal(maskEmail('a@x.org'), 'a***@x.org');
  for (const bad of [null, '', 'nobody', '@x.org', 'a@']) assert.equal(maskEmail(bad), '');
});

test('myRank finds the player in the top 50 or below it', () => {
  const top = leaderboardModel([{ rank: 1, display_name: 'A', best_score: 1500, nights_played: 1, is_me: false }, { rank: 2, display_name: 'Me', best_score: 1400, nights_played: 2, is_me: true }]);
  assert.equal(myRank(top), 2);
  assert.equal(myRank({ top: [], me: { rank: 77 } }), 77);
  assert.equal(myRank({ top: [], me: null }), null);
  assert.equal(myRank({ error: true }), null);
  assert.equal(myRank(null), null);
});

// ---- leaderboard ----

test('the leaderboard shows each player\'s avatar before the name, 👤 when none or unknown', () => {
  const model = leaderboardModel([
    { rank: 1, display_name: 'Drac', avatar: 'vampire', best_score: 1500, nights_played: 3, is_me: false },
    { rank: 2, display_name: 'Old', best_score: 1400, nights_played: 3, is_me: false },
    { rank: 3, display_name: 'Hack', avatar: '<img src=x>', best_score: 1300, nights_played: 3, is_me: true },
  ]);
  assert.deepEqual(model.top.map((r) => r.avatar), ['vampire', null, null]);
  for (const lang of LANGS) {
    const out = leaderboardHtml(trFor(lang), model, { signedIn: true });
    assert.match(out, /<th scope="row"><span class="board-avatar" aria-hidden="true">🧛<\/span> Drac/);
    assert.match(out, /<span class="board-avatar" aria-hidden="true">👤<\/span> Old/);
    assert.doesNotMatch(out, /<img/);
  }
});

// ---- profile panel ----

const signedInModel = {
  signedIn: true, name: 'Night <b>Nurse', avatar: 'ghost', avatarSupported: true, provider: 'google', email: 'lqingsheng@gmail.com',
  memberSince: '2026-11-27T12:00:00Z', stats: { nights: 12, best: 1450, average: 1013, underRate: 0.07, recent: [] }, rank: 4, soundOn: true, soundAvailable: true,
};

test('the signed-in profile renders every section in both languages, with the email masked', () => {
  for (const lang of LANGS) {
    const tr = trFor(lang);
    const out = profileHtml(tr, { ...signedInModel, lang });
    assert.deepEqual(rawKeys(out), [], `${lang}: untranslated key`);
    assert.match(out, /<h2 id="profileTitle" tabindex="-1">/);
    assert.ok(out.includes('l***g@gmail.com'));
    assert.doesNotMatch(out, /lqingsheng/, 'the full email is never rendered');
    assert.ok(out.includes(t('profile.provider.google', lang)));
    assert.match(out, /2026/, 'member since');
    assert.ok(out.includes('Night &lt;b&gt;Nurse'));
    assert.doesNotMatch(out, /<b>/);
    assert.equal((out.match(/type="radio" name="avatar"/g) ?? []).length, 25, '24 avatars and "none"');
    assert.match(out, /value="ghost" checked/);
    assert.match(out, /data-profile="avatar"/);
    assert.match(out, /data-account="rename"/);
    assert.match(out, />#4</);
    assert.match(out, />1450</);
    assert.match(out, /data-profile-lang="en"[^>]*aria-pressed="(true|false)"/);
    assert.match(out, new RegExp(`data-profile-lang="${lang}" lang="${lang}" aria-pressed="true"`));
    assert.match(out, /data-profile="sound" aria-pressed="true"/);
    assert.match(out, /data-account="sign-out"/);
    assert.match(out, /data-account="delete"/);
    assert.doesNotMatch(out, /delete-confirm/);
    assert.doesNotMatch(out, /animation|transition|<script|https?:/);
    for (const [tag] of out.matchAll(/<button\b[^>]*>/g)) assert.match(tag, /type="(button|submit)"/, tag);
    for (const a of AVATARS) assert.ok(out.includes(t(`avatar.${a.id}`, lang)), `${lang}: name for ${a.id}`);
  }
  const confirm = profileHtml(trFor('en'), { ...signedInModel, confirmDelete: true });
  assert.match(confirm, /data-account="delete-confirm"[\s\S]*data-account="delete-cancel"/);
});

test('profile edge cases: unranked, unknown provider, no email, loading stats, avatars not switched on', () => {
  const tr = trFor('en');
  const out = profileHtml(tr, { ...signedInModel, rank: null, provider: null, email: null, memberSince: null, avatar: null });
  assert.ok(out.includes(t('profile.unranked', 'en')));
  assert.ok(out.includes(t('profile.providerUnknown', 'en')));
  assert.doesNotMatch(out, /@/);
  assert.match(out, /value="" checked/);
  assert.match(profileHtml(tr, { ...signedInModel, stats: null }), /role="status"/);
  const off = profileHtml(tr, { ...signedInModel, avatarSupported: false });
  assert.ok(off.includes(t('profile.avatarUnavailable', 'en')));
  assert.match(off, /<fieldset class="avatar-picker" disabled>/);
  assert.doesNotMatch(profileHtml(tr, { ...signedInModel, soundAvailable: false }), /data-profile="sound"/);
  assert.match(profileHtml(tr, { ...signedInModel, note: 'x', noteKind: 'error' }), /role="alert"/);
});

test('guests see a friendly sign-in prompt, their device stats and the preferences', () => {
  for (const lang of LANGS) {
    const out = profileHtml(trFor(lang), { signedIn: false, stats: { nights: 2, best: 1500, average: 1100 }, lang, soundAvailable: true });
    assert.deepEqual(rawKeys(out), []);
    assert.match(out, /data-profile="sign-in"/);
    assert.ok(out.includes(t('profile.guestWhy', lang)));
    assert.ok(out.includes(t('progress.deviceNote', lang)));
    assert.match(out, />1500</);
    assert.doesNotMatch(out, /data-profile="avatar"|data-account="rename"|data-account="delete"|data-account="sign-out"/);
    assert.match(out, /data-profile-lang/);
  }
});

test('avatar picker and header button', () => {
  const tr = trFor('zh-CN');
  assert.match(avatarPickerHtml(tr, { avatar: 'bat' }), /value="bat" checked/);
  assert.match(avatarPickerHtml(tr), /<legend>选择你的怪物头像<\/legend>/);
  assert.match(accountButtonHtml(tr, { session: true, name: 'A', avatar: 'witch' }), /<span aria-hidden="true">🧙<\/span> A/);
  assert.match(accountButtonHtml(tr, { session: true, name: 'A' }), /<span aria-hidden="true">👤<\/span> A/);
  assert.match(accountButtonHtml(tr, { session: true, name: 'A' }), /aria-controls="profile"/);
  assert.equal(memberSinceText('not a date'), '');
  assert.match(memberSinceText('2026-11-27T12:00:00Z', 'zh-CN'), /2026/);
});

// ---- the account service ----

test('the profile loads the avatar and created_at; avatars save only allowed ids', async () => {
  const sb = fakeSupabase();
  const storage = memoryStorage({ [SESSION_KEY]: storedSession() });
  const service = createAccountService({ config: CONFIG, fetch: sb.fetch, storage, now: () => NOW });
  await service.init('https://a.app/');
  assert.deepEqual(service.state.profile, { displayName: 'Night Nurse 4821', avatar: 'ghost', createdAt: '2026-11-27T12:00:00Z' });
  assert.equal(service.state.avatarSupported, true);
  sb.calls.length = 0;
  assert.deepEqual(await service.setAvatar('dragon'), { ok: false, error: 'invalid' });
  assert.deepEqual(sb.calls, [], 'an invalid avatar is never sent');
  assert.deepEqual(await service.setAvatar('wolf'), { ok: true });
  assert.deepEqual(sb.calls.map((c) => [c.method, c.body]), [['PATCH', { avatar: 'wolf' }]]);
  assert.equal(service.state.profile.avatar, 'wolf');
  assert.deepEqual(await service.setAvatar(''), { ok: true });
  assert.equal(service.state.profile.avatar, null);
  assert.equal(JSON.parse(storage.getItem(PROFILE_KEY)).avatar, null);
});

test('without the 0002 migration: the profile still loads, avatar save is a gentle error', async () => {
  const sb = fakeSupabase({ avatarColumn: false });
  const service = createAccountService({ config: CONFIG, fetch: sb.fetch, storage: memoryStorage({ [SESSION_KEY]: storedSession() }), now: () => NOW });
  const res = await service.init('https://a.app/');
  assert.equal(res.signedIn, true);
  assert.equal(service.state.profile.displayName, 'Night Nurse 4821');
  assert.equal(service.state.profile.avatar, null);
  assert.equal(service.state.avatarSupported, false);
  assert.deepEqual(await service.setAvatar('ghost'), { ok: false, error: 'unsupported' });
  // Even when the read worked but the write is refused (column missing from the schema cache).
  const sb2 = fakeSupabase({ avatarColumn: false });
  const s2 = createAccountService({ config: CONFIG, fetch: sb2.fetch, storage: memoryStorage({ [SESSION_KEY]: storedSession() }), now: () => NOW });
  await s2.init('https://a.app/');
  s2.state.avatarSupported = true;
  assert.deepEqual(await s2.setAvatar('ghost'), { ok: false, error: 'unsupported' });
  // Old leaderboard rows without an avatar field still render.
  const board = leaderboardModel([{ rank: 1, display_name: 'A', best_score: 100, nights_played: 1, is_me: false }]);
  assert.equal(board.top[0].avatar, null);
});

test('accountInfo reads the email and provider from Supabase Auth and never stores the email', async () => {
  const sb = fakeSupabase({ metadata: { grimm_lang: 'zh-CN', grimm_sound: true } });
  const storage = memoryStorage({ [SESSION_KEY]: storedSession('email') });
  const service = createAccountService({ config: CONFIG, fetch: sb.fetch, storage, now: () => NOW });
  await service.init('https://a.app/');
  const info = await service.accountInfo();
  assert.deepEqual(info, { provider: 'email', email: 'lqingsheng@gmail.com', prefs: { lang: 'zh-CN', sound: true } });
  for (const v of storage.map.values()) assert.doesNotMatch(v, /lqingsheng/, 'email never in localStorage');
  sb.calls.length = 0;
  assert.equal(await service.savePrefs({ lang: 'en', sound: false }), true);
  assert.deepEqual(sb.calls.map((c) => [c.method, new URL(c.url).pathname, c.body]), [['PUT', '/auth/v1/user', { data: { grimm_lang: 'en', grimm_sound: false } }]]);
  assert.equal(await service.savePrefs({}), false);
});

test('the disabled service has the new methods as no-ops', async () => {
  const service = createAccountService({ config: { enabled: false } });
  for (const m of ['setAvatar', 'accountInfo', 'savePrefs']) assert.equal(await service[m](), null);
});

// ---- wiring ----

test('index.html has a hidden Profile tab and panel; app.js opens it from the header name', () => {
  assert.match(html, /<button type="button" data-mode="profile"[^>]*data-i18n="nav.profile" data-account-feature hidden>/);
  assert.match(html, /<section id="profile" class="panel account-panel"[^>]*data-i18n-aria="section.profile" hidden><\/section>/);
  assert.match(app, /const MODES = \['game', 'calc', 'progress', 'board', 'profile'\];/);
  assert.match(app, /async function loadProfilePanel\(\) \{\n  if \(!accounts\.enabled\) return;/);
  assert.match(app, /if \(!accounts\.session\) \{ openDialog\(\{ view: 'sign-in' \}\); return; \}\n  showProfile\(\);/);
  assert.doesNotMatch(app, /accountDialogHtml|view: 'account'/);
  assert.doesNotMatch(app, /localStorage\.setItem\([^)]*email/i);
});

// ---- the migration (static checks; it is run by hand in the Supabase SQL editor) ----

test('0002 adds a nullable avatar column checked against the same ids as the game', () => {
  assert.match(sql, /^begin;$/m);
  assert.match(sql, /^commit;$/m);
  assert.match(sql, /alter table public\.profiles add column if not exists avatar text;/);
  assert.match(sql, /drop constraint if exists profiles_avatar_valid;/);
  const list = sql.match(/avatar is null or avatar in \(([^)]*)\)/)[1];
  assert.deepEqual([...list.matchAll(/'(\w+)'/g)].map((m) => m[1]), CLASSIC_AVATAR_IDS, '0002 allowed the classic 12; 0004 widens it');
});

test('0002 keeps row level security and only lets players update their own name and avatar', () => {
  assert.match(sql, /alter table public\.profiles enable row level security;/);
  assert.match(sql, /drop policy if exists "profiles: rename own" on public\.profiles;\ncreate policy "profiles: rename own" on public\.profiles\n  for update to authenticated using \(\(select auth\.uid\(\)\) = id\) with check \(\(select auth\.uid\(\)\) = id\);/);
  assert.match(sql, /grant update \(display_name, avatar\) on table public\.profiles to authenticated;/);
  assert.doesNotMatch(sql, /grant [^;]* on table [^;]* to [^;]*\banon\b/i);
  assert.doesNotMatch(sql, /disable row level security/i);
  assert.doesNotMatch(sql.replace(/--.*$/gm, ''), /email/i, 'no email column or copy');
});

test('0002 recreates leaderboard() with the avatar column and the same privileges', () => {
  assert.match(sql, /drop function if exists public\.leaderboard\(\);/);
  const board = sql.match(/create function public\.leaderboard\(\)\s*returns table \(([\s\S]*?)\)\s*language/)[1];
  assert.deepEqual(board.split(',').map((c) => c.trim().split(/\s+/)[0]), ['rank', 'display_name', 'avatar', 'best_score', 'nights_played', 'is_me']);
  const body = sql.match(/create function public\.leaderboard\(\)[\s\S]*?\n\$\$;/)[0];
  assert.match(body, /security definer\nset search_path = ''/);
  assert.match(body, /where k\.pos <= 50 or k\.is_me/);
  assert.match(sql, /revoke all on function public\.leaderboard\(\) from public, anon, authenticated;\ngrant execute on function public\.leaderboard\(\) to anon, authenticated;/);
});
