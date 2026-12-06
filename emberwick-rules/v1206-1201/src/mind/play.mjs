// Where the mind meets the save: relight one lantern, and say what happened in the world's words.

import { state, save, log, now } from '../core/save.mjs';
import { grade, pickLevel, kindle, GAPS, DAY, dayStart, dayOf, stateOf, newMind, gapDays } from './scheduler.mjs';
import { ask } from '../parts/ask.mjs';
import { IDEAS } from '../content/index.mjs';
import { ROOMS } from '../content/rooms.mjs';
import { tend } from './nights.mjs';
import { refill } from './dim.mjs';
import { bridge } from '../parts/ask.mjs';
import { bridgeFor, settleBridge } from './bridges.mjs';
import { RULES } from '../core/pack.mjs';

let asked = 0;

// Ask the lantern's idea once, grade it, save it. Returns { res, moved, line } where line is what the game says.
export async function relight(id, { kicker, floor = 0 } = {}) {
  const S = state(), l = S.lanterns[id];
  S.mind = S.mind || newMind();
  // Five right and quick in a row means the work is too easy: reach one level up (LEARNING-DESIGN.md, section 14).
  let level = Math.min(4, Math.max(pickLevel(l), floor || 0)), reach = false;   // floor: a gate on a trail asks for more
  if ((S.mind.run || 0) >= 5 && level < 4) { level++; reach = true; S.mind.run = 0; log('reach', { idea: id, lv: level }); }
  asked++;
  const res = await ask(id, level, S, { sureProbe: asked % 5 === 3, kicker: reach ? `${kicker ? kicker + ' · ' : ''}A reach: one step harder` : kicker });
  const t = now();
  S.mind.run = res.ok && res.fast ? (S.mind.run || 0) + 1 : 0;
  const moved = grade(l, { ok: res.ok, sure: res.sure, fast: res.fast, level: res.level }, t, S.mind);
  if (res.ok && moved.kind !== 'early') refill(1);   // a truly dim light brought back puts a spark back in the lantern (mind/dim.mjs)
  if (res.ok || res.twinOk) tend();   // a night counts once the kid has brought a light back
  log('answer', { idea: id, lv: res.level, ok: res.ok ? 1 : 0, tag: res.ok ? '' : res.tag, story: res.storyOk, sure: res.sure, ms: Math.round(res.ms), part: res.part, twin: res.twinOk, moved: moved.kind });
  if (res.text) log('text', { idea: id, sealed: res.text }); // sealed with the class key before sync (section 17)
  save();
  // a light brought back can show its bridge: which other light tells the same story? (mind/bridges.mjs)
  let crossed = null;
  if (res.ok && !res.mended && moved.kind !== 'early' && level >= 2) { const q = bridgeFor(id); if (q) { const out = await bridge(q); settleBridge(q, out); crossed = { q, out }; } }
  const days = gapDays(l.step, S.mind);
  const line = moved.owned ? 'This light is yours now.'
    : moved.kind === 'up' ? `Lit. It will burn for ${days} ${days === 1 ? 'day' : 'days'}.`
    : moved.kind === 'up2' ? `Quick and sure. It skips ahead: ${days} days.`
    : moved.kind === 'stay' ? 'Lit. You were guessing, so it comes back just as soon.'
    : moved.kind === 'early' ? (res.ok ? 'It wasn\'t dim yet, so nothing changes. A light only grows when you bring it back from dim.' : 'It wasn\'t due yet, so no harm done.')
    : 'It will come back later tonight.';
  return { res, moved, line: reach && res.ok ? `That was a reach, and you had it. ${line}` : line, reach, crossed };
}

export function place(id, room, spot) {
  const S = state();
  S.lanterns[id] = kindle(id, now(), { room, spot });
  log('kindle', { idea: id, room, spot });
  save();
  return S.lanterns[id];
}

// A house partway through a month, for showing the game before the first lessons exist:
// some lights bright, some due tonight, one ember, one owned.
export function demoHouse() {
  const S = state(), t = now(), today = dayOf(t);
  const plan = [
    ['frac.same-amount', 0, { step: 3, ago: 4, days: [today - 9, today - 6, today - 4], lv: 3 }],
    ['frac.add-unlike', 2, { step: 1, ago: 1, days: [today - 1], lv: 1 }],
    ['frac.common-piece', 4, { step: 2, ago: 2, days: [today - 3, today - 2], lv: 2 }],
    ['frac.sub-unlike', 5, { step: 1, ago: 1, days: [today - 1], lv: 2 }],
    ['frac.about', 6, { step: 2, ago: 1, days: [today - 2, today - 1], lv: 2 }],
    ['frac.mixed', 1, { step: 4, ago: 1, days: [today - 12, today - 8, today - 1], lv: 3, owned: true }],
    ['sci.break-move-drop', 0, { step: 1, ago: 1, days: [today - 1], lv: 1 }],
    ['ss.war-debt', 0, { step: 2, ago: 2, days: [today - 4, today - 2], lv: 2 }],
    ['ss.no-say', 1, { step: 1, ago: 6, days: [today - 6], lv: 1 }],
    ['word.boycott', 0, { step: 2, ago: 2, days: [today - 3, today - 2], lv: 2 }],
    ['word.repeal', 1, { step: 3, ago: 1, days: [today - 6, today - 3, today - 1], lv: 3 }],
    ['word.erode', 1, { step: 1, ago: 1, days: [today - 1], lv: 1 }],
    ['word.deposit', 2, { step: 3, ago: 2, days: [today - 5, today - 2], lv: 2 }],
  ];
  S.lanterns = {};
  for (const [id, spot, o] of plan) {
    if (!IDEAS[id]) continue;
    const room = ROOMS[IDEAS[id].room] ? IDEAS[id].room : 'workshop';
    const last = t - o.ago * DAY + 3600000;
    const l = kindle(id, last, { room, spot });
    Object.assign(l, { step: o.step, last, due: dayStart(dayOf(last) + GAPS[o.step]), days: o.days, lv: o.lv, owned: !!o.owned, tries: o.days.length, right: o.days.length });
    l.hist = o.days.map((d) => ({ t: dayStart(d) + 16 * 3600000, ok: 1, lv: o.lv }));
    S.lanterns[id] = l;
  }
  S.demo = true;
  save();
  return S;
}

// Tonight's episode is the first one this kid hasn't finished. The nightly pipeline will write this list
// from the next day's class scripts; until then it is written by hand.
export const EPISODES = [
  { id: 'ep-oil-night', who: 'kofi', place: 'the ferry', go: 'Go to the ferry', bell: 'And listen. That\'s the ferry bell. Kofi\'s lamp won\'t light, and the last boat is waiting.', still: 'The ferry bell is still ringing. Kofi is waiting on you.',
    // where the story stops tonight, and what the next night opens on
    next: { title: 'The crossing', tease: 'Kofi pours the tank and takes the ferry over. You said: [[hook]]. And somebody has seen the duck.' } },
  { id: 'ep-crossing', who: 'kofi', place: 'the ferry', go: 'Go to the ferry', bell: 'And that\'s the ferry bell again. Kofi is ready to cross, and he says he has wonderful news.', still: 'The ferry bell is still ringing. Kofi won\'t cross without you.',
    next: { title: 'Two pours and a crossing', tease: 'Kofi fills up from two jars and crosses on the fast side. You said: [[hook]]. Tomorrow you pour it and see.' } },
];
export function tonight() {
  if (RULES) return null;   // Ted's rules copy has no nightly episode
  const S = state();
  if (!S.seen['lesson:first-light']?.done) return null;
  // One episode a night, like a show: the next one waits for the next evening (section 15b: every night ends).
  const today = dayOf(now());
  if (EPISODES.some((e) => { const d = S.seen[`lesson:${e.id}`]; return d?.done && dayOf(d.t || 0) === today; })) return null;
  return EPISODES.find((e) => !S.seen[`lesson:${e.id}`]?.done) || null;
}

export function lastEpisode() { const S = state(); return [...EPISODES].reverse().find((e) => S.seen[`lesson:${e.id}`]?.done) || null; }

// An ordinary evening two weeks into January: a kid who has played most nights. Nine lights are due,
// six crafts are learned, and today's class was adding fractions with different denominators.
export function eveningHouse() {
  const S = state(), t = now(), today = dayOf(t);
  const plan = [
    ['frac.same-amount', { step: 3, ago: 4, days: [today - 11, today - 8, today - 4], lv: 3 }],
    ['frac.common-piece', { step: 2, ago: 2, days: [today - 3, today - 2], lv: 2 }],
    ['frac.about', { step: 2, ago: 1, days: [today - 2, today - 1], lv: 2 }],
    ['sci.break-move-drop', { step: 2, ago: 2, days: [today - 3, today - 2], lv: 2 }],
    ['ss.war-debt', { step: 3, ago: 4, days: [today - 9, today - 6, today - 4], lv: 2 }],
    ['ss.no-say', { step: 1, ago: 1, days: [today - 1], lv: 1 }],
    ['word.boycott', { step: 2, ago: 1, days: [today - 3, today - 1], lv: 2 }],
    ['word.repeal', { step: 1, ago: 1, days: [today - 1], lv: 1 }],
    ['word.erode', { step: 2, ago: 2, days: [today - 3, today - 2], lv: 2 }],
    ['word.deposit', { step: 3, ago: 2, days: [today - 8, today - 5, today - 2], lv: 2 }],
    ['page.moth-light', { step: 4, ago: 7, days: [today - 13, today - 12, today - 10, today - 7], lv: 3 }],
    ['page.firefly', { step: 3, ago: 2, days: [today - 9, today - 6, today - 2], lv: 2 }],
    ['craft.close-the-book', { step: 3, ago: 4, days: [today - 13, today - 9, today - 4], lv: 2 }],
  ];
  S.lanterns = {};
  const next = {};
  for (const [id, o] of plan) {
    if (!IDEAS[id]) continue;
    const room = ROOMS[IDEAS[id].room] ? IDEAS[id].room : 'workshop';
    const spot = (next[room] = (next[room] ?? -1) + 1) * 2 % ROOMS[room].spots.length;
    const last = t - o.ago * DAY + 3600000;
    const l = kindle(id, last, { room, spot });
    Object.assign(l, { born: dayStart(o.days[0]) + 17 * 3600000, step: o.step, last, due: dayStart(dayOf(last) + GAPS[o.step]), days: o.days, lv: o.lv, tries: o.days.length + 1, right: o.days.length });
    l.hist = o.days.map((d) => ({ t: dayStart(d) + 17 * 3600000, ok: 1, lv: o.lv }));
    S.lanterns[id] = l;
  }
  S.crafts = {};
  for (const c of ['close-the-book', 'the-palace', 'make-it-stick', 'same-story', 'picture-it-first', 'run-it']) S.crafts[c] = { step: 2, used: {}, own: 0 };
  S.seen = { 'lesson:first-light': { done: true, t: t - 13 * DAY } };
  S.mind = newMind();
  // eleven notches on the pole already, so tonight's is the twelfth
  S.nights = [13, 12, 11, 10, 9, 8, 6, 5, 4, 2, 1].map((d) => today - d).sort((x, y) => x - y); S.letters = []; S.guesses = []; S.pages = ['whistle', 'pole']; delete S.notched;
  S.evening = true; delete S.demo;
  save();
  return S;
}

export { stateOf };
