// Chinese-classic monster avatars for the Profile page: six from 西游记 (Journey to the West) and
// six from 聊斋志异 (Strange Tales from a Chinese Studio). There are no emoji for these characters,
// so each is a small original inline SVG on a 64 x 64 viewBox, drawn from basic shapes in the same
// spooky-cute style as the case portraits (src/portraits.js): no external files, fonts, images or
// links, so the art works offline and carries no third-party copyright.
//
// Shape: { id, book, emoji, art }
//   id    - the short id stored in profiles.avatar (also listed in supabase/migrations/0004_cn_avatars.sql)
//   book  - 'xiyouji' | 'liaozhai', for the sub-group in the picker
//   emoji - a plain-text stand-in for places that cannot draw SVG (never shown next to the art)
//   art   - SVG child elements only; avatarArtSvg() wraps them in a decorative <svg>
// The accessible name of each avatar is the i18n string avatar.<id> (zh-CN and en).

const INK = '#1d1a22';
const DUSK = '#3a3246';
const BONE = '#f1ede4';
const SKIN = '#f6dcc8';
const LIPS = '#d9536b';
const GOLD = '#f2c230';
// Hair is a dusky violet-black rather than INK so it still reads on the dark picker tiles.
const HAIR = '#3d3150';

export const CN_AVATARS = [
  // ---------------- 西游记 Journey to the West ----------------
  {
    id: 'baigujing', book: 'xiyouji', emoji: '🦴',
    // White Bone Demon: a skull-faced lady with a black bun, a bone hairpin and red lips.
    art: `<path d="M13 36a19 19 0 0 1 38 0v22q-4-4-7 0V36H20v22q-3-4-7 0z" fill="${HAIR}"/>
      <circle cx="32" cy="13" r="8" fill="${HAIR}"/>
      <path d="M18 8l28 8" stroke="${BONE}" stroke-width="2.5" stroke-linecap="round"/>
      <circle cx="17" cy="7" r="2.3" fill="${BONE}"/><circle cx="17.5" cy="10" r="2.3" fill="${BONE}"/>
      <circle cx="47" cy="15" r="2.3" fill="${BONE}"/><circle cx="46" cy="18" r="2.3" fill="${BONE}"/>
      <path d="M19 34a13 14 0 0 1 26 0v6q0 6-5 7.5V52H24v-4.5q-5-1.5-5-7.5z" fill="${BONE}"/>
      <path d="M19 31q2-11 13-11t13 11q-6-5-13-5t-13 5z" fill="${HAIR}"/>
      <ellipse cx="26.5" cy="36" rx="4" ry="4.5" fill="${DUSK}"/><ellipse cx="37.5" cy="36" rx="4" ry="4.5" fill="${DUSK}"/>
      <circle cx="27" cy="37" r="1.3" fill="#ff4d6a"/><circle cx="38" cy="37" r="1.3" fill="#ff4d6a"/>
      <path d="M32 40l-2 3.5h4z" fill="${DUSK}"/>
      <path d="M28.5 46q3.5 2.5 7 0" stroke="${LIPS}" stroke-width="2.2" fill="none" stroke-linecap="round"/>
      <path d="M27 50.5h10M29.5 48.5v4M32 48.5v4M34.5 48.5v4" stroke="#b9b2a4" stroke-width="1"/>`,
  },
  {
    id: 'niumowang', book: 'xiyouji', emoji: '🐂',
    // Bull Demon King: a dark bull head with great curved horns, red eyes and a gold nose ring.
    art: `<path d="M19 24Q5 22 5 6q6 11 17 11z" fill="#e8dcc0"/><path d="M45 24q14-2 14-18-6 11-17 11z" fill="#e8dcc0"/>
      <ellipse cx="13" cy="30" rx="6" ry="3.5" fill="#3a2b25" transform="rotate(20 13 30)"/>
      <ellipse cx="51" cy="30" rx="6" ry="3.5" fill="#3a2b25" transform="rotate(-20 51 30)"/>
      <path d="M17 22q15-9 30 0l2 18q-2 15-17 20-15-5-17-20z" fill="#4a3a33"/>
      <path d="M26 17q6 5 12 0l-2 6h-8z" fill="${INK}"/>
      <path d="M21 29l8 3M43 29l-8 3" stroke="${INK}" stroke-width="2.5" stroke-linecap="round"/>
      <circle cx="25.5" cy="34" r="2.8" fill="#ff3030"/><circle cx="38.5" cy="34" r="2.8" fill="#ff3030"/>
      <circle cx="25.5" cy="34" r="1" fill="#ffd0d0"/><circle cx="38.5" cy="34" r="1" fill="#ffd0d0"/>
      <ellipse cx="32" cy="47" rx="10.5" ry="7.5" fill="#b98b72"/>
      <ellipse cx="28" cy="46" rx="1.8" ry="2.6" fill="${INK}"/><ellipse cx="36" cy="46" rx="1.8" ry="2.6" fill="${INK}"/>
      <circle cx="32" cy="54" r="4" fill="none" stroke="${GOLD}" stroke-width="2.2"/>`,
  },
  {
    id: 'tieshan', book: 'xiyouji', emoji: '🪭',
    // Princess Iron Fan: a cool-eyed lady with twin hair buns and her great green palm-leaf fan.
    art: `<path d="M44 60l5-24" stroke="#8a5a2b" stroke-width="3" stroke-linecap="round"/>
      <ellipse cx="51" cy="21" rx="11" ry="17" fill="#4f9a5c" transform="rotate(14 51 21)"/>
      <path d="M49 37l2-30M49 37l-7-24M49 37l10-26M49 37l-11-12M49 37l13-15" stroke="#8fd19a" stroke-width="1.2" fill="none"/>
      <circle cx="21" cy="23" r="5.5" fill="${HAIR}"/><circle cx="35" cy="23" r="5.5" fill="${HAIR}"/>
      <path d="M14 39a14 15 0 0 1 28 0v16q-3-3-5 0V40H19v15q-2-3-5 0z" fill="${HAIR}"/>
      <circle cx="28" cy="38" r="12.5" fill="#f0dccb"/>
      <path d="M15.5 36q1-14 12.5-14t12.5 14q-5-7-12.5-7t-12.5 7z" fill="${HAIR}"/>
      <path d="M21 37q3-2 6 0M30 37q3-2 6 0" stroke="${INK}" stroke-width="2" fill="none" stroke-linecap="round"/>
      <path d="M20 34l5 1M36 34l-5 1" stroke="${INK}" stroke-width="1.2" stroke-linecap="round"/>
      <path d="M25.5 44.5q2.5 1.5 5 0" stroke="${LIPS}" stroke-width="2.2" fill="none" stroke-linecap="round"/>
      <circle cx="38" cy="27" r="2.6" fill="${LIPS}"/><circle cx="38" cy="27" r="1" fill="${GOLD}"/>`,
  },
  {
    id: 'honghaier', book: 'xiyouji', emoji: '🔥',
    // Red Boy: a grinning child with two little hair tufts and a red bib, ringed by fire.
    art: `<path d="M9 54q-7-18 6-30 0 8 6 9-2-15 11-24-1 11 8 13 2-8 10-11-4 11 3 17 7 9 3 26z" fill="#ff5a1f"/>
      <path d="M15 54q-4-12 4-20 1 6 5 6 0-10 8-16 0 8 6 10 2-5 6-7-2 8 2 12 4 6 0 15z" fill="${GOLD}"/>
      <path d="M21 52l11-4 11 4-2 12H23z" fill="#d22d3a"/><circle cx="32" cy="55" r="2" fill="${GOLD}"/>
      <circle cx="32" cy="38" r="12.5" fill="${SKIN}"/>
      <circle cx="23.5" cy="25" r="4.2" fill="${HAIR}"/><circle cx="40.5" cy="25" r="4.2" fill="${HAIR}"/>
      <path d="M27 27q5-4 10 0q-5 2-10 0z" fill="${HAIR}"/>
      <path d="M24 33l5 1.5M40 33l-5 1.5" stroke="${INK}" stroke-width="1.8" stroke-linecap="round"/>
      <circle cx="27" cy="37.5" r="2.2" fill="${INK}"/><circle cx="37" cy="37.5" r="2.2" fill="${INK}"/>
      <circle cx="27.7" cy="36.8" r=".7" fill="#fff"/><circle cx="37.7" cy="36.8" r=".7" fill="#fff"/>
      <circle cx="23.5" cy="42" r="2.2" fill="#ff9c9c" opacity=".8"/><circle cx="40.5" cy="42" r="2.2" fill="#ff9c9c" opacity=".8"/>
      <path d="M27 43q5 5 10 0z" fill="#7a1f2e"/><path d="M34 43.2l1 2 1-2.4z" fill="#fff"/>
      <circle cx="32" cy="30.5" r="1.3" fill="#d22d3a"/>`,
  },
  {
    id: 'zhizhujing', book: 'xiyouji', emoji: '🕸️',
    // Spider Spirit: a pale lilac lady with spider legs fanning from her hair, before a web.
    art: `<g stroke="#9a92a8" stroke-width=".8" fill="none" opacity=".75">
        <path d="M32 30L4 6M32 30L60 6M32 30L2 34M32 30l30 4M32 30V2"/>
        <path d="M14 15q9-5 18-6 9 1 18 6M9 32q-3-10 5-17M55 32q3-10-5-17M20 22q6-4 12-4t12 4"/>
      </g>
      <g stroke="#8a6aa8" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round">
        <path d="M22 28l-8-8-6 4M21 33l-11-4-5 6M22 38l-10 2-4 8"/>
        <path d="M42 28l8-8 6 4M43 33l11-4 5 6M42 38l10 2 4 8"/>
      </g>
      <path d="M17 41a15 15 0 0 1 30 0v19H17z" fill="#4a2a5e"/>
      <circle cx="32" cy="38" r="12" fill="#ece0f2"/>
      <circle cx="32" cy="23" r="5" fill="${HAIR}"/>
      <path d="M20 37q0-13 12-13t12 13q-4-6-12-6t-12 6z" fill="${HAIR}"/>
      <ellipse cx="27" cy="39" rx="3" ry="2.3" fill="#7b4a9e" opacity=".55"/><ellipse cx="37" cy="39" rx="3" ry="2.3" fill="#7b4a9e" opacity=".55"/>
      <circle cx="27" cy="39.5" r="1.6" fill="${INK}"/><circle cx="37" cy="39.5" r="1.6" fill="${INK}"/>
      <path d="M29.5 45.5q2.5 1.5 5 0" stroke="${LIPS}" stroke-width="2.2" fill="none" stroke-linecap="round"/>
      <path d="M32 50v4" stroke="#9a92a8" stroke-width=".8"/><circle cx="32" cy="55.5" r="2" fill="${INK}"/>`,
  },
  {
    id: 'jinjiao', book: 'xiyouji', emoji: '🏺',
    // Golden Horn King: a blue demon with one golden horn, fangs, and his purple-gold gourd.
    art: `<path d="M23 20l4.5-17 4.5 17z" fill="${GOLD}"/><path d="M25 14h5M24 18h7" stroke="#b8860b" stroke-width="1"/>
      <path d="M12 26l5 6M44 26l-5 6" stroke="#4d6fa6" stroke-width="5" stroke-linecap="round"/>
      <path d="M14 30q0-12 14-12t14 12v8q0 14-14 16-14-2-14-16z" fill="#5a7fb8"/>
      <path d="M16 28q12-6 24 0" stroke="#3d5f94" stroke-width="2" fill="none"/>
      <path d="M18 31l6 2M38 31l-6 2" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/>
      <circle cx="22.5" cy="36" r="3.4" fill="${GOLD}"/><circle cx="33.5" cy="36" r="3.4" fill="${GOLD}"/>
      <circle cx="22.5" cy="36" r="1.4" fill="${INK}"/><circle cx="33.5" cy="36" r="1.4" fill="${INK}"/>
      <path d="M20 45q8 4 16 0" stroke="${INK}" stroke-width="2" fill="none" stroke-linecap="round"/>
      <path d="M22 45.6l1.4 3 1.2-2.6zM34 45.6l-1.4 3-1.2-2.6z" fill="#fff"/>
      <path d="M51 36v-3" stroke="#3d7a3a" stroke-width="2.5" stroke-linecap="round"/>
      <circle cx="51" cy="40" r="5" fill="#8a2a6a"/><circle cx="51" cy="52" r="8.5" fill="#8a2a6a"/>
      <path d="M45.5 44.5h11" stroke="${GOLD}" stroke-width="2.4"/>
      <circle cx="48" cy="50" r="1.6" fill="#c06aa8"/>`,
  },
  // ---------------- 聊斋志异 Strange Tales from a Chinese Studio ----------------
  {
    id: 'niexiaoqian', book: 'liaozhai', emoji: '🏮',
    // Nie Xiaoqian: a gentle ghost girl with long black hair and a flowing white robe, beside a
    // floating will-o'-the-wisp.
    art: `<circle cx="9" cy="14" r="3.5" fill="#8fe3ff" opacity=".7"/><circle cx="9" cy="14" r="1.6" fill="#e8fbff"/>
      <path d="M17 44q15-8 30 0l4 18-6-3.5-6 3.5-6-3.5-6 3.5-6-3.5-6 3.5z" fill="#eeedf5"/>
      <path d="M17 44q15-8 30 0" stroke="#c8c4d8" stroke-width="1.2" fill="none"/>
      <path d="M18 30a14 14 0 0 1 28 0l3 26q-4-3-8-1l-1-24H24l-1 24q-4-2-8 1z" fill="${HAIR}"/>
      <circle cx="32" cy="31" r="11" fill="#e8ecf4"/>
      <path d="M21 30q1-12 11-12t11 12q-3-5-11-6-8 1-11 6z" fill="${HAIR}"/>
      <path d="M25.5 32q2.5 2 5 0M33.5 32q2.5 2 5 0" stroke="${DUSK}" stroke-width="1.8" fill="none" stroke-linecap="round"/>
      <circle cx="27" cy="36.5" r="1.8" fill="#ffc2d1" opacity=".8"/><circle cx="37" cy="36.5" r="1.8" fill="#ffc2d1" opacity=".8"/>
      <path d="M30.5 38.5q1.5 1 3 0" stroke="${LIPS}" stroke-width="2" fill="none" stroke-linecap="round"/>
      <path d="M41 22l3-3" stroke="#f4f0e0" stroke-width="1.6" stroke-linecap="round"/><circle cx="44.5" cy="18.5" r="1.6" fill="#8fe3ff"/>`,
  },
  {
    id: 'huapi', book: 'liaozhai', emoji: '🎭',
    // Painted Skin: a green demon with fangs, half hidden behind a painted beauty mask that is
    // peeling away.
    art: `<circle cx="34" cy="33" r="19" fill="#5fa05a"/>
      <path d="M22 18l-3-9 8 6M46 18l3-9-8 6" fill="#5fa05a"/>
      <circle cx="42" cy="30" r="3.6" fill="#ff3030"/><circle cx="42" cy="30" r="1.4" fill="#ffd0d0"/>
      <path d="M37 25l8-2" stroke="${INK}" stroke-width="2.2" stroke-linecap="round"/>
      <path d="M33 42q6 5 14 0" stroke="${INK}" stroke-width="2.2" fill="none" stroke-linecap="round"/>
      <path d="M35 43.4l1.3 3.4 1.3-3zM44 43.4l-1.3 3.4-1.3-3z" fill="#fff"/>
      <g transform="rotate(-12 22 34)">
        <path d="M10 33q0-17 14-17 9 0 12 8l-2 10 3 9q-4 12-13 12-14 0-14-22z" fill="#f6e2d3"/>
        <path d="M36 24q4 3 1 10l3 9" stroke="#d8bfae" stroke-width="1.5" fill="none"/>
        <path d="M14 29q3-2 7-1M25 28q3-1 6 1" stroke="${INK}" stroke-width="1.4" fill="none" stroke-linecap="round"/>
        <path d="M15 33q2.5 1.5 5 0M26 33q2.5 1.5 5 0" stroke="${INK}" stroke-width="1.6" fill="none" stroke-linecap="round"/>
        <circle cx="15" cy="38" r="2.4" fill="#ff9cb4" opacity=".85"/><circle cx="31" cy="38" r="2.4" fill="#ff9cb4" opacity=".85"/>
        <path d="M20.5 42q2.5 1.5 5 0" stroke="${LIPS}" stroke-width="2.4" fill="none" stroke-linecap="round"/>
        <path d="M23 20.5l1.5 2 1.5-2-1.5-2z" fill="${LIPS}"/>
      </g>`,
  },
  {
    id: 'huxian', book: 'liaozhai', emoji: '🦊',
    // Fox Spirit: a sly orange fox with a red brow mark and white-tipped tails.
    art: `<path d="M22 60q-20-1-18-24 5 11 19 13z" fill="#ff8a1f"/><path d="M8 44q-4-4-4-8 2 5 6 7z" fill="#fff4e6"/>
      <path d="M42 60q20-1 18-24-5 11-19 13z" fill="#ff8a1f"/><path d="M56 44q4-4 4-8-2 5-6 7z" fill="#fff4e6"/>
      <path d="M32 62q-6-8 0-16 6 8 0 16z" fill="#ff8a1f"/>
      <path d="M14 30L12 8l14 11q6-2 12 0L52 8l-2 22q-2 16-18 22-16-6-18-22z" fill="#ff8a1f"/>
      <path d="M15 12l8 7-6 4zM49 12l-8 7 6 4z" fill="${INK}"/>
      <path d="M15 32q5 2 9 8 4 2 8 2t8-2q4-6 9-8-2 12-17 19-15-7-17-19z" fill="#fff4e6"/>
      <path d="M20 31q4-3 8 0M36 31q4-3 8 0" stroke="${INK}" stroke-width="2.2" fill="none" stroke-linecap="round"/>
      <path d="M28 30.5l2-1M36 30.5l-2-1" stroke="#d22d3a" stroke-width="1.4" stroke-linecap="round"/>
      <path d="M32 21.5l2 3-2 3-2-3z" fill="#d22d3a"/>
      <ellipse cx="32" cy="43" rx="2.6" ry="2" fill="${INK}"/>
      <path d="M28.5 47q3.5 2.5 7 0" stroke="${INK}" stroke-width="1.6" fill="none" stroke-linecap="round"/>`,
  },
  {
    id: 'shuyao', book: 'liaozhai', emoji: '🌳',
    // Tree Demon Grandma: an old gnarled tree with a wrinkled face, wispy white hair, glowing eyes
    // and a curling vine tongue.
    art: `<circle cx="14" cy="14" r="9" fill="#2f5a3a"/><circle cx="32" cy="9" r="10" fill="#2f5a3a"/><circle cx="50" cy="14" r="9" fill="#2f5a3a"/>
      <circle cx="22" cy="20" r="7" fill="#3c6e47"/><circle cx="42" cy="20" r="7" fill="#3c6e47"/>
      <path d="M18 64q4-8 4-22 0-12-6-20l10 6 6-10 6 10 10-6q-6 8-6 20 0 14 4 22z" fill="#6b4a2f"/>
      <path d="M18 64l-8 0q6-3 9-8M46 64h8q-6-3-9-8" stroke="#6b4a2f" stroke-width="3" fill="none" stroke-linecap="round"/>
      <path d="M22 26q-4 6-5 14M42 26q4 6 5 14M26 23q-2 4-4 3M38 23q2 4 4 3" stroke="#eeedf5" stroke-width="1.2" fill="none" stroke-linecap="round" opacity=".9"/>
      <path d="M24 35q4-3 7 0M33 35q4-3 7 0" stroke="#4a3220" stroke-width="2" fill="none"/>
      <ellipse cx="27.5" cy="38" rx="3" ry="2.4" fill="${INK}"/><ellipse cx="36.5" cy="38" rx="3" ry="2.4" fill="${INK}"/>
      <circle cx="27.5" cy="38" r="1.3" fill="#7cff9b"/><circle cx="36.5" cy="38" r="1.3" fill="#7cff9b"/>
      <path d="M32 41v4" stroke="#4a3220" stroke-width="1.6"/>
      <ellipse cx="32" cy="49" rx="5.5" ry="3" fill="${INK}"/>
      <path d="M32 50q2 6 7 6t4-4-3-1" stroke="#5fa05a" stroke-width="2.2" fill="none" stroke-linecap="round"/>
      <path d="M24 56q2-3 0-6M40 30q-2 2 0 4" stroke="#4a3220" stroke-width="1.2" fill="none"/>`,
  },
  {
    id: 'yingning', book: 'liaozhai', emoji: '🌸',
    // Yingning: a laughing girl with smiling eyes and a peach blossom in her hair.
    art: `<path d="M16 40a16 16 0 0 1 32 0v18q-4-3-7 0V40H23v18q-3-3-7 0z" fill="${HAIR}"/>
      <circle cx="23" cy="24" r="5.5" fill="${HAIR}"/><circle cx="41" cy="24" r="5.5" fill="${HAIR}"/>
      <circle cx="32" cy="37" r="13" fill="${SKIN}"/>
      <path d="M19 35q1-14 13-14t13 14q-5-7-13-7t-13 7z" fill="${HAIR}"/>
      <path d="M24 37q3-4 6 0M34 37q3-4 6 0" stroke="${INK}" stroke-width="2.2" fill="none" stroke-linecap="round"/>
      <circle cx="23" cy="42" r="2.4" fill="#ff9cb4" opacity=".85"/><circle cx="41" cy="42" r="2.4" fill="#ff9cb4" opacity=".85"/>
      <path d="M26.5 42.5q5.5 0 11 0-1 6-5.5 6t-5.5-6z" fill="#7a1f2e"/><path d="M29 46.5q3-1.6 6 0-3 2-6 0z" fill="#ff8c9e"/>
      <g fill="#ff9cc0"><circle cx="46" cy="16" r="3"/><circle cx="51" cy="19.5" r="3"/><circle cx="49" cy="25" r="3"/><circle cx="43" cy="25" r="3"/><circle cx="41" cy="19.5" r="3"/></g>
      <circle cx="46" cy="21" r="2" fill="${GOLD}"/>
      <path d="M8 10q1 1.5 0 3M12 6q1 1.5 0 3" stroke="#ff9cc0" stroke-width="1.4" fill="none" stroke-linecap="round"/>`,
  },
  {
    id: 'xiaoxie', book: 'liaozhai', emoji: '🖌️',
    // Xiaoxie: a mischievous little ghost girl with red-ribboned buns, winking and sticking out
    // her tongue, holding a calligraphy brush.
    art: `<path d="M16 34a16 16 0 0 1 32 0v26l-5-4-5 4-6-4-6 4-5-4-5 4z" fill="#eeedf5"/>
      <circle cx="21" cy="17" r="5.5" fill="${HAIR}"/><circle cx="43" cy="17" r="5.5" fill="${HAIR}"/>
      <path d="M16 14l-3-3M17 21l-4 2M48 14l3-3M47 21l4 2" stroke="#d22d3a" stroke-width="2.2" stroke-linecap="round"/>
      <path d="M17 32q1-12 15-12t15 12q-6-6-15-6t-15 6z" fill="${HAIR}"/>
      <path d="M23 34q3-2 6 0" stroke="${INK}" stroke-width="2.2" fill="none" stroke-linecap="round"/>
      <circle cx="38" cy="34" r="2.4" fill="${INK}"/><circle cx="38.8" cy="33.2" r=".8" fill="#fff"/>
      <circle cx="22" cy="40" r="2.2" fill="#ffc2d1" opacity=".85"/><circle cx="42" cy="40" r="2.2" fill="#ffc2d1" opacity=".85"/>
      <path d="M28 41.5q4 2.5 8 0" stroke="${INK}" stroke-width="1.8" fill="none" stroke-linecap="round"/>
      <path d="M31 42.5h4v2.5a2 2 0 0 1-4 0z" fill="#ff8c9e"/>
      <path d="M46 52L59 33" stroke="#8a5a2b" stroke-width="3" stroke-linecap="round"/>
      <path d="M44 55q0-4 2.5-5l2 1.5q-.5 3-4.5 3.5z" fill="${INK}"/>
      <circle cx="42.5" cy="59" r="1.4" fill="${INK}"/>`,
  },
];

// The art for one Chinese-monster avatar as a decorative inline SVG, sized like an emoji (1em,
// so the surrounding font-size scales it). Hidden from assistive technology: the picker and the
// leaderboard give the avatar's name in text instead. '' for an unknown id.
export function avatarArtSvg(id) {
  const a = CN_AVATARS.find((x) => x.id === id);
  if (!a) return '';
  return `<svg class="avatar-art" viewBox="0 0 64 64" width="1em" height="1em" focusable="false" aria-hidden="true">${a.art}</svg>`;
}
