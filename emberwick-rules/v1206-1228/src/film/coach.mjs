// What happens around an answer a kid makes inside a lesson (Ted, 12/4).
//
// The rules:
//   - a checked answer is typed, spoken or built. It is judged whole, once.
//   - a miss is never answered with the answer. The hint is THE SAME STORY IN ANOTHER PLACE: an analogy.
//     To use it the kid has to match its parts to the problem, which is the thinking we want.
//   - a kid who can't use the hint is coached through following an analogy, a step at a time: match the
//     parts, hear the story's answer, say the same thing here. The help gets more exact; the choices never
//     get fewer. So the only way through is to do the matching.
//
// In a script:
//   EXPLAIN who | the question            - need: word|word => what to ask if this idea is missing
//   TYPE who | the question               - fill: Half a tank = [6]/12
//   MATCH who | the question              (only the lines below)
//   PREDICT who key=name | the question   - any: word|word     (a guess; never marked wrong)
//   and under any of the first three:
//     - hint: the same story // its second line         - map: story part = our part => a cue if it's missed
//     - more: tiles that don't belong / another         - story: The story's answer with [its parts] marked
//     - frame: The same answer here with [blanks]        - bank: wrong tiles / more
//     - then: what the mentor says when it's done

import { el } from '../core/stage.mjs';
import { sfx } from '../core/audio.mjs';
import { log, now, save, state } from '../core/save.mjs';
import { rich, plain } from '../content/kit.mjs';
import { GOLD } from './film.mjs';
import { card, closeCard, fillIn, words, tiles, lineIn, unheard, sawMiss, sawHit } from '../parts/make.mjs';
import { setTip } from '../parts/bulb.mjs';

export function read(b) {
  const o = { need: [], any: null, hint: null, map: [], more: [], story: null, frame: null, bank: [], then: null, fill: null, lead: null, good: null, walk: null, lines: [], put: null };
  for (const x of b.opts || []) {
    const m = x.text.match(/^(\w+):\s*(.*)$/); if (!m) continue;
    const [, k, v] = m;
    if (k === 'need') o.need.push({ terms: v.split('|').map((s) => s.trim()), ask: x.reply });
    else if (k === 'any') o.any = v.split('|').map((s) => s.trim());
    else if (k === 'map') { const i = v.indexOf(' = '); o.map.push([v.slice(0, i).trim(), v.slice(i + 3).trim(), x.reply]); }
    else if (k === 'more' || k === 'bank') o[k].push(...v.split(/\s+\/\s+/));
    else if (k === 'line') o.lines.push(v);
    else o[k] = v;
  }
  return o;
}
const storyBox = (o) => (o.hint ? `<b>The same story</b>${rich(o.hint.replace(/\s*\/\/\s*/g, ' '))}` : null);
const reward = (L, gain) => { const h = L.film.hand; if (!gain || !h || h.up < 0.05) return; h.flare = 0.5; L.tw(h, { power: Math.min(1, h.power + gain) }, 0.8, 'out'); L.film.sparks.burst(h.x, h.pos(L.film.t).ringY + 150, 20, GOLD); sfx.relight?.(); };
const done = async (L, who, b, o, ok, how) => {
  L.vars.ok = ok; log('answer', { lesson: L.id, beat: b.line, kind: b.key.toLowerCase(), ok: ok ? 1 : 0, how });
  if (ok) reward(L, b.a.gain);
  setTip(null, { engine: true });
  if (o.then) await L.say(who, o.then, { pose: ok ? b.a.yes : b.a.after });
};
async function tellHint(L, who, o, b) {
  // the light bulb, by itself: a story has arrived, and what to do with a story is match its parts
  setTip({ text: 'A story just arrived. The answer is not inside it. A same story helps when you match its parts to your problem.', check: null, line: null,
    ways: [{ id: 'same', now: o.map.length ? `Start with "${plain(o.map[0][0])}". What in our problem does the same job? Then do the next part.` : 'Take the first thing in the story. What in our problem does the same job? Then do the next part.' }] }, { engine: true });
  await L.say(who, o.lead || 'Not yet. Here is the same story, in another place.', { pose: b.a.no });
  for (const part of o.hint.split(/\s*\/\/\s*/)) await L.say(who, part);
}

// ---------- following an analogy, a step at a time ----------
export async function coach(L, who, o, { answer = true } = {}) {
  const S = L.S, first = !S.seen.coach; S.seen.coach = { t: now() }; save();
  await L.say(who, first ? 'A same story only helps when you match its parts to your problem. Let\'s do it together, one step at a time.' : 'Let\'s match the parts, one step at a time.');
  const story = storyBox(o);
  if (o.map.length) for (let n = 0; ; n++) {
    L.capHide();
    const w = tiles(o.map.map(([a, c]) => `${a}  is like  [${c}]`), o.more, n + 1);
    const r = await card(L, { ask: 'Match each part of the story to the part of our problem that does the same job.', story, widget: w, button: 'That\'s my matching' });
    const right = w.right(), bad = w.firstWrong(); w.mark(r.ok);
    log('match', { lesson: L.id, ok: r.ok ? 1 : 0, n });
    if (r.ok) { sfx.line?.(); sawHit(); await L.wait(0.7); closeCard(L, w); break; }
    sfx.dim?.(); sawMiss(r.ms); closeCard(L, w);
    await L.say(who, `${right} of ${w.n} match. ` + (o.map[bad][2] || `Look at "${plain(o.map[bad][0])}". What does that same job in our problem?`));
  }
  if (answer && o.frame && o.story) {
    await L.say(who, 'Now hear the answer in the story. ' + o.story.replace(/[[\]]/g, ''));
    const told = `${story}<p>${rich(o.story.replace(/\[([^\]]+)\]/g, '<u>$1</u>'))}</p>`;
    for (let n = 0; ; n++) {
      L.capHide();
      const w = tiles([o.frame], o.bank, n + 11);
      const r = await card(L, { ask: 'Now say the same thing about our problem. Swap each underlined part for its match.', story: told, widget: w, button: 'That\'s my answer' });
      w.mark(r.ok); log('build', { lesson: L.id, ok: r.ok ? 1 : 0, n });
      if (r.ok) { sfx.line?.(); sawHit(); await L.wait(0.8); closeCard(L, w); break; }
      sfx.dim?.(); sawMiss(r.ms); closeCard(L, w);
      await L.say(who, 'Not yet. Read the story\'s answer again, and swap each underlined part for its match.');
    }
  }
}

// ---------- EXPLAIN: say why, in your own words ----------
export async function explain(L, b) {
  const who = b.pos[0] || L.mentor, o = read(b), q = L.sub(b.text);
  if (L.fast) { L.vars.ok = true; return; }
  const groups = o.need.map((n) => n.terms); let good = o.good || groups.map((g) => g[0]).join(' ');
  while (good.length < (b.a.min ?? 2) + 4) good += ' and so on';      // the playtest robot's answer has to be long enough to count
  let text = '';
  const attempt = async (x = {}) => {
    L.capHide();
    const w = words({ value: x.keep ? text + ' ' : '', min: b.a.min ?? 2 });
    const r = await card(L, { ask: x.ask || q, sub: x.sub, story: x.story, widget: w, good, button: 'That\'s my answer', place: b.pos.includes('low') ? 'low' : 'top' });
    closeCard(L, w); text = r.resp; r.miss = unheard(text, groups); if (r.miss.length) sawMiss(r.ms); else sawHit();
    return r;
  };
  if (b.text) await L.say(who, b.text, { keep: true, pose: b.a.pose });
  let r = await attempt();
  // half an answer gets asked for the other half, the way a tutor would. That is not a miss yet.
  const gap = o.need.find((n) => r.miss.includes(n.terms));
  if (r.miss.length && r.miss.length < groups.length && gap?.ask) {
    await L.say(who, gap.ask, { keep: true });
    r = await attempt({ ask: gap.ask, sub: 'Add to what you said.', keep: true });
  }
  log('text', { lesson: L.id, beat: b.line, sealed: text });
  if (!r.miss.length) { sfx.line?.(); return done(L, who, b, o, true, 'first'); }
  sfx.dim?.();
  if (!o.hint) return done(L, who, b, o, false, 'told');
  await tellHint(L, who, o, b);
  r = await attempt({ story: storyBox(o) });
  if (!r.miss.length) { sfx.line?.(); return done(L, who, b, o, false, 'hint'); }
  sfx.dim?.();
  await coach(L, who, o);
  return done(L, who, b, o, false, 'coached');
}

// ---------- THINK: a question to reason about (Ted's rules copy) ----------
// Ted, 12/6: free words are never required, and he's talking out loud. The box is there if he wants to write; Next
// always goes on. What he writes is kept with the rule (S.ruleNotes), so his own versions are there when he comes back.
export async function think(L, b) {
  const who = b.pos[0] || L.mentor, q = L.sub(b.text);
  if (L.fast) return;
  await L.say(who, q, { keep: true, pose: b.a.pose });
  L.capHide();
  const ta = el('textarea', { class: 'mwords', placeholder: 'Say it out loud, or write it here', 'aria-label': 'your thinking', spellcheck: 'false', rows: 3 });
  const w = { onchange: null };
  ta.addEventListener('input', () => w.onchange?.());
  Object.assign(w, { el: el('div', { class: 'mtext' }, ta), get: () => ({ text: ta.value.trim() }), ok: () => true, focus() {}, lock() { ta.readOnly = true; }, mark() {}, fill() {}, dispose() {} });
  const pending = card(L, { ask: q, widget: w, button: 'Next', place: 'top' });
  w.onchange?.();
  const r = await pending;
  closeCard(L, w);
  const text = r.resp.text;
  if (text) {
    log('text', { lesson: L.id, beat: b.line, key: b.a.key || 'think', sealed: text });
    const S = state(), idea = L.vars.idea;
    if (idea) { ((S.ruleNotes ||= {})[idea] ||= []).push({ t: now(), key: b.a.key || 'think', q, text }); save(); }
  }
}

// ---------- TYPE: numbers into blanks ----------
export async function typeIt(L, b, { check = null } = {}) {
  const who = b.pos[0] || L.mentor, o = read(b), q = L.sub(b.text);
  if (L.fast) { L.vars.ok = true; return; }
  const place = b.pos.includes('low') ? 'low' : 'top';
  let story = null;
  const attempt = async () => {
    L.capHide();
    const w = fillIn(o.fill, check);
    const r = await card(L, { ask: q, story, widget: w, place });
    w.mark(r.ok); if (r.ok) { sawHit(); sfx.line?.(); await L.wait(0.6); } else { sawMiss(r.ms); sfx.dim?.(); await L.wait(0.5); }
    closeCard(L, w); L.vars.typed = r.resp; return r.ok;
  };
  if (b.text && !b.pos.includes('quiet')) await L.say(who, b.text, { keep: true, pose: b.a.pose });
  if (await attempt()) return done(L, who, b, o, true, 'first');
  if (o.hint) { await tellHint(L, who, o, b); story = storyBox(o); }
  else await L.say(who, 'Not yet. Look again, and count.', { pose: b.a.no });
  if (await attempt()) return done(L, who, b, o, false, 'hint');
  if (o.map.length) await coach(L, who, o, { answer: false });
  for (let n = 0; ; n++) {
    if (n || !o.map.length) await L.say(who, o.walk || (o.hint ? 'Not yet. Use the story: do here what the story does there.' : 'Not yet. Count again.'));
    if (await attempt()) break;
  }
  return done(L, who, b, o, false, 'coached');
}

// ---------- BUILD and LINE: a sentence built from tiles; fractions placed on a number line ----------
//   BUILD who | the question      - line: A sentence with [tiles] in it   (one or more)   - bank: wrong / more
//   LINE who ticks=4 cut | the question      - put: 3/4 1/3
//   under either:  - hint: the same story   - walk: a plainer line after two misses   - then: said when it's done
async function madeIt(L, b, mk, button, where = null) {
  const who = b.pos[0] || L.mentor, o = read(b), q = L.sub(b.text);
  if (L.fast) { L.vars.ok = true; return; }
  const place = where || (b.pos.includes('low') ? 'low' : 'top');
  let story = null, n = 0;
  const attempt = async () => {
    L.capHide();
    const w = mk(o, n++);
    const r = await card(L, { ask: q, story, widget: w, place, button });
    w.mark(r.ok); log(b.key.toLowerCase(), { lesson: L.id, beat: b.line, ok: r.ok ? 1 : 0, n });
    if (r.ok) { sawHit(); sfx.line?.(); await L.wait(0.8); } else { sawMiss(r.ms); sfx.dim?.(); await L.wait(0.6); }
    closeCard(L, w); return r.ok;
  };
  if (b.text && !b.pos.includes('quiet')) await L.say(who, b.text, { keep: true, pose: b.a.pose });
  if (await attempt()) return done(L, who, b, o, true, 'first');
  if (o.hint) { await tellHint(L, who, o, b); story = storyBox(o); }
  else await L.say(who, o.walk || 'Not yet. Look again.', { pose: b.a.no });
  if (await attempt()) return done(L, who, b, o, false, 'hint');
  for (;;) {
    await L.say(who, o.walk || 'Not yet. Use the story: do here what the story does there.', { pose: b.a.no });
    if (await attempt()) break;
  }
  return done(L, who, b, o, false, 'coached');
}
export const buildIt = (L, b) => madeIt(L, b, (o, n) => tiles(o.lines.length ? o.lines : [o.frame], o.bank, n + 5), 'That\'s my sentence');
export const lineIt = (L, b) => madeIt(L, b, (o) => lineIn(String(o.put).trim().split(/\s+/).map((f) => { const [n, d] = f.split('/').map(Number); return { n, d }; }), { ticks: b.a.ticks || 0, cut: b.pos.includes('cut') }), 'That\'s my mark');

// ---------- MODEL and PLAY: the causal model's lamp board (film/illus/model.mjs) ----------
//   MODEL who m [threads] | the question     - lit: a / b   - bright: a dragon   - dark: a cat   - explain: all   - count: 1
//                                             - order: a > b > c   - good: / bad: (the robot)   - hint:   - walk:   - then:
//   PLAY who m taps=4 | what to try          free play: nothing is marked, but the button waits for that many taps
const boardMode = (b) => (b.pos.includes('threads') ? 'threads' : 'lamps');
export const modelIt = (L, b) => madeIt(L, b, (o) => L.illus.modelWidget(b.pos[1], o, boardMode(b)), 'That\'s my model', 'low');
export async function playIt(L, b) {
  const who = b.pos[0] || L.mentor;
  if (L.fast || !L.illus?.modelWidget) return;
  if (b.text) await L.say(who, b.text, { keep: true, pose: b.a.pose });
  L.capHide();
  const w = L.illus.modelWidget(b.pos[1], { taps: b.a.taps ?? 3 }, boardMode(b));
  w.ok = () => true;
  await card(L, { ask: L.sub(b.text), sub: 'Try things. Nobody marks this.', widget: w, place: 'low', button: 'I tried it' });
  log('play', { lesson: L.id, beat: b.line });
  closeCard(L, w);
}

// ---------- MATCH: a same story, matched part to part (how to follow an analogy, taught out loud) ----------
export async function matchIt(L, b) {
  const who = b.pos[0] || L.mentor, o = read(b), q = L.sub(b.text);
  if (L.fast) { L.vars.ok = true; return; }
  if (b.text) await L.say(who, b.text, { keep: true, pose: b.a.pose });
  let ok = true;
  for (let n = 0; ; n++) {
    L.capHide();
    const w = tiles(o.map.map(([a, c]) => `${a}  is like  [${c}]`), o.more, n + 3);
    const r = await card(L, { ask: q, story: storyBox(o), widget: w, button: 'That\'s my matching' });
    const right = w.right(), bad = w.firstWrong(); w.mark(r.ok);
    log('match', { lesson: L.id, beat: b.line, ok: r.ok ? 1 : 0, n });
    if (r.ok) { sfx.line?.(); sawHit(); await L.wait(0.8); closeCard(L, w); break; }
    ok = false; sfx.dim?.(); sawMiss(r.ms); closeCard(L, w);
    await L.say(who, `${right} of ${w.n} match. ` + (o.map[bad][2] || `Look at "${plain(o.map[bad][0])}". What does that same job in our problem?`));
  }
  return done(L, who, b, o, ok, ok ? 'first' : 'retry');
}

// ---------- PREDICT: a guess in the kid's own words. It is kept and said back; it is never marked wrong. ----------
export async function predict(L, b) {
  const who = b.pos[0] || L.mentor, o = read(b), q = L.sub(b.text), key = b.a.key || 'guess';
  if (L.fast) { L.vars[key] = L.vars[key] || 'a guess'; return null; }
  if (b.text) await L.say(who, b.text, { keep: true, pose: b.a.pose });
  let text = '';
  for (let n = 0; n < 2; n++) {
    L.capHide();
    const fw = o.fill ? fillIn(o.fill) : words({ value: n ? text + ' ' : '', min: 3 });
    const r = await card(L, { ask: n ? 'Say a little more. A guess you can change is worth more than no guess.' : q, sub: o.fill ? 'A first try. Nobody marks it.' : 'A guess. Nobody marks it.', place: b.pos.includes('low') ? 'low' : 'top', widget: fw, button: 'That\'s my guess', good: o.good || (o.any ? o.any[0] : 'my guess') });
    closeCard(L, fw);
    if (o.fill) { L.vars.typed = r.resp; L.vars[key + 'ok'] = r.ok; text = r.resp.length === 2 ? `{${r.resp[0]}/${r.resp[1] || 1}}` : r.resp.join(', '); break; }
    text = r.resp;
    if (!o.any || o.any.some((t) => unheard(text, [[t]]).length === 0) || text.split(/\s+/).length >= 4) break;
  }
  text = text.replace(/\s+/g, ' ').trim().slice(0, 110);
  L.vars[key] = text;
  log('guess', { lesson: L.id, key, typed: 1 });
  if (o.then) await L.say(who, L.sub(o.then));
  return text;
}

// ---------- SAYIT: close the book and say it. The page checks what was said against its key ideas. ----------
// points: [{ text, keys: [[term, term], [term]] }]   every group of a point must be heard for the point to count
export async function sayIt(L, idea, { bar, closeBook, openBook, showPoints, who }) {
  const n = idea.points.length, got = idea.points.map(() => false), h = L.film.hand;
  let firstK = 0;
  for (let round = 0; ; round++) {
    setTip({ text: 'The book is shut. This is the part that makes a page stay: pulling it back out of your own memory.', check: null, line: null,
      ways: [{ id: 'close', now: round ? 'Say the part you missed. Think of where it sat on the page and what came just before it.' : 'Say the two or three things that mattered, in order: how the rock starts, what happens to it, how it ends up. Guess if you are not sure. A guess still helps.' }] }, { engine: true });
    await closeBook(round);
    L.capHide(); bar(round ? 'Say the part you missed. No peeking.' : 'Say what the page said. No peeking.');
    const w = words({ min: 6, placeholder: 'What did the page say?' });
    const r = await card(L, { ask: round ? 'Close the book and say the part you missed.' : 'Close the book and say it. What did the page say?', sub: round ? null : 'Say everything you remember. More is better.', widget: w, button: 'I said it', good: idea.say });
    closeCard(L, w);
    const before = got.filter(Boolean).length;
    idea.points.forEach((p, i) => { if (!got[i] && unheard(r.resp, idea.keys?.[i] || [[p.toLowerCase()]]).length === 0) got[i] = true; });
    const k = got.filter(Boolean).length;
    if (k > before) sawHit(); else sawMiss(r.ms);
    if (round === 0) firstK = k;
    log('sayit', { idea: idea.id, lesson: L.id, round, got: k, of: n }); log('text', { idea: idea.id, lesson: L.id, sealed: r.resp });
    await openBook();
    bar(null);
    await showPoints(got);
    if (k > before) { sfx.relight?.(); L.film.sparks.burst(h.x, h.pos(L.film.t).ringY + 150, 12 + 10 * (k - before), GOLD); h.flare = 0.4; }
    await L.tw(h, { power: Math.max(h.power, 0.08 + (round ? 0.55 : 0.92) * k / n) }, 0.7, 'out');
    if (k === n) setTip(null, { engine: true });
    if (k === n) { await L.say(who, round ? 'All of it. The part you had to go back for is the part that will stay.' : 'All of it, with the book shut. That page is yours.'); break; }
    await L.say(who, k === 0 ? 'The page heard none of it yet. That is what a first try is for. Read it once more, then close it and say it.' : `The page heard ${k} of ${n}. Read the ${n - k === 1 ? 'one' : 'ones'} it marked. Then close the book and say ${n - k === 1 ? 'it' : 'them'}.`);
  }
  return firstK;
}
