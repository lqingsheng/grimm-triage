// Optional accounts (task 22): display names, saved results, the offline retry queue, progress and
// the leaderboard. No DOM. The account service at the bottom talks to Supabase through
// src/supabase.js; everything above it is pure.
//
// Rules:
// - Accounts are optional. With an empty src/config.js the service is disabled: every method is a
//   no-op and nothing is ever sent.
// - A saved result is one row: score, correct, under-triaged, over-triaged, whether a storyline
//   appeared, and when the night ended. Never a case, a vital sign or free text. Seeded nights
//   (?seed=, demo recordings) are never saved.
// - A result that cannot be saved stays in localStorage and is retried on the next load. It is
//   dropped only when the database rejects it for good, and the player is told.

import { NIGHT_SIZE } from './night.js';
import { MAX_POINTS } from './shift.js';
import { createClient, safeStorage, SESSION_PROVIDERS } from './supabase.js';
import { CN_AVATARS, avatarArtSvg } from './cnavatars.js';

// The best possible night: every patient exact. The database check uses the same number (1500).
export const NIGHT_MAX_SCORE = NIGHT_SIZE * MAX_POINTS;
export const RESULTS_PER_DAY = 30;
export const LEADERBOARD_SIZE = 50;
export const RECENT_SCORES = 10;

export const QUEUE_KEY = 'grimm-triage-pending-results';
export const HISTORY_KEY = 'grimm-triage-history';
export const QUEUE_MAX = 50;
export const HISTORY_MAX = 500;

// ---- display names ----
export const NAME_MIN = 2;
export const NAME_MAX = 20;
// Letters (any script, with their combining marks), digits, spaces and hyphens.
const NAME_CHARS = /^[\p{L}\p{M}\p{Nd} -]+$/u;

export const normalizeDisplayName = (name) => String(name ?? '').normalize('NFC').trim();

// { ok: true, value } or { ok: false, error: 'length' | 'chars' }. Length counts characters
// (code points), so 夜班护士 is 4. The database applies the same rule (valid_display_name).
export function validateDisplayName(name) {
  const value = normalizeDisplayName(name);
  const length = [...value].length;
  if (length < NAME_MIN || length > NAME_MAX) return { ok: false, error: 'length' };
  if (!NAME_CHARS.test(value)) return { ok: false, error: 'chars' };
  return { ok: true, value };
}

// Spooky nicknames for a new profile, e.g. "Night Nurse 4821". Every title + " " + 4 digits is a
// valid display name (checked by the tests).
export const NICKNAME_TITLES = {
  en: ['Night Nurse', 'Crypt Porter', 'Ghoul Registrar', 'Lantern Medic', 'Midnight Intern', 'Graveyard Doc', 'Fog Paramedic', 'Bat Wing Medic'],
  'zh-CN': ['夜班护士', '墓园医生', '提灯医师', '午夜实习生', '幽灵挂号员', '守夜护工', '雾中急救员', '蝙蝠医师'],
};

export function generateNickname(random = Math.random, lang = 'en') {
  const titles = NICKNAME_TITLES[lang] ?? NICKNAME_TITLES.en;
  const title = titles[Math.floor(random() * titles.length) % titles.length];
  const number = 1000 + (Math.floor(random() * 9000) % 9000);
  return `${title} ${number}`;
}

// ---- avatars (profile page) ----
// Two groups. The classic monsters are emoji. The Chinese monsters (西游记 and 聊斋志异, from
// src/cnavatars.js) have no emoji, so they are small inline SVGs; their `emoji` is only a
// plain-text stand-in. The database stores the short id (profiles.avatar, checked by the constraint
// profiles_avatar_valid: the classic ids since 0002_profile_avatar.sql, all of them since
// 0004_cn_avatars.sql); null means "no avatar" (👤).
export const CLASSIC_AVATARS = [
  { id: 'vampire', emoji: '🧛' },
  { id: 'zombie', emoji: '🧟' },
  { id: 'ghost', emoji: '👻' },
  { id: 'pumpkin', emoji: '🎃' },
  { id: 'bat', emoji: '🦇' },
  { id: 'witch', emoji: '🧙' },
  { id: 'wolf', emoji: '🐺' },
  { id: 'skull', emoji: '💀' },
  { id: 'spider', emoji: '🕷️' },
  { id: 'troll', emoji: '🧌' },
  { id: 'alien', emoji: '👽' },
  { id: 'robot', emoji: '🤖' },
].map((a) => ({ ...a, group: 'classic' }));
export const AVATARS = [
  ...CLASSIC_AVATARS,
  ...CN_AVATARS.map(({ id, emoji, book }) => ({ id, emoji, group: 'cn', book })),
];
export const AVATAR_IDS = AVATARS.map((a) => a.id);
export const CLASSIC_AVATAR_IDS = CLASSIC_AVATARS.map((a) => a.id);
export const CN_AVATAR_IDS = CN_AVATARS.map((a) => a.id);
export const DEFAULT_AVATAR = '👤';

// { ok: true, value: id | null } or { ok: false, error: 'invalid' }. Empty means "remove avatar".
export function validateAvatar(id) {
  if (id === null || id === undefined || id === '') return { ok: true, value: null };
  return typeof id === 'string' && AVATAR_IDS.includes(id) ? { ok: true, value: id } : { ok: false, error: 'invalid' };
}

// A plain-text stand-in for a stored id; anything unknown (or no avatar) is the default 👤.
export const avatarEmoji = (id) => AVATARS.find((a) => a.id === id)?.emoji ?? DEFAULT_AVATAR;

// The avatar as HTML for the picker, the Profile card, the header button and the leaderboard: the
// emoji for a classic monster, the inline SVG for a Chinese one, 👤 for none or anything unknown.
// Always decorative: callers put it inside aria-hidden and give the name in text.
export function avatarHtml(id) {
  const a = AVATARS.find((x) => x.id === id);
  if (!a) return DEFAULT_AVATAR;
  return a.group === 'cn' ? avatarArtSvg(a.id) : a.emoji;
}

// "lqingsheng@gmail.com" -> "l***g@gmail.com". Shown only to the signed-in owner, never stored.
export function maskEmail(email) {
  const s = String(email ?? '').trim();
  const at = s.lastIndexOf('@');
  if (at < 1 || at === s.length - 1) return '';
  const local = [...s.slice(0, at)];
  const shown = local.length === 1 ? `${local[0]}***` : `${local[0]}***${local[local.length - 1]}`;
  return `${shown}@${s.slice(at + 1)}`;
}

// ---- results ----
export const RESULT_FIELDS = ['score', 'correct', 'under_triage', 'over_triage', 'storyline', 'played_at'];

const count = (n) => Number.isInteger(n) && n >= 0 && n <= NIGHT_SIZE;

// The one row saved for a finished night, or null when it must not be saved (seeded night, or a
// summary that is not a full night). `summary` is summarizeShift(); nothing else is read from it.
export function resultPayload(summary, { storyline = false, playedAt = new Date(), seeded = false } = {}) {
  if (seeded || !summary) return null;
  const row = {
    score: summary.score,
    correct: summary.correct,
    under_triage: summary.underTriage,
    over_triage: summary.overTriage,
    storyline: Boolean(storyline),
    played_at: new Date(playedAt).toISOString(),
  };
  if (!Number.isInteger(row.score) || row.score < 0 || row.score > NIGHT_MAX_SCORE) return null;
  if (![row.correct, row.under_triage, row.over_triage].every(count)) return null;
  if (row.correct + row.under_triage + row.over_triage !== NIGHT_SIZE) return null;
  return row;
}

// ---- local lists (retry queue and this device's history) ----
function parseList(text) {
  try {
    const list = JSON.parse(text ?? '[]');
    return Array.isArray(list) ? list : [];
  } catch { return []; }
}

// A stored row is kept only if it is still a valid full-night result with a real time.
const validRow = (r) => Boolean(r) && typeof r === 'object' && typeof r.storyline === 'boolean'
  && typeof r.played_at === 'string' && !Number.isNaN(Date.parse(r.played_at))
  && resultPayload({ score: r.score, correct: r.correct, underTriage: r.under_triage, overTriage: r.over_triage }, { playedAt: r.played_at }) !== null;

// Only the allowed fields of a row, in a fixed order.
export const pickResult = (r) => Object.fromEntries(RESULT_FIELDS.map((k) => [k, r[k]]));

// Queue entries are { userId, row }: a result waits for the account that played it.
export function parseQueue(text) {
  return parseList(text).filter((e) => e && typeof e.userId === 'string' && validRow(e.row)).map((e) => ({ userId: e.userId, row: pickResult(e.row) }));
}

export function enqueue(queue, userId, row) {
  return [...queue, { userId, row: pickResult(row) }].slice(-QUEUE_MAX);
}

export function parseHistory(text) {
  return parseList(text).filter(validRow).map(pickResult);
}

export const addToHistory = (history, row) => [...history, pickResult(row)].slice(-HISTORY_MAX);

// What to do with a failed save: 'retry' (offline, expired session, server trouble, daily limit)
// or 'drop' (the database rejected the row itself; retrying cannot help).
export function failureAction(res) {
  if (!res || res.status === 0 || res.status === 401 || res.status === 408 || res.status === 429 || res.status >= 500) return 'retry';
  if (/daily_result_limit/.test(JSON.stringify(res.data ?? ''))) return 'retry';
  return 'drop';
}

// ---- progress ----
// Stats from rows (newest last or any order; sorted by played_at here).
// { nights, best, average, underRate (0-1), recent: [last 10 scores, oldest first] }
export function progressStats(rows) {
  const list = [...rows].sort((a, b) => Date.parse(a.played_at) - Date.parse(b.played_at));
  const nights = list.length;
  if (!nights) return { nights: 0, best: null, average: null, underRate: null, recent: [] };
  const scores = list.map((r) => r.score);
  const patients = list.reduce((n, r) => n + r.correct + r.under_triage + r.over_triage, 0);
  const under = list.reduce((n, r) => n + r.under_triage, 0);
  return {
    nights,
    best: Math.max(...scores),
    average: Math.round(scores.reduce((a, b) => a + b, 0) / nights),
    underRate: patients ? under / patients : 0,
    recent: scores.slice(-RECENT_SCORES),
  };
}

// The caller's rank from a leaderboardModel(): their row in the top 50 or the row after it.
export function myRank(board) {
  if (!board || board.error) return null;
  return board.top?.find((r) => r.isMe)?.rank ?? board.me?.rank ?? null;
}

// The my_progress() database function's row -> the same shape as progressStats().
export function progressFromServer(row) {
  const r = Array.isArray(row) ? row[0] : row;
  if (!r || !Number(r.nights_played)) return { nights: 0, best: null, average: null, underRate: null, recent: [] };
  const recent = (Array.isArray(r.recent_scores) ? r.recent_scores : []).map(Number).filter(Number.isFinite);
  return {
    nights: Number(r.nights_played),
    best: Number(r.best_score),
    average: Math.round(Number(r.average_score)),
    underRate: Number(r.under_rate),
    recent: recent.slice(-RECENT_SCORES),
  };
}

// ---- leaderboard ----
// leaderboard() rows -> { top: [...], me: row or null (only when outside the top 50) }.
export function leaderboardModel(rows) {
  const list = (Array.isArray(rows) ? rows : [])
    .filter((r) => r && Number.isInteger(Number(r.rank)) && typeof r.display_name === 'string')
    .map((r) => ({ rank: Number(r.rank), name: r.display_name, avatar: validateAvatar(r.avatar).ok ? r.avatar ?? null : null, best: Number(r.best_score), nights: Number(r.nights_played), isMe: r.is_me === true }));
  const top = list.slice(0, LEADERBOARD_SIZE);
  const me = top.some((r) => r.isMe) ? null : list.slice(LEADERBOARD_SIZE).find((r) => r.isMe) ?? null;
  return { top, me };
}

// leaderboard_total() rows -> { top: [...], me } like leaderboardModel(), each row with the all-time
// total score as well as nights played and the best single night.
export function leaderboardTotalModel(rows) {
  const list = (Array.isArray(rows) ? rows : [])
    .filter((r) => r && Number.isInteger(Number(r.rank)) && typeof r.display_name === 'string')
    .map((r) => ({
      rank: Number(r.rank), name: r.display_name, avatar: validateAvatar(r.avatar).ok ? r.avatar ?? null : null,
      total: Number(r.total_score), nights: Number(r.nights_played), best: Number(r.best_score), isMe: r.is_me === true,
    }));
  const top = list.slice(0, LEADERBOARD_SIZE);
  const me = top.some((r) => r.isMe) ? null : list.slice(LEADERBOARD_SIZE).find((r) => r.isMe) ?? null;
  return { top, me };
}

// ---- the account service ----
// createAccountService({ config, fetch, storage, random, now, crypto })
// `config` comes from supabaseConfig(). When it is disabled the service is inert: every method
// resolves to null and fetch is never called.
export const PROFILE_KEY = 'grimm-triage-profile';

export function createAccountService({ config, fetch: fetchImpl, storage = globalThis.localStorage, random = Math.random, now = Date.now, crypto: cryptoImpl } = {}) {
  const state = { profile: null, status: 'guest' };
  if (!config?.enabled) {
    const off = async () => null;
    return {
      enabled: false, state, signedIn: false, session: null, init: off, signIn: off, requestEmailCode: off, verifyEmailCode: off, signOut: off, saveNight: off,
      flushQueue: off, progress: off, leaderboard: off, leaderboardTotal: off, rename: off, setAvatar: off, accountInfo: off, savePrefs: off, deleteAccount: off, refresh: off, refreshDelay: () => null,
    };
  }

  const store = safeStorage(storage);
  const client = createClient({ config, fetch: fetchImpl, storage, crypto: cryptoImpl, now });
  const readQueue = () => parseQueue(store.get(QUEUE_KEY));
  const writeQueue = (q) => (q.length ? store.set(QUEUE_KEY, JSON.stringify(q)) : store.remove(QUEUE_KEY));
  // profile: { displayName, avatar (id or null), createdAt (ISO or null) }. state.avatarSupported
  // is false when the database has no avatar column yet (0002_profile_avatar.sql not run).
  state.avatarSupported = true;
  const setProfile = (displayName, extra = {}) => {
    const prev = state.profile ?? {};
    state.profile = displayName
      ? { displayName, avatar: 'avatar' in extra ? validateAvatar(extra.avatar).ok ? extra.avatar ?? null : null : prev.avatar ?? null, createdAt: extra.createdAt ?? prev.createdAt ?? null }
      : null;
    if (displayName) store.set(PROFILE_KEY, JSON.stringify({ userId: client.userId, displayName, avatar: state.profile.avatar }));
    else store.remove(PROFILE_KEY);
  };
  // The last display name (and avatar) seen for this account, so an offline load still shows who
  // is signed in.
  const cachedProfile = () => {
    try {
      const p = JSON.parse(store.get(PROFILE_KEY) ?? 'null');
      if (!p || p.userId !== client.userId || !validateDisplayName(p.displayName).ok) return null;
      return { displayName: p.displayName, avatar: validateAvatar(p.avatar).ok ? p.avatar ?? null : null, createdAt: null };
    } catch { return null; }
  };
  const cachedName = () => cachedProfile()?.displayName ?? null;

  // 'ok', or 'offline' when the network or server failed. Asks for the avatar column first and
  // falls back without it (HTTP 400) when the 0002 migration has not been run yet.
  async function loadProfile(lang, created = false) {
    const id = encodeURIComponent(client.userId);
    let res = await client.rest(`profiles?select=display_name,avatar,created_at&id=eq.${id}`);
    if (res.status === 400) {
      state.avatarSupported = false;
      res = await client.rest(`profiles?select=display_name,created_at&id=eq.${id}`);
    } else if (res.ok) state.avatarSupported = true;
    if (!res.ok || !Array.isArray(res.data)) return 'offline';
    if (res.data[0]) {
      const row = res.data[0];
      setProfile(row.display_name, { avatar: row.avatar ?? null, createdAt: typeof row.created_at === 'string' ? row.created_at : null });
      return 'ok';
    }
    if (created) return 'offline';
    // First sign-in: create the profile with a generated spooky nickname.
    const made = await client.rest('profiles', {
      method: 'POST', body: { id: client.userId, display_name: generateNickname(random, lang) }, prefer: 'return=minimal',
    });
    return made.ok || made.status === 409 ? loadProfile(lang, true) : 'offline';
  }

  // Send this account's queued results, oldest first. Results of another account stay queued.
  // Stops at the first failure that should be retried. `last` is what happened to the newest one.
  async function flushQueue() {
    const uid = client.userId;
    if (!uid || !state.profile) return { sent: 0, dropped: 0, left: 0, last: null };
    const keep = [];
    let sent = 0;
    let dropped = 0;
    let last = null;
    let stop = false;
    for (const entry of readQueue()) {
      if (entry.userId !== uid) { keep.push(entry); continue; }
      if (stop) { keep.push(entry); last = 'kept'; continue; }
      const res = await client.rest('results', { method: 'POST', body: entry.row, prefer: 'return=minimal' });
      if (res.ok) { sent += 1; last = 'sent'; }
      else if (failureAction(res) === 'drop') { dropped += 1; last = 'dropped'; }
      else { keep.push(entry); last = 'kept'; stop = true; }
    }
    writeQueue(keep);
    return { sent, dropped, left: keep.filter((e) => e.userId === uid).length, last };
  }

  const service = {
    enabled: true,
    state,
    get signedIn() { return Boolean(client.session && state.profile); },
    get session() { return client.session; },
    refresh: () => client.refresh(),
    refreshDelay: () => client.refreshDelay(),

    // On page load: finish a sign-in redirect, refresh the session if needed, load or create the
    // profile, then send queued results. With no session and no redirect it sends nothing.
    // Returns { signedIn, signIn: null | { provider } | { error }, flushed }.
    async init(href, lang = 'en') {
      const signIn = await client.completeSignIn(href);
      if (!client.session) { setProfile(null); state.status = 'guest'; return { signedIn: false, signIn, flushed: null }; }
      await client.ensureFresh();
      if (!client.session) { setProfile(null); state.status = 'guest'; return { signedIn: false, signIn, flushed: null }; }
      if ((await loadProfile(lang)) === 'ok') {
        state.status = 'signed-in';
        return { signedIn: true, signIn, flushed: await flushQueue() };
      }
      // Offline (or Supabase unreachable): still signed in on this device; results are queued.
      state.profile = cachedProfile();
      state.status = 'offline';
      return { signedIn: service.signedIn, signIn, flushed: null };
    },

    // The authorize URL for a provider; the caller navigates to it.
    signIn(provider, href) {
      return client.beginSignIn(provider, href);
    },

    requestEmailCode: (email) => client.requestEmailCode(email),

    // Verify the emailed code, then load or create the profile and send queued results, like init().
    async verifyEmailCode(email, code, lang = 'en') {
      const signIn = await client.verifyEmailCode(email, code);
      if (!client.session || signIn.error) return { signedIn: false, signIn, flushed: null };
      if ((await loadProfile(lang)) === 'ok') {
        state.status = 'signed-in';
        return { signedIn: true, signIn, flushed: await flushQueue() };
      }
      state.profile = cachedProfile();
      state.status = 'offline';
      return { signedIn: service.signedIn, signIn, flushed: null };
    },

    async signOut() {
      await client.signOut();
      setProfile(null);
      state.status = 'guest';
    },

    // A finished night: kept on this device for the guest progress panel and, for a signed-in
    // player, saved (or queued when saving fails). Never throws.
    // { saved: 'seeded' | 'invalid' | 'guest' | 'saved' | 'queued' | 'rejected' }
    async saveNight(summary, { storyline = false, seeded = false } = {}) {
      try {
        if (seeded) return { saved: 'seeded' };
        const row = resultPayload(summary, { storyline, playedAt: new Date(now()) });
        if (!row) return { saved: 'invalid' };
        store.set(HISTORY_KEY, JSON.stringify(addToHistory(parseHistory(store.get(HISTORY_KEY)), row)));
        const uid = client.userId;
        if (!uid) return { saved: 'guest' };
        // Queue first, so the result survives a closed tab or a failed request.
        writeQueue(enqueue(readQueue(), uid, row));
        if (!state.profile) return { saved: 'queued' };
        const r = await flushQueue();
        return { saved: { sent: 'saved', dropped: 'rejected' }[r.last] ?? 'queued', dropped: r.dropped };
      } catch {
        return { saved: 'queued' };
      }
    },

    flushQueue,

    // Progress for the panel: the database for a signed-in player, else this device's history.
    // { source: 'account' | 'device', stats, unavailable? }
    async progress() {
      if (service.signedIn) {
        const res = await client.rpc('my_progress');
        if (res.ok) return { source: 'account', stats: progressFromServer(res.data) };
        return { source: 'device', stats: progressStats(parseHistory(store.get(HISTORY_KEY))), unavailable: true };
      }
      return { source: 'device', stats: progressStats(parseHistory(store.get(HISTORY_KEY))) };
    },

    // { top, me } or { error: true }. Signed in or not.
    async leaderboard() {
      const res = await client.rpc('leaderboard');
      return res.ok ? leaderboardModel(res.data) : { error: true };
    },

    // All-time totals: { top, me } or { error: true } (also while 0003 has not been run).
    async leaderboardTotal() {
      const res = await client.rpc('leaderboard_total');
      return res.ok ? leaderboardTotalModel(res.data) : { error: true };
    },

    // { ok: true } or { ok: false, error: 'length' | 'chars' | 'network' }.
    async rename(name) {
      const v = validateDisplayName(name);
      if (!v.ok) return v;
      if (!service.signedIn) return { ok: false, error: 'network' };
      const res = await client.rest(`profiles?id=eq.${encodeURIComponent(client.userId)}`, {
        method: 'PATCH', body: { display_name: v.value }, prefer: 'return=minimal',
      });
      if (!res.ok) return { ok: false, error: res.status === 400 ? 'chars' : 'network' };
      setProfile(v.value);
      return { ok: true };
    },

    // { ok: true } or { ok: false, error: 'invalid' | 'unsupported' | 'network' }. 'unsupported'
    // means the database has no avatar column yet (or does not allow it): the rest still works.
    async setAvatar(id) {
      const v = validateAvatar(id);
      if (!v.ok) return v;
      if (!service.signedIn) return { ok: false, error: 'network' };
      if (!state.avatarSupported) return { ok: false, error: 'unsupported' };
      const res = await client.rest(`profiles?id=eq.${encodeURIComponent(client.userId)}`, {
        method: 'PATCH', body: { avatar: v.value }, prefer: 'return=minimal',
      });
      if (!res.ok) {
        const code = String(res.data?.code ?? '');
        // A Chinese-monster id refused by the check constraint means 0004_cn_avatars.sql has not
        // been run yet: the gentle "not switched on yet" note, and the classic avatars keep working.
        if (code === '23514') return { ok: false, error: CN_AVATAR_IDS.includes(v.value) ? 'unsupported' : 'invalid' };
        if (code === '42703' || code === 'PGRST204' || code === '42501' || res.status === 403 || res.status === 400) {
          state.avatarSupported = false;
          return { ok: false, error: 'unsupported' };
        }
        return { ok: false, error: 'network' };
      }
      setProfile(state.profile.displayName, { avatar: v.value });
      return { ok: true };
    },

    // The signed-in owner's sign-in method and email from Supabase Auth (GET /auth/v1/user), for
    // the Profile page only. Never stored. { provider, email, prefs } or null when unavailable.
    async accountInfo() {
      if (!client.session) return null;
      const res = await client.authUser();
      if (!res.ok || !res.data) return { provider: client.session?.provider ?? null, email: null, prefs: {} };
      const u = res.data;
      const provider = client.session?.provider ?? u.app_metadata?.provider ?? null;
      const meta = u.user_metadata ?? {};
      const prefs = {};
      if (typeof meta.grimm_lang === 'string') prefs.lang = meta.grimm_lang;
      if (typeof meta.grimm_sound === 'boolean') prefs.sound = meta.grimm_sound;
      return { provider: SESSION_PROVIDERS.includes(provider) ? provider : null, email: typeof u.email === 'string' ? u.email : null, prefs };
    },

    // Best effort: keep the language and sound choice in the auth user's metadata too.
    // `prefs` is { lang?, sound? }. Resolves to true when saved.
    async savePrefs(prefs = {}) {
      if (!client.session) return false;
      const data = {};
      if (typeof prefs.lang === 'string') data.grimm_lang = prefs.lang;
      if (typeof prefs.sound === 'boolean') data.grimm_sound = prefs.sound;
      if (!Object.keys(data).length) return false;
      const res = await client.updateAuthUser({ data });
      return res.ok;
    },

    // Deletes the profile, results and auth user through delete_account(), which only ever
    // deletes the caller; then forgets the session and this account's queued results.
    async deleteAccount() {
      const uid = client.userId;
      if (!uid) return { ok: false };
      const res = await client.rpc('delete_account');
      if (!res.ok) return { ok: false };
      writeQueue(readQueue().filter((e) => e.userId !== uid));
      setProfile(null);
      client.clearSession();
      state.status = 'guest';
      return { ok: true };
    },
  };
  return service;
}
