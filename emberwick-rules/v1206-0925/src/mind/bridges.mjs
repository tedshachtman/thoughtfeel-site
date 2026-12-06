// Bridges: two lanterns, one story (LEARNING-DESIGN.md, sections 13 and 26).
// After a lantern is brought back from dim, the game sometimes asks which other light of the kid's own tells the
// same story, then has the kid match the parts. A right match builds a bridge of light, and a bridge stays.
//
// The rules (section 15b):
//   - at most one new bridge a night, so it stays a find and never becomes a chore;
//   - only between two lanterns the kid already holds, so the other end is pulled from memory;
//   - a bridge comes back at growing gaps (a few days, a week, three weeks, two months), asked the other way
//     around: here are two lights, which story joins them?
//   - a bridge is never lost and never dims.

import { state, save, log, now } from '../core/save.mjs';
import { dayOf, DAY } from './scheduler.mjs';
import { IDEAS } from '../content/index.mjs';
import { STORIES, storiesOf } from '../content/stories.mjs';

export const BRIDGE_GAPS = [3, 7, 21, 60];
const all = () => { const S = state(); S.bridges = S.bridges || []; return S.bridges; };
const key = (a, b) => [a, b].sort().join('~');
export const bridges = all;
export const bridged = (a, b, story) => all().some((x) => x.key === key(a, b) && x.story === story);
export const bridgesOf = (id) => all().filter((x) => x.a === id || x.b === id);
const end = (id, parts) => ({ id, name: IDEAS[id].name, parts });

// What to ask after lantern `id` was just lit. Returns null, or a new bridge to find, or an old one to walk again.
export function bridgeFor(id, rnd = Math.random) {
  const S = state(), t = now(), today = dayOf(t), held = (x) => S.lanterns[x] && IDEAS[x] && (S.lanterns[x].hist || []).length > 0;
  // an old bridge whose time has come
  const old = bridgesOf(id).find((x) => t >= x.next && dayOf(x.seen || 0) !== today);
  if (old) {
    const st = STORIES.find((s) => s.id === old.story); if (!st) return null;
    const other = old.a === id ? old.b : old.a;
    return { kind: 'again', rec: old, story: st, a: end(id, st.tells[id]), b: end(other, st.tells[other]), wrong: shuffle(STORIES.filter((s) => s.id !== st.id), rnd).slice(0, 2).map((s) => s.words) };
  }
  // a new one: tonight's find
  if (all().some((x) => dayOf(x.t) === today) || S.bridgeDay === today) return null;
  for (const st of storiesOf(id)) {
    const other = Object.keys(st.tells).find((x) => x !== id && held(x) && !bridged(id, x, st.id));
    if (!other) continue;
    const others = shuffle(Object.keys(S.lanterns).filter((x) => x !== id && IDEAS[x] && !st.tells[x] && IDEAS[x].subject !== 'craft'), rnd).slice(0, 3).map((x) => IDEAS[x].name);
    if (others.length < 2) continue;
    return { kind: 'new', story: st, a: end(id, st.tells[id]), b: end(other, st.tells[other]), others };
  }
  return null;
}

// What happened. out: { ok, slips }
export function settleBridge(q, out) {
  const S = state(), t = now();
  if (q.kind === 'new') {
    S.bridgeDay = dayOf(t);
    all().push({ key: key(q.a.id, q.b.id), a: q.a.id, b: q.b.id, story: q.story.id, t, step: 0, next: t + BRIDGE_GAPS[0] * DAY, found: out.ok ? 1 : 0 });
  } else {
    const r = q.rec; r.seen = t;
    if (out.ok) r.step = Math.min(BRIDGE_GAPS.length - 1, r.step + 1);
    r.next = t + BRIDGE_GAPS[r.step] * DAY;
  }
  log('bridge', { kind: q.kind, story: q.story.id, a: q.a.id, b: q.b.id, ok: out.ok ? 1 : 0, slips: out.slips || 0 });
  save();
}

function shuffle(a, rnd) { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; }
