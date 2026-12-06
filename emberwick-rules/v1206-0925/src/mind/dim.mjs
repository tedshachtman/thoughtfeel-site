// Into the Dim: what the save remembers about the trails, the sparks in the kid's lantern, and which light a stop
// asks for (LEARNING-DESIGN.md, section 10). Pure rules; the map and the scenes are in scenes/dim.mjs.
//
// The rules that keep this from being a treadmill (section 15b):
//   - what a stop asks is chosen by the scheduler from the kid's own lights: flickering and lately missed ones first,
//     never the same idea twice on one walk, never two of one family in a row. There are no easy problems to grind.
//   - three sparks. A miss costs one, after the mend. At none, the kid walks home and the trail keeps their place.
//   - a spark comes back each evening, when a post is lit, and whenever a truly dim light is brought back.
//   - nothing found is ever lost, and a lit post stays lit.

import { state, save, log, now } from '../core/save.mjs';
import { wear, dayOf, isDue } from './scheduler.mjs';
import { IDEAS } from '../content/index.mjs';
import { TRAILS, stepsOf } from '../content/trails.mjs';

export const FULL = 3;
const D = () => { const S = state(); S.dim = S.dim || { trails: {}, leaves: [], sparks: FULL, day: 0, cur: null, met: false, lately: [] }; return S.dim; };
const T = (id) => { const d = D(); d.trails[id] = d.trails[id] || { at: 0, picks: {}, used: [], lit: 0 }; return d.trails[id]; };

export const dimState = D;
export const trail = (id) => TRAILS.find((t) => t.id === id);
export const progress = (id) => T(id);
export const isLit = (id) => !!D().trails[id]?.lit;
export const isOpen = (t) => t.needs.every(isLit);
export const litCount = () => TRAILS.filter((t) => isLit(t.id)).length;
export const walk = (t) => stepsOf(t, T(t.id).picks);                 // the stops in order, forks settled so far
export const nextStep = (t) => { const p = T(t.id); return p.lit ? null : { i: p.at, raw: p.at < t.steps.length ? t.steps[p.at] : { k: 'post', at: t.post.at } }; };

// ---------- sparks ----------
export function sparks() { const d = D(), today = dayOf(now()); if (d.day !== today) { d.day = today; d.sparks = FULL; save(); } return d.sparks; }
export function spend() { const d = D(); sparks(); d.sparks = Math.max(0, d.sparks - 1); log('spark', { left: d.sparks }); save(); return d.sparks; }
export function refill(n = 1) { const d = D(); sparks(); const was = d.sparks; d.sparks = Math.min(FULL, d.sparks + n); if (d.sparks !== was) save(); return d.sparks - was; }

// ---------- which light a stop asks for ----------
// Flickering lights and lately missed ones weigh most. An idea already asked on this walk waits for the next one.
export function pickIdea(trailId, kind, rnd = Math.random) {
  const S = state(), p = T(trailId), d = D(), t = now();
  const all = Object.values(S.lanterns).filter((l) => IDEAS[l.id]);
  if (!all.length) return null;
  const lastFam = IDEAS[d.lately[d.lately.length - 1]]?.family;
  const score = (l) => {
    const idea = IDEAS[l.id], h = l.hist || [];
    let s = rnd() * 0.8 + Math.min(2, wear(l, t)) * 0.9 + h.slice(-3).filter((x) => !x.ok).length * 0.9;
    if (isDue(l, t)) s += 0.6;
    if (p.used.includes(l.id)) s -= 6;
    if (d.lately.slice(-4).includes(l.id)) s -= 2.5;
    if (idea.family && idea.family === lastFam) s -= 2;
    if (kind === 'gate' && (l.lv || 1) >= 2) s += 0.7;        // a gate asks more, so it leans to lights that are ready for more
    if (kind === 'camp' && idea.say) s += 0.4;
    return s;
  };
  const best = all.map((l) => [score(l), l.id]).sort((a, b) => b[0] - a[0])[0][1];
  return best;
}

// ---------- what happened at a stop ----------
// out: { ok, lit, leaf } from the scene. Returns { sparks, lost, done, litNow }.
export function settle(trailId, i, step, idea, out = {}) {
  const t = trail(trailId), p = T(trailId), d = D(), S = state();
  let lost = false;
  if (idea) { p.used.push(idea); d.lately.push(idea); if (d.lately.length > 8) d.lately.shift(); }
  if (step.k === 'camp' && out.ok && idea) { S.pim[idea] = (S.pim[idea] || 0) + 1; S.pimLog = S.pimLog || []; S.pimLog.push({ idea, day: dayOf(now()), asked: 0 }); if (S.pimLog.length > 60) S.pimLog.shift(); }
  if (step.k === 'find' && step.leaf && !d.leaves.includes(step.leaf)) d.leaves.push(step.leaf);
  if (idea && out.ok === false) { spend(); lost = true; }
  d.cur = trailId;
  let litNow = false;
  if (step.k === 'post') { p.lit = now(); litNow = true; refill(FULL); log('post', { trail: trailId }); }
  else p.at = Math.max(p.at, i + 1);
  log('stop', { trail: trailId, i, kind: step.k, idea, ok: out.ok === undefined ? null : out.ok ? 1 : 0 });
  save();
  return { sparks: d.sparks, lost, litNow, done: !!p.lit };
}
export function choose(trailId, i, which) { T(trailId).picks[i] = which; save(); }

// for the night's end and the letters: what the Dim holds tonight
export function dimToday() {
  const S = state(), day = dayOf(now());
  const lit = TRAILS.filter((t) => { const l = D().trails[t.id]?.lit; return l && dayOf(l) === day; });
  const stops = (S.log || []).filter((e) => e.type === 'stop' && dayOf(e.t) === day).length;
  return { lit, stops };
}
// what is waiting out there: the nearest open trail and how far along it the kid is
export function waiting() {
  const open = TRAILS.filter((t) => isOpen(t) && !isLit(t.id));
  if (!open.length) return null;
  const d = D(), t = open.find((x) => x.id === d.cur) || open[0], p = T(t.id), of = t.steps.length + 1;
  return { trail: t, at: p.at, of, left: of - p.at };
}

// ---------- Pim comes back ----------
// What the kid taught Pim at a camp, Pim tries on a beetle. A later evening Pim is back with the beetle's question:
// the same idea, one level up. One a night, and it waits as long as it has to (section 11, 15b).
export function pimBack() {
  const S = state(), today = dayOf(now());
  if ((S.pimLog || []).some((e) => e.asked === today)) return null;
  return (S.pimLog || []).find((e) => !e.asked && e.day < today && S.lanterns[e.idea] && IDEAS[e.idea]) || null;
}
export function pimAnswered(e, ok) { e.asked = dayOf(now()); e.ok = ok ? 1 : 0; log('pimq', { idea: e.idea, ok: ok ? 1 : 0 }); save(); }
