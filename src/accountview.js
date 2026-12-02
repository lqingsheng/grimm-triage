// Markup for the optional accounts (task 22): the header button, the sign-in dialog, the Profile
// panel, the save status in the shift report, the Progress panel and the Leaderboard. Pure: no DOM, no
// network. Every function takes `tr` (key, vars) => string from src/i18n.js.
//
// Display names come from other players, so they are always HTML-escaped. No animation anywhere.

import { NIGHT_MAX_SCORE, NAME_MAX, RECENT_SCORES, AVATARS, avatarHtml, maskEmail } from './accounts.js';

export const escapeHtml = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

export const DIALOG_TITLE_ID = 'accountDialogTitle';

// Header button: "Sign in", or the player's display name (never the email).
// Signed in, it opens the Profile panel; signed out, the sign-in dialog.
export function accountButtonHtml(tr, { session = false, name = null, avatar = null } = {}) {
  if (!session) return `<button type="button" id="accountButton" class="account-btn" aria-haspopup="dialog">${tr('account.signIn')}</button>`;
  const shown = name ? escapeHtml(name) : tr('account.unnamed');
  return `<button type="button" id="accountButton" class="account-btn" aria-controls="profile" aria-label="${escapeHtml(tr('account.button', { name: name ?? tr('account.unnamed') }))}"><span aria-hidden="true">${avatarHtml(avatar)}</span> ${shown}</button>`;
}

const closeButton = (tr) => `<button type="button" class="ghost dialog-close" data-account="close">${tr('account.close')}</button>`;
const message = (text, kind = 'info') => (text ? `<p class="account-msg ${kind}" role="${kind === 'error' ? 'alert' : 'status'}">${text}</p>` : '');

// Sign-in dialog: Google, GitHub, and an emailed one-time code (step 'email' asks for the address,
// step 'code' for the code). The address is only echoed back to the player who typed it.
export function signInDialogHtml(tr, { error = null, note = '', emailStep = 'email', email = '', emailError = null, busy = false } = {}) {
  const dis = busy ? ' disabled' : '';
  const emailMsg = emailError ? message(tr(`account.emailError.${emailError}`), 'error') : '';
  const emailForm = emailStep === 'code'
    ? `<form class="email-form" data-account="email-code" novalidate>
        <p class="account-note" role="status">${tr('account.codeSent', { email: escapeHtml(email) })}</p>
        <label><span>${tr('account.codeLabel')}</span>
          <input name="code" type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="10" pattern="[0-9]*" required></label>
        ${emailMsg}
        <button type="submit"${dis}>${tr('account.codeVerify')}</button>
        <button type="button" class="ghost" data-account="email-back"${dis}>${tr('account.codeBack')}</button>
      </form>`
    : `<form class="email-form" data-account="email-start" novalidate>
        <label><span>${tr('account.emailLabel')}</span>
          <input name="email" type="email" inputmode="email" autocomplete="email" maxlength="254" value="${escapeHtml(email)}" spellcheck="false" required></label>
        ${emailMsg}
        <button type="submit" class="provider"${dis}>${tr('account.emailSend')}</button>
      </form>`;
  return `<h2 id="${DIALOG_TITLE_ID}">${tr('account.signInTitle')}</h2>
    ${message(note)}
    <p>${tr('account.signInWhy')}</p>
    ${message(error ? tr('account.signInError') : '', 'error')}
    <div class="provider-list">
      <button type="button" class="provider" data-provider="google">${tr('account.google')}</button>
      <button type="button" class="provider" data-provider="github">${tr('account.github')}</button>
    </div>
    <p class="account-note">${tr('account.redirectNote')}</p>
    <h3>${tr('account.emailTitle')}</h3>
    ${emailForm}
    <p class="account-note">${tr('account.privacy')}</p>
    ${closeButton(tr)}`;
}

// The avatar picker: one radio per monster, inside a fieldset, in two labelled groups: the classic
// monsters (with "no avatar" first), then the Chinese monsters, split by book. All radios share one
// name, so arrow keys move through every choice. Saving is a submit, so a keyboard or screen reader
// user can move through the choices before anything is sent.
export function avatarPickerHtml(tr, { avatar = null, disabled = false } = {}) {
  const dis = disabled ? ' disabled' : '';
  const opt = (a) => `<label class="avatar-opt"><input type="radio" name="avatar" value="${a.id}"${a.id === avatar ? ' checked' : ''}${dis}>
      <span class="avatar-face" aria-hidden="true">${avatarHtml(a.id)}</span><span class="sr-only">${tr(`avatar.${a.id}`)}</span></label>`;
  const grid = (id, title, list, extra = '') => `<div class="avatar-group" role="group" aria-labelledby="${id}">
        <p class="avatar-group-title" id="${id}">${title}</p>
        <div class="avatar-grid">${extra}${list.map(opt).join('')}</div>
      </div>`;
  const none = `<label class="avatar-opt"><input type="radio" name="avatar" value=""${avatar ? '' : ' checked'}${dis}>
          <span class="avatar-face" aria-hidden="true">${avatarHtml(null)}</span><span class="sr-only">${tr('avatar.none')}</span></label>`;
  const cn = (book) => AVATARS.filter((a) => a.group === 'cn' && a.book === book);
  return `<form class="avatar-form" data-profile="avatar" novalidate>
    <fieldset class="avatar-picker"${dis}>
      <legend>${tr('profile.avatarLegend')}</legend>
      ${grid('avatarGroupClassic', tr('avatar.group.classic'), AVATARS.filter((a) => a.group === 'classic'), none)}
      <div class="avatar-section" role="group" aria-labelledby="avatarGroupCn">
        <p class="avatar-group-title avatar-section-title" id="avatarGroupCn">${tr('avatar.group.cn')}</p>
        ${grid('avatarGroupXiyouji', tr('avatar.book.xiyouji'), cn('xiyouji'))}
        ${grid('avatarGroupLiaozhai', tr('avatar.book.liaozhai'), cn('liaozhai'))}
      </div>
    </fieldset>
    <button type="submit"${dis}>${tr('profile.avatarSave')}</button>
  </form>`;
}

// "Member since" date in the player's language; '' when unknown or unreadable.
export function memberSinceText(iso, lang = 'en') {
  const d = new Date(iso ?? NaN);
  if (!iso || Number.isNaN(d.getTime())) return '';
  try { return d.toLocaleDateString(lang, { year: 'numeric', month: 'long', day: 'numeric' }); } catch { return d.toISOString().slice(0, 10); }
}

const statsDl = (tr, stats, rank) => `<dl class="tally">
      <div><dt>${tr('progress.nights')}</dt><dd>${stats?.nights ?? 0}</dd></div>
      <div><dt>${tr('progress.best')}</dt><dd>${stats?.best ?? '—'}</dd></div>
      <div><dt>${tr('progress.average')}</dt><dd>${stats?.average ?? '—'}</dd></div>
      ${rank === undefined ? '' : `<div><dt>${tr('profile.rank')}</dt><dd>${rank ? `#${rank}` : tr('profile.unranked')}</dd></div>`}
    </dl>`;

// Preferences: language and sound, the same choices as the header toggles.
function prefsHtml(tr, { lang = 'en', soundOn = false, soundAvailable = true } = {}) {
  const pressed = (v) => ` aria-pressed="${v}"`;
  return `<h3 id="prefsTitle">${tr('profile.prefs')}</h3>
    <div class="profile-prefs" role="group" aria-labelledby="prefsTitle">
      <div class="pref-row" role="group" aria-label="${escapeHtml(tr('profile.prefLang'))}">
        <span class="pref-label" aria-hidden="true">${tr('profile.prefLang')}</span>
        <button type="button" data-profile-lang="en" lang="en"${pressed(lang === 'en')}>English</button>
        <button type="button" data-profile-lang="zh-CN" lang="zh-CN"${pressed(lang === 'zh-CN')}>中文</button>
      </div>
      ${soundAvailable ? `<div class="pref-row">
        <button type="button" data-profile="sound"${pressed(soundOn)}>${tr('sound.toggle')}</button>
        <span class="account-note">${tr('profile.soundNote')}</span>
      </div>` : ''}
    </div>`;
}

// The Profile panel. Model:
//   signedIn, name, avatar, avatarSupported, provider ('google' | 'github' | 'email' | null),
//   email (raw; shown masked, only ever to its owner), memberSince (ISO), stats (progressStats
//   shape or null), rank (number | null), lang, soundOn, soundAvailable, confirmDelete,
//   note, noteKind, offline, loading.
// Guests get a friendly sign-in prompt plus this device's stats and the preferences.
export function profileHtml(tr, m = {}) {
  const head = `<h2 id="profileTitle" tabindex="-1">${tr('profile.title')}</h2>`;
  const note = message(m.note, m.noteKind);
  if (!m.signedIn) {
    return `${head}${note}
      <div class="profile-card guest">
        <span class="profile-avatar" aria-hidden="true">${avatarHtml(null)}</span>
        <div><p class="profile-name">${tr('profile.guestName')}</p><p class="account-note">${tr('profile.guestWhy')}</p></div>
      </div>
      <button type="button" data-profile="sign-in">${tr('account.signIn')}</button>
      <h3>${tr('profile.stats')}</h3>
      ${m.stats ? statsDl(tr, m.stats) : `<p role="status">${tr('progress.loading')}</p>`}
      <p class="account-note">${tr('progress.deviceNote')}</p>
      ${prefsHtml(tr, m)}`;
  }
  const name = m.name || tr('account.unnamed');
  const provider = m.provider ? tr(`profile.provider.${m.provider}`) : tr('profile.providerUnknown');
  const masked = maskEmail(m.email);
  const since = memberSinceText(m.memberSince, m.lang);
  const del = m.confirmDelete
    ? `<div class="danger-zone" role="group" aria-labelledby="deleteTitle">
        <h3 id="deleteTitle">${tr('account.delete')}</h3>
        <p>${tr('account.deleteConfirmText')}</p>
        <button type="button" class="danger" data-account="delete-confirm">${tr('account.deleteConfirm')}</button>
        <button type="button" class="ghost" data-account="delete-cancel">${tr('account.deleteCancel')}</button>
      </div>`
    : `<button type="button" class="ghost danger-outline" data-account="delete">${tr('account.delete')}</button>`;
  return `${head}
    ${m.offline ? message(tr('account.offline')) : ''}
    ${note}
    <div class="profile-card">
      <span class="profile-avatar" aria-hidden="true">${avatarHtml(m.avatar)}</span>
      <div>
        <p class="profile-name">${escapeHtml(name)}</p>
        <dl class="profile-facts">
          <div><dt>${tr('profile.signInMethod')}</dt><dd>${provider}</dd></div>
          ${masked ? `<div><dt>${tr('profile.email')}</dt><dd>${escapeHtml(masked)}</dd></div>` : ''}
          ${since ? `<div><dt>${tr('profile.memberSince')}</dt><dd>${escapeHtml(since)}</dd></div>` : ''}
        </dl>
        ${masked ? `<p class="account-note">${tr('profile.emailPrivate')}</p>` : ''}
      </div>
    </div>
    <h3>${tr('profile.avatar')}</h3>
    ${m.avatarSupported === false ? `<p class="account-note">${tr('profile.avatarUnavailable')}</p>` : ''}
    ${avatarPickerHtml(tr, { avatar: m.avatar, disabled: m.avatarSupported === false })}
    <h3>${tr('account.nameLabel')}</h3>
    <form class="name-form" data-account="rename" novalidate>
      <label><span class="sr-only">${tr('account.nameLabel')}</span>
        <input name="displayName" type="text" value="${escapeHtml(m.name ?? '')}" maxlength="${NAME_MAX * 2}" autocomplete="nickname" spellcheck="false" aria-describedby="nameHint" required></label>
      <p id="nameHint" class="account-note">${tr('account.nameHint')}</p>
      <button type="submit">${tr('account.nameSave')}</button>
    </form>
    <h3>${tr('profile.stats')}</h3>
    ${m.stats ? statsDl(tr, m.stats, m.rank ?? null) : `<p role="status">${tr('progress.loading')}</p>`}
    ${prefsHtml(tr, m)}
    <h3>${tr('profile.account')}</h3>
    <div class="account-actions">
      <button type="button" data-account="sign-out">${tr('account.signOut')}</button>
      ${del}
    </div>`;
}

// One line under the score in the shift report.
export const SAVE_STATUS = ['saving', 'saved', 'queued', 'rejected', 'guest', 'seeded'];
export function saveStatusHtml(tr, saved) {
  if (!SAVE_STATUS.includes(saved)) return '';
  return `<p id="saveStatus" class="save-status ${saved}" role="status">${tr(`save.${saved}`)}</p>`;
}

// Last scores as a small inline SVG line, oldest on the left. The values are also in the
// accessible name, so the chart is never the only way to read them.
export function sparklineSvg(tr, scores, max = NIGHT_MAX_SCORE) {
  const list = scores.slice(-RECENT_SCORES);
  if (!list.length) return '';
  const w = 200;
  const h = 60;
  const pad = 5;
  const x = (i) => (list.length === 1 ? w / 2 : pad + (i * (w - 2 * pad)) / (list.length - 1));
  const y = (s) => h - pad - (Math.min(Math.max(s, 0), max) / max) * (h - 2 * pad);
  const points = list.map((s, i) => `${x(i).toFixed(1)},${y(s).toFixed(1)}`).join(' ');
  const label = tr('progress.chartLabel', { n: list.length, list: list.join(tr('calc.missingSep')) });
  const dots = list.map((s, i) => `<circle cx="${x(i).toFixed(1)}" cy="${y(s).toFixed(1)}" r="2.5"/>`).join('');
  return `<svg class="sparkline" viewBox="0 0 ${w} ${h}" role="img" aria-label="${escapeHtml(label)}" focusable="false">
    <line class="axis" x1="${pad}" y1="${h - pad}" x2="${w - pad}" y2="${h - pad}"/>
    <polyline points="${points}"/>${dots}</svg>`;
}

// The Progress panel. `p` is the account service's progress(), or null while loading.
export function progressHtml(tr, p) {
  const head = `<h2 id="progressTitle" tabindex="-1">${tr('progress.title')}</h2>`;
  if (!p) return `${head}<p role="status">${tr('progress.loading')}</p>`;
  const s = p.stats;
  const note = p.source === 'account'
    ? `<p class="account-note">${tr('progress.accountNote')}</p>`
    : `<p class="account-note">${tr(p.unavailable ? 'progress.unavailable' : 'progress.deviceNote')}</p>`;
  if (!s.nights) return `${head}<p>${tr('progress.none')}</p>${note}`;
  const pct = `${Math.round(s.underRate * 100)}%`;
  return `${head}
    <dl class="tally">
      <div><dt>${tr('progress.nights')}</dt><dd>${s.nights}</dd></div>
      <div><dt>${tr('progress.best')}</dt><dd>${s.best}</dd></div>
      <div><dt>${tr('progress.average')}</dt><dd>${s.average}</dd></div>
      <div><dt>${tr('progress.underRate')}</dt><dd>${pct}</dd></div>
    </dl>
    <h3>${tr('progress.recent')}</h3>
    ${sparklineSvg(tr, s.recent)}
    ${note}`;
}

// The two Leaderboard views: best single night (leaderboard()) and all-time total (leaderboard_total()).
export const BOARD_VIEWS = ['best', 'total'];

// The view switch: two toggle buttons in a labelled group, the current one aria-pressed="true".
export function boardToggleHtml(tr, view = 'best') {
  const v = BOARD_VIEWS.includes(view) ? view : 'best';
  const button = (id) => `<button type="button" data-board-view="${id}" aria-pressed="${v === id}">${tr(`board.view.${id}`)}</button>`;
  return `<div class="board-toggle" role="group" aria-label="${tr('board.view.label')}">${BOARD_VIEWS.map(button).join('')}</div>`;
}

// The Leaderboard. `b` is the account service's leaderboard() (view 'best') or leaderboardTotal()
// (view 'total'), or null while loading.
export function leaderboardHtml(tr, b, { signedIn = false, view = 'best' } = {}) {
  const total = view === 'total';
  const head = `<h2 id="boardTitle" tabindex="-1">${tr('board.title')}</h2>${boardToggleHtml(tr, total ? 'total' : 'best')}`;
  if (!b) return `${head}<p role="status">${tr('progress.loading')}</p>`;
  if (b.error) return `${head}<p role="alert">${tr(total ? 'board.totalError' : 'board.error')}</p><button type="button" class="ghost" data-board="retry">${tr('board.retry')}</button>`;
  const hint = signedIn ? '' : `<p class="account-note">${tr(total ? 'board.signInHintTotal' : 'board.signInHint')}</p>`;
  if (!b.top.length) return `${head}<p>${tr('board.empty')}</p>${hint}`;
  const name = (r) => `<th scope="row"><span class="board-avatar" aria-hidden="true">${avatarHtml(r.avatar)}</span> ${escapeHtml(r.name)}${r.isMe ? ` <span class="you">${tr('board.you')}</span>` : ''}</th>`;
  const num = (n) => (Number.isFinite(n) ? n : 0);
  const row = total
    ? (r) => `<tr${r.isMe ? ' class="me"' : ''}><td>${r.rank}</td>${name(r)}<td>${num(r.total)}</td><td>${num(r.nights)}</td></tr>`
    : (r) => `<tr${r.isMe ? ' class="me"' : ''}><td>${r.rank}</td>${name(r)}<td>${r.best}</td><td>${r.nights}</td></tr>`;
  const me = b.me
    ? `<p class="board-me">${total
      ? tr('board.yourRankLineTotal', { rank: b.me.rank, total: num(b.me.total), nights: num(b.me.nights) })
      : tr('board.yourRankLine', { rank: b.me.rank, best: b.me.best, nights: b.me.nights })}</p>`
    : '';
  const scoreCol = tr(total ? 'board.total' : 'board.best');
  return `${head}
    <div class="board-wrap"><table class="board-table">
      <caption>${tr(total ? 'board.captionTotal' : 'board.caption')}</caption>
      <thead><tr><th scope="col">${tr('board.rank')}</th><th scope="col">${tr('board.name')}</th><th scope="col">${scoreCol}</th><th scope="col">${tr('board.nights')}</th></tr></thead>
      <tbody>${b.top.map(row).join('')}</tbody>
    </table></div>
    ${me}${hint}`;
}
