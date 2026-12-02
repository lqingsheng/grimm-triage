// All-time total leaderboard: leaderboardTotalModel() and leaderboardTotal() in src/accounts.js, the
// Best night / All-time total switch in src/accountview.js, the wiring in src/app.js and the static
// checks on supabase/migrations/0003_total_leaderboard.sql. Every network call goes to a mocked fetch.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { leaderboardModel, leaderboardTotalModel, createAccountService, LEADERBOARD_SIZE } from '../src/accounts.js';
import { leaderboardHtml, boardToggleHtml, BOARD_VIEWS } from '../src/accountview.js';
import { t, LANGS, STRINGS } from '../src/i18n.js';

const root = new URL('../', import.meta.url);
const read = (path) => readFileSync(new URL(path, root), 'utf8');
const sql = read('supabase/migrations/0003_total_leaderboard.sql');
const sql2 = read('supabase/migrations/0002_profile_avatar.sql');
const app = read('src/app.js');

const CONFIG = { enabled: true, url: 'https://example-project.supabase.co', key: 'sb_publishable_test_key' };
const NOW = Date.UTC(2026, 11, 2, 12, 0, 0);
const trFor = (lang) => (key, vars) => t(key, lang, vars);
const rawKeys = (s) => [...s.matchAll(/\bboard\.[a-z][\w.]*/g)].map((m) => m[0]).filter((k) => STRINGS[k]);

function memoryStorage() {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) };
}

// A fake Supabase that answers leaderboard() and, unless `total` is 'missing', leaderboard_total().
function fakeSupabase({ best = [], total = [] } = {}) {
  const calls = [];
  const fetch = async (url, init = {}) => {
    calls.push({ url, method: init.method ?? 'GET', headers: init.headers ?? {} });
    const reply = (status, body) => ({ ok: status >= 200 && status < 300, status, headers: new Map(), text: async () => (body === undefined ? '' : JSON.stringify(body)) });
    if (/\/rest\/v1\/rpc\/leaderboard$/.test(url)) return reply(200, best);
    if (/\/rest\/v1\/rpc\/leaderboard_total$/.test(url)) {
      if (total === 'missing') return reply(404, { code: 'PGRST202', message: 'Could not find the function public.leaderboard_total without parameters' });
      return reply(200, total);
    }
    throw new TypeError('offline');
  };
  return { fetch, calls };
}

const totalRow = (i, over = {}) => ({ rank: i + 1, display_name: `Ghoul ${i}`, avatar: 'ghost', total_score: 20000 - i * 100, nights_played: 20 - (i % 5), best_score: 1500 - i, is_me: false, ...over });

// ---- model ----

test('leaderboardTotalModel keeps total, nights, best and avatar, and finds the caller outside the top 50', () => {
  const rows = Array.from({ length: LEADERBOARD_SIZE }, (_, i) => totalRow(i));
  rows.push(totalRow(80, { rank: 81, display_name: '夜班护士 4821', avatar: '<img>', total_score: '3200', nights_played: '9', best_score: 600, is_me: true }));
  const model = leaderboardTotalModel(rows);
  assert.equal(model.top.length, LEADERBOARD_SIZE);
  assert.deepEqual(model.top[0], { rank: 1, name: 'Ghoul 0', avatar: 'ghost', total: 20000, nights: 20, best: 1500, isMe: false });
  assert.deepEqual(model.me, { rank: 81, name: '夜班护士 4821', avatar: null, total: 3200, nights: 9, best: 600, isMe: true }, 'bigint strings become numbers; unknown avatars are dropped');

  const inTop = leaderboardTotalModel([totalRow(0, { is_me: true })]);
  assert.equal(inTop.me, null);
  assert.deepEqual(leaderboardTotalModel(null), { top: [], me: null });
  assert.deepEqual(leaderboardTotalModel([{ rank: 'x', display_name: 'A' }, { rank: 1 }]).top, [], 'malformed rows are skipped');
});

// ---- service ----

test('leaderboardTotal() calls leaderboard_total, signed out with the publishable key', async () => {
  const sb = fakeSupabase({ total: [totalRow(0), totalRow(1)] });
  const service = createAccountService({ config: CONFIG, fetch: sb.fetch, storage: memoryStorage(), now: () => NOW });
  const model = await service.leaderboardTotal();
  assert.equal(sb.calls.length, 1);
  assert.match(sb.calls[0].url, /\/rest\/v1\/rpc\/leaderboard_total$/);
  assert.equal(sb.calls[0].method, 'POST');
  assert.equal(sb.calls[0].headers.Authorization, `Bearer ${CONFIG.key}`);
  assert.equal(model.top.length, 2);
  assert.equal(model.top[1].total, 19900);
});

test('without the 0003 migration the total board is an error, and the best-night board still loads', async () => {
  const sb = fakeSupabase({ best: [{ rank: 1, display_name: 'Drac', avatar: 'vampire', best_score: 1500, nights_played: 3, is_me: false }], total: 'missing' });
  const service = createAccountService({ config: CONFIG, fetch: sb.fetch, storage: memoryStorage(), now: () => NOW });
  assert.deepEqual(await service.leaderboardTotal(), { error: true });
  const best = await service.leaderboard();
  assert.equal(best.top.length, 1);
  for (const lang of LANGS) {
    const tr = trFor(lang);
    const totalOut = leaderboardHtml(tr, { error: true }, { view: 'total' });
    assert.match(totalOut, /role="alert"/);
    assert.ok(totalOut.includes(t('board.totalError', lang)));
    assert.match(totalOut, /data-board="retry"/);
    assert.match(totalOut, /data-board-view="best" aria-pressed="false"/, 'the switch stays usable, so the player can go back');
    const bestOut = leaderboardHtml(tr, best, { view: 'best' });
    assert.doesNotMatch(bestOut, /role="alert"/);
    assert.ok(bestOut.includes('Drac'));
  }
});

test('the disabled service has leaderboardTotal as a no-op', async () => {
  const service = createAccountService({ config: { enabled: false } });
  assert.equal(await service.leaderboardTotal(), null);
});

// ---- view ----

test('the view switch: a labelled group of two toggle buttons, Best night pressed by default', () => {
  assert.deepEqual(BOARD_VIEWS, ['best', 'total']);
  for (const lang of LANGS) {
    const tr = trFor(lang);
    const def = boardToggleHtml(tr);
    assert.match(def, new RegExp(`role="group" aria-label="${t('board.view.label', lang)}"`));
    assert.equal((def.match(/<button type="button" data-board-view=/g) ?? []).length, 2);
    assert.match(def, /data-board-view="best" aria-pressed="true">/);
    assert.match(def, /data-board-view="total" aria-pressed="false">/);
    assert.ok(def.includes(t('board.view.best', lang)));
    assert.ok(def.includes(t('board.view.total', lang)));
    assert.match(boardToggleHtml(tr, 'total'), /data-board-view="total" aria-pressed="true">/);
    assert.match(boardToggleHtml(tr, 'nonsense'), /data-board-view="best" aria-pressed="true">/);
  }
  assert.equal(t('board.view.best', 'zh-CN'), '单晚最高分');
  assert.equal(t('board.view.total', 'zh-CN'), '历史总分');
  assert.equal(t('board.view.best', 'en'), 'Best night');
  assert.equal(t('board.view.total', 'en'), 'All-time total');
});

test('the total view shows total score and nights played, the caller\'s rank line, escaped names, in both languages', () => {
  const rows = Array.from({ length: LEADERBOARD_SIZE }, (_, i) => totalRow(i, i === 2 ? { display_name: '<img src=x onerror=alert(1)>' } : {}));
  rows.push(totalRow(80, { rank: 81, display_name: 'Me', total_score: 3200, nights_played: 9, is_me: true }));
  const model = leaderboardTotalModel(rows);
  for (const lang of LANGS) {
    const tr = trFor(lang);
    const out = leaderboardHtml(tr, model, { signedIn: true, view: 'total' });
    assert.deepEqual(rawKeys(out), [], `${lang}: untranslated key`);
    assert.ok(out.includes(`<caption>${t('board.captionTotal', lang)}</caption>`));
    assert.ok(out.includes(`<th scope="col">${t('board.total', lang)}</th><th scope="col">${t('board.nights', lang)}</th>`));
    assert.equal((out.match(/<tr>/g) ?? []).length, 51, 'a header row and 50 player rows');
    assert.match(out, /Ghoul 0<\/th><td>20000<\/td><td>20<\/td>/);
    assert.ok(out.includes(t('board.yourRankLineTotal', lang, { rank: 81, total: 3200, nights: 9 })));
    assert.doesNotMatch(out, /<img/);
    assert.match(out, /data-board-view="total" aria-pressed="true"/);
    assert.match(out, /<h2 id="boardTitle" tabindex="-1">/);
  }
  assert.match(leaderboardHtml(trFor('en'), leaderboardTotalModel([totalRow(0, { is_me: true })]), { view: 'total' }), /class="me"/);
  assert.match(leaderboardHtml(trFor('zh-CN'), { top: [], me: null }, { view: 'total' }), /还没有成绩/);
  assert.ok(leaderboardHtml(trFor('en'), model, { view: 'total' }).includes(t('board.signInHintTotal', 'en')), 'guests get the total hint');
  assert.match(leaderboardHtml(trFor('en'), null, { view: 'total' }), /role="status"[\s\S]*/);
});

test('the best-night view is unchanged apart from the switch', () => {
  const model = leaderboardModel([{ rank: 1, display_name: 'Drac', avatar: 'vampire', best_score: 1500, nights_played: 3, is_me: false }]);
  for (const lang of LANGS) {
    const tr = trFor(lang);
    const out = leaderboardHtml(tr, model, { signedIn: true });
    assert.ok(out.includes(`<caption>${t('board.caption', lang)}</caption>`));
    assert.match(out, /Drac<\/th><td>1500<\/td><td>3<\/td>/);
    assert.match(out, /data-board-view="best" aria-pressed="true"/);
    assert.ok(!out.includes(t('board.captionTotal', lang)));
  }
});

test('every new string has English and Chinese with the same placeholders', () => {
  for (const key of ['board.view.label', 'board.view.best', 'board.view.total', 'board.captionTotal', 'board.total', 'board.yourRankLineTotal', 'board.totalError', 'board.signInHintTotal']) {
    assert.ok(STRINGS[key]?.en && STRINGS[key]?.['zh-CN'], key);
    const ph = (s) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
    assert.deepEqual(ph(STRINGS[key]['zh-CN']), ph(STRINGS[key].en), key);
  }
});

// ---- app wiring ----

test('app.js switches views, remembers the choice for the session only, and loads each board separately', () => {
  assert.match(app, /sessionStorage\.getItem\(BOARD_VIEW_KEY\)/);
  assert.match(app, /sessionStorage\.setItem\(BOARD_VIEW_KEY, boardView\)/);
  assert.doesNotMatch(app, /localStorage\.setItem\(BOARD_VIEW_KEY/);
  assert.match(app, /accounts\.leaderboardTotal\(\)/);
  assert.match(app, /leaderboardHtml\(tr, data, \{ signedIn: accounts\.signedIn, view: boardView \}\)/);
  assert.match(app, /closest\('\[data-board-view\]'\)/);
  assert.match(app, /: 'best'/, 'Best night is the default');
});

// ---- the migration (static checks; it is run by hand in the Supabase SQL editor) ----

test('0003 adds leaderboard_total() as a security definer with a fixed search_path, in one transaction', () => {
  assert.match(sql, /^begin;$/m);
  assert.match(sql, /^commit;$/m);
  assert.ok(sql.indexOf('begin;') < sql.indexOf('create function') && sql.lastIndexOf('commit;') > sql.indexOf('do $$'));
  assert.match(sql, /drop function if exists public\.leaderboard_total\(\);\s*create function public\.leaderboard_total\(\)/, 'safe to run again');
  const body = sql.slice(sql.indexOf('create function public.leaderboard_total()'));
  assert.match(body, /security definer\s*set search_path = ''/);
  assert.match(sql, /assert /, 'has a self-test');
});

test('0003 returns only public fields, ranks by total then best then sign-up, top 50 plus the caller', () => {
  const cols = sql.match(/create function public\.leaderboard_total\(\)\s*returns table \(([\s\S]*?)\)\s*language/)[1];
  assert.deepEqual(cols.split(',').map((c) => c.trim().split(/\s+/)[0]), ['rank', 'display_name', 'avatar', 'total_score', 'nights_played', 'best_score', 'is_me']);
  assert.match(cols, /total_score bigint/);
  assert.match(sql, /sum\(r\.score\)::bigint as total_score/);
  assert.match(sql, /row_number\(\) over \(order by s\.total_score desc, s\.best_score desc, p\.created_at, p\.id\)/);
  assert.match(sql, /where k\.pos <= 50 or k\.is_me/);
  const select = sql.match(/select k\.rank[^\n]*/)[0];
  assert.doesNotMatch(select, /user_id|email|provider|k\.id/);
  assert.match(sql, /revoke all on function public\.leaderboard_total\(\) from public, anon, authenticated;/);
  assert.match(sql, /grant execute on function public\.leaderboard_total\(\) to anon, authenticated;/);
});

test('0003 leaves leaderboard() alone', () => {
  const code = sql.split('\n').filter((l) => !l.trim().startsWith('--')).join('\n');
  assert.doesNotMatch(code, /function public\.leaderboard\(\)/);
  assert.match(sql2, /create function public\.leaderboard\(\)/, '0002 still defines it');
});
