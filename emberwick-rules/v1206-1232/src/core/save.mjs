// The kid's save. It lives on the device first. Nothing here holds a name: a kid is a code.
// Events are appended to a log that the sync step sends later; free text is sealed before it is logged.

import { PACK } from './pack.mjs';
// Ted's rules copy keeps a save of its own, so it never mixes with a class save on the same device
// Ted's rules copy started over on 12/6 when it became lessons (v2); the puzzle version's save stays under v1
const KEY = PACK === 'class' ? 'emberwick.v1' : PACK === 'rules' ? 'emberwick.rules.v2' : `emberwick.${PACK}.v1`;
const q = new URLSearchParams(location.search);

// ---------- the clock (so days can be skipped while testing: ?day=3, or shift() from the console) ----------
let offset = (Number(q.get('day')) || 0) * 86400000 + (Number(localStorage.getItem(KEY + '.shift')) || 0);
export const now = () => Date.now() + offset;
export function shift(days) { offset += days * 86400000; localStorage.setItem(KEY + '.shift', String(offset - (Number(q.get('day')) || 0) * 86400000)); }

const fresh = () => ({
  v: 1, code: null, made: now(),
  lanterns: {},            // idea id -> lantern (see scheduler.kindle)
  crafts: {},              // craft id -> { step, used: {subject: n}, own: n }
  seen: {},                // lessons and scenes already played
  likes: [],               // interests, picked from pictures
  pim: {},                 // idea id -> taught
  log: [],                 // events waiting to sync
  stats: { acts: 0, ms: 0, sessions: 0 },
});

let S = null;
export function state() {
  if (S) return S;
  try { S = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { S = null; }
  if (!S || S.v !== 1) S = fresh();
  return S;
}
let timer = 0;
export function save() {
  clearTimeout(timer);
  timer = setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* storage full or blocked */ } }, 150);
}
export function reset() { S = fresh(); localStorage.removeItem(KEY + '.shift'); offset = (Number(q.get('day')) || 0) * 86400000; save(); return S; }

export function log(type, data = {}) {
  const s = state();
  s.log.push({ t: now(), type, ...data });
  if (s.log.length > 4000) s.log.splice(0, s.log.length - 4000);
  if (type === 'answer') s.stats.acts++;
  save();
}

export const flag = (name) => q.has(name);
export const param = (name) => q.get(name);
