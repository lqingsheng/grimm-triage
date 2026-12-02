// Chinese-monster avatars: the art (src/cnavatars.js), how they join the avatar list and render in
// the picker, Profile card, header button and leaderboard (src/accounts.js, src/accountview.js),
// the "0004 not run yet" path, and static checks on supabase/migrations/0004_cn_avatars.sql.
// Every network call goes to a mocked fetch.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CN_AVATARS, avatarArtSvg } from '../src/cnavatars.js';
import {
  AVATARS, AVATAR_IDS, CLASSIC_AVATAR_IDS, CN_AVATAR_IDS, DEFAULT_AVATAR, validateAvatar, avatarEmoji, avatarHtml,
  leaderboardModel, leaderboardTotalModel, createAccountService,
} from '../src/accounts.js';
import { profileHtml, avatarPickerHtml, accountButtonHtml, leaderboardHtml } from '../src/accountview.js';
import { SESSION_KEY } from '../src/supabase.js';
import { t, LANGS, STRINGS } from '../src/i18n.js';

const root = new URL('../', import.meta.url);
const read = (path) => readFileSync(new URL(path, root), 'utf8');
const sql = read('supabase/migrations/0004_cn_avatars.sql');
const sw = read('sw.js');
const css = read('styles.css');

const CN_IDS = ['baigujing', 'niumowang', 'tieshan', 'honghaier', 'zhizhujing', 'jinjiao', 'niexiaoqian', 'huapi', 'huxian', 'shuyao', 'yingning', 'xiaoxie'];
const NAMES = {
  baigujing: ['白骨精', 'White Bone Demon'], niumowang: ['牛魔王', 'Bull Demon King'], tieshan: ['铁扇公主', 'Princess Iron Fan'],
  honghaier: ['红孩儿', 'Red Boy'], zhizhujing: ['蜘蛛精', 'Spider Spirits'], jinjiao: ['金角大王', 'Golden Horn King'],
  niexiaoqian: ['聂小倩', 'Nie Xiaoqian'], huapi: ['画皮', 'Painted Skin'], huxian: ['狐仙', 'Fox Spirit'],
  shuyao: ['树妖姥姥', 'Tree Demon Grandma'], yingning: ['婴宁', 'Yingning'], xiaoxie: ['小谢', 'Xiaoxie'],
};
const trFor = (lang) => (key, vars) => t(key, lang, vars);
const CONFIG = { enabled: true, url: 'https://example-project.supabase.co', key: 'sb_publishable_test_key' };
const USER = '6f1d2c3b-4a5e-4f60-8a71-92b3c4d5e6f7';
const NOW = Date.UTC(2026, 11, 2, 12, 0, 0);

// ---- the art ----

test('12 Chinese monsters: six from 西游记, six from 聊斋志异, in order', () => {
  assert.deepEqual(CN_AVATARS.map((a) => a.id), CN_IDS);
  assert.deepEqual(CN_AVATAR_IDS, CN_IDS);
  assert.deepEqual(CN_AVATARS.map((a) => a.book), [...Array(6).fill('xiyouji'), ...Array(6).fill('liaozhai')]);
  for (const a of CN_AVATARS) {
    assert.match(a.id, /^[a-z]{2,12}$/, 'fits the short-id pattern of the classic avatars');
    assert.ok(a.emoji && a.emoji !== DEFAULT_AVATAR, `${a.id}: plain-text stand-in`);
  }
});

test('each avatar is a self-contained, decorative, offline inline SVG', () => {
  const seen = new Set();
  for (const a of CN_AVATARS) {
    const svg = avatarArtSvg(a.id);
    assert.match(svg, /^<svg class="avatar-art" viewBox="0 0 64 64" width="1em" height="1em" focusable="false" aria-hidden="true">/);
    assert.ok(svg.endsWith('</svg>'));
    assert.doesNotMatch(svg, /https?:|xlink|href|<image|<script|<foreignObject|url\(|@import|\bon\w+=|<text|animation|<animate/i, a.id);
    assert.doesNotMatch(svg, /\$\{/, `${a.id}: no unfilled template`);
    assert.ok(svg.length < 4000, `${a.id}: small`);
    // Balanced <g> and only simple shape elements.
    assert.equal((svg.match(/<g[\s>]/g) ?? []).length, (svg.match(/<\/g>/g) ?? []).length, `${a.id}: <g> balanced`);
    for (const [, tag] of svg.matchAll(/<([a-zA-Z]+)/g)) assert.ok(['svg', 'g', 'path', 'circle', 'ellipse', 'rect'].includes(tag), `${a.id}: <${tag}>`);
    seen.add(a.art);
  }
  assert.equal(seen.size, 12, 'every drawing is different');
  assert.equal(avatarArtSvg('vampire'), '');
  assert.equal(avatarArtSvg('<img>'), '');
});

// ---- joining the avatar list ----

test('the Chinese monsters follow the 12 classic ones and validate like them', () => {
  assert.deepEqual(AVATAR_IDS, [...CLASSIC_AVATAR_IDS, ...CN_IDS]);
  assert.equal(CLASSIC_AVATAR_IDS.length, 12);
  assert.deepEqual(AVATARS.map((a) => a.group), [...Array(12).fill('classic'), ...Array(12).fill('cn')]);
  for (const id of CN_IDS) assert.deepEqual(validateAvatar(id), { ok: true, value: id });
  for (const bad of ['Baigujing', 'baigujing ', '白骨精', 'sunwukong']) assert.deepEqual(validateAvatar(bad), { ok: false, error: 'invalid' });
});

test('avatarHtml: emoji for classic, inline SVG for Chinese, 👤 for none or unknown', () => {
  assert.equal(avatarHtml('vampire'), '🧛');
  assert.equal(avatarHtml('robot'), '🤖');
  for (const id of CN_IDS) {
    assert.equal(avatarHtml(id), avatarArtSvg(id));
    assert.equal(avatarEmoji(id), CN_AVATARS.find((a) => a.id === id).emoji);
  }
  for (const x of [null, undefined, '', 'dragon', '<img>']) assert.equal(avatarHtml(x), DEFAULT_AVATAR);
});

test('every Chinese monster has a bilingual name, and the group and book titles exist', () => {
  for (const id of CN_IDS) {
    assert.deepEqual([STRINGS[`avatar.${id}`]['zh-CN'], STRINGS[`avatar.${id}`].en], NAMES[id], id);
  }
  assert.equal(t('avatar.group.cn', 'zh-CN'), '中国妖怪');
  assert.equal(t('avatar.group.cn', 'en'), 'Chinese monsters');
  assert.equal(t('avatar.book.xiyouji', 'zh-CN'), '西游记');
  assert.equal(t('avatar.book.liaozhai', 'zh-CN'), '聊斋志异');
  for (const k of ['avatar.group.classic', 'avatar.book.xiyouji', 'avatar.book.liaozhai']) assert.ok(t(k, 'en') !== k);
});

// ---- rendering ----

test('the picker shows the classic group (with "no avatar") then 中国妖怪, split by book, all one radio group', () => {
  for (const lang of LANGS) {
    const tr = trFor(lang);
    const out = avatarPickerHtml(tr, { avatar: 'huxian' });
    assert.equal((out.match(/type="radio" name="avatar"/g) ?? []).length, 25);
    assert.match(out, /value="huxian" checked/);
    assert.equal((out.match(/ checked/g) ?? []).length, 1);
    const classicAt = out.indexOf('id="avatarGroupClassic"');
    const cnAt = out.indexOf('id="avatarGroupCn"');
    const xyjAt = out.indexOf('id="avatarGroupXiyouji"');
    const lzAt = out.indexOf('id="avatarGroupLiaozhai"');
    assert.ok(classicAt > 0 && classicAt < out.indexOf('value=""') && out.indexOf('value=""') < out.indexOf('value="vampire"'));
    assert.ok(out.indexOf('value="robot"') < cnAt && cnAt < xyjAt && xyjAt < out.indexOf('value="baigujing"'));
    assert.ok(out.indexOf('value="jinjiao"') < lzAt && lzAt < out.indexOf('value="niexiaoqian"'));
    assert.ok(out.includes(`>${t('avatar.group.cn', lang)}</p>`));
    for (const id of ['avatarGroupClassic', 'avatarGroupCn', 'avatarGroupXiyouji', 'avatarGroupLiaozhai']) assert.match(out, new RegExp(`role="group" aria-labelledby="${id}"`));
    // Each Chinese option: decorative art plus its name for screen readers.
    for (const id of CN_IDS) {
      const re = new RegExp(`value="${id}"[^>]*>\\s*<span class="avatar-face" aria-hidden="true"><svg class="avatar-art"[\\s\\S]*?</svg></span><span class="sr-only">${t(`avatar.${id}`, lang)}</span>`);
      assert.match(out, re, `${lang}: ${id}`);
    }
    assert.doesNotMatch(out, /https?:/);
  }
  assert.match(avatarPickerHtml(trFor('en'), { disabled: true }), /<fieldset class="avatar-picker" disabled>/);
});

test('the Profile card, header button and both leaderboards draw a Chinese avatar', () => {
  const tr = trFor('zh-CN');
  const profile = profileHtml(tr, { signedIn: true, name: 'Nurse', avatar: 'baigujing', avatarSupported: true, provider: 'email', email: 'a@b.cn', stats: { nights: 1, best: 10, average: 10, recent: [] }, rank: 1, lang: 'zh-CN' });
  assert.match(profile, /<span class="profile-avatar" aria-hidden="true"><svg class="avatar-art"/);
  assert.match(profile, /value="baigujing" checked/);
  assert.match(accountButtonHtml(tr, { session: true, name: 'A', avatar: 'niumowang' }), /<span aria-hidden="true"><svg class="avatar-art"[\s\S]*<\/svg><\/span> A/);
  const rows = [
    { rank: 1, display_name: 'Fox', avatar: 'huxian', best_score: 1500, total_score: 9000, nights_played: 6, is_me: false },
    { rank: 2, display_name: 'Drac', avatar: 'vampire', best_score: 1400, total_score: 8000, nights_played: 6, is_me: true },
  ];
  const best = leaderboardModel(rows);
  assert.deepEqual(best.top.map((r) => r.avatar), ['huxian', 'vampire']);
  for (const lang of LANGS) {
    const out = leaderboardHtml(trFor(lang), best, { signedIn: true });
    assert.match(out, /<th scope="row"><span class="board-avatar" aria-hidden="true"><svg class="avatar-art"[\s\S]*?<\/svg><\/span> Fox/);
    assert.match(out, /<span class="board-avatar" aria-hidden="true">🧛<\/span> Drac/);
  }
  if (typeof leaderboardTotalModel === 'function') {
    const total = leaderboardTotalModel(rows);
    assert.match(leaderboardHtml(tr, total, { signedIn: true, view: 'total' }), /<span class="board-avatar" aria-hidden="true"><svg class="avatar-art"[\s\S]*?<\/svg><\/span> Fox/);
  }
});

test('styles size the SVG avatars like emoji', () => {
  assert.match(css, /\.avatar-art \{[^}]*width: 1\.15em; height: 1\.15em;/);
  assert.match(css, /\.avatar-section \{/);
});

// ---- saving, with and without 0004 run ----

function memoryStorage(initial = {}) {
  const m = new Map(Object.entries(initial));
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), map: m };
}
const storedSession = () => JSON.stringify({ access_token: 'access-1', refresh_token: 'refresh-1', expires_at: Math.floor(NOW / 1000) + 3600, user_id: USER, provider: 'email' });

// A fake Supabase whose check constraint allows `allowed` (the classic 12 = before 0004).
function fakeSupabase(allowed) {
  const calls = [];
  const fetch = async (url, init = {}) => {
    const call = { url, method: init.method ?? 'GET', body: init.body ? JSON.parse(init.body) : undefined };
    calls.push(call);
    const reply = (status, body) => ({ ok: status >= 200 && status < 300, status, text: async () => (body === undefined ? '' : JSON.stringify(body)) });
    if (call.method === 'GET' && /\/rest\/v1\/profiles\?select=/.test(url)) return reply(200, [{ display_name: 'Night Nurse 4821', avatar: 'ghost', created_at: null }]);
    if (call.method === 'PATCH' && /\/rest\/v1\/profiles\?id=eq\./.test(url)) {
      if (call.body.avatar !== null && !allowed.includes(call.body.avatar)) {
        return reply(400, { code: '23514', message: 'new row for relation "profiles" violates check constraint "profiles_avatar_valid"' });
      }
      return reply(204);
    }
    throw new TypeError('offline');
  };
  return { fetch, calls };
}

test('before 0004 is run: a Chinese avatar gets the gentle "not switched on yet" note, nothing else breaks', async () => {
  const sb = fakeSupabase(CLASSIC_AVATAR_IDS);
  const service = createAccountService({ config: CONFIG, fetch: sb.fetch, storage: memoryStorage({ [SESSION_KEY]: storedSession() }), now: () => NOW });
  await service.init('https://a.app/');
  assert.deepEqual(await service.setAvatar('baigujing'), { ok: false, error: 'unsupported' });
  assert.equal(service.state.profile.avatar, 'ghost', 'the saved avatar is unchanged');
  assert.equal(service.state.avatarSupported, true, 'the picker stays switched on for the classic avatars');
  assert.deepEqual(await service.setAvatar('wolf'), { ok: true });
  assert.equal(service.state.profile.avatar, 'wolf');
  assert.deepEqual(await service.setAvatar(''), { ok: true });
  assert.ok(t('profile.avatarError.unsupported', 'zh-CN').length > 0);
});

test('after 0004 is run: Chinese avatars save and load', async () => {
  const sb = fakeSupabase(AVATAR_IDS);
  const storage = memoryStorage({ [SESSION_KEY]: storedSession() });
  const service = createAccountService({ config: CONFIG, fetch: sb.fetch, storage, now: () => NOW });
  await service.init('https://a.app/');
  sb.calls.length = 0;
  for (const id of CN_IDS) assert.deepEqual(await service.setAvatar(id), { ok: true }, id);
  assert.equal(sb.calls.length, 12);
  assert.equal(service.state.profile.avatar, 'xiaoxie');
});

// ---- the migration (static checks; it is run by hand in the Supabase SQL editor) ----

test('0004 only re-creates profiles_avatar_valid, in one re-runnable transaction', () => {
  const code = sql.replace(/--.*$/gm, '');
  assert.match(code, /^begin;$/m);
  assert.match(code, /^commit;$/m);
  assert.ok(code.indexOf('begin;') < code.indexOf('drop constraint') && code.lastIndexOf('commit;') > code.indexOf('do $$'));
  assert.match(code, /alter table public\.profiles drop constraint if exists profiles_avatar_valid;\nalter table public\.profiles add constraint profiles_avatar_valid check \(/);
  const statements = code.split(/;\s*\n/).map((s) => s.trim()).filter(Boolean);
  const ddl = statements.filter((s) => /^(alter|create|drop|grant|revoke|insert|update|delete|truncate|comment)\b/i.test(s));
  assert.equal(ddl.length, 2, 'exactly the drop and the add');
  assert.doesNotMatch(code, /create (or replace )?function|drop function|policy|grant |revoke |add column|drop column|row level security|insert into|update public|delete from/i);
});

test('0004 allows exactly the game\'s 24 ids or null, and asserts it', () => {
  const list = sql.match(/avatar is null or avatar in \(([^)]*)\)/)[1];
  assert.deepEqual([...list.matchAll(/'(\w+)'/g)].map((m) => m[1]), AVATAR_IDS);
  const selfTest = sql.match(/do \$\$[\s\S]*?\$\$;/)[0];
  assert.match(selfTest, /assert /);
  assert.match(selfTest, /pg_get_constraintdef/);
  const checked = selfTest.match(/foreach id in array array\[([^\]]*)\]/)[1];
  assert.deepEqual([...checked.matchAll(/'(\w+)'/g)].map((m) => m[1]), AVATAR_IDS);
});

test('the service worker precaches the art and is on cache v14', () => {
  assert.match(sw, /const CACHE_VERSION = 'v14';/);
  assert.match(sw, /'src\/cnavatars\.js',/);
});
