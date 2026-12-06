// The reading coach (Ted, 12/5; LEARNING-DESIGN.md section 31; research in reports/Reading strategies for fifth graders.md).
//
// What a kid should be doing in their head while they read something on their own, coached on every reading in
// the game, all year, until the moves are habits. Three things make it more than a lesson watched once:
//
//   1. Every reading runs the routine. Before: set the bar, look it over, turn a heading into a question.
//      During: one stop a part, on a move the schedule picks. After: close the book, answer, open and fix.
//   2. The help FADES, move by move (RD().m[move].stage). 0 named: the coach names the move and the kid does it.
//      1 asked: the coach only asks "What do you do here?" and the kid names the move, then does it.
//      2 quiet: nothing is said. After the part a check shows whether the move was done, and the kid is told
//      nobody reminded them. Two good uses in a row move a move up a stage. A miss when quiet moves it down.
//      The light bulb names a reading move only at stage 0: a reminder that is always there is a crutch.
//   3. The moves are mixed. The schedule picks the move used least lately that fits the part, so the kid has to
//      tell the situations apart: the end of a part, a fact with a reason, a word that matters, a line that
//      does not fit.
//
// Answers are typed, spoken or built, never picked. A miss gets the same story in another place (an analogy),
// then a plainer line and the sentence built from tiles.
import { el } from '../core/stage.mjs';
import { sfx } from '../core/audio.mjs';
import { state, save, log, now } from '../core/save.mjs';
import { rich } from '../content/kit.mjs';
import { setLive } from '../core/robot.mjs';
import { card, closeCard, words, tiles, unheard, hears, sawMiss, sawHit } from '../parts/make.mjs';
import { setTip } from '../parts/bulb.mjs';
import { ARTICLES, MOVES, DURING, NIGHTS } from '../content/articles.mjs';
import { IDEAS } from '../content/index.mjs';
import { ILLUS } from './illus/index.mjs';
import { drawIdea } from './illus/idea.mjs';
import { GOLD } from './film.mjs';

const CROP = [480, 0, 640, 900];                 // an article's paintings keep their subject in the middle third
const DAY = 86400000;

// ---------- what the save keeps about reading ----------
export const RD = () => { const S = state(); return (S.read ||= { m: {}, arts: {}, due: [], n: 0, ut: null }); };
export const mrec = (id) => (RD().m[id] ||= { n: 0, row: 0, stage: 0, last: 0, taught: 0 });
const arec = (id) => (RD().arts[id] ||= { reads: 0, first: [], qs: [], words: [] });
export function taught(ids) { for (const id of ids) if (MOVES[id]) mrec(id).taught = 1; save(); }
function mark(id, ok) {
  const r = mrec(id), D = RD(); r.n++; r.last = ++D.n;
  if (!r.taught) { log('read', { move: id, ok: ok ? 1 : 0, stage: 0, untaught: 1 }); save(); return; }      // a move's help only fades once its lesson has been done
  if (ok) { r.row = Math.max(0, r.row) + 1; if (r.row >= 2 && r.stage < 2) { r.stage++; r.row = 0; } }
  else { r.row = Math.min(0, r.row) - 1; if (r.stage === 2 || r.row <= -2) { r.stage = Math.max(0, r.stage - 1); r.row = 0; } }
  log('read', { move: id, ok: ok ? 1 : 0, stage: r.stage }); save();
}

// how the coach says each move when it has to be explained: the cue, then the move
const SAY = {
  bar: { names: ['closed', 'shut', 'without looking', 'answer', 'question'], tell: 'Before you read, set the bar: you have read it when you can answer it with the book closed. Getting to the last line is not the bar.' },
  look: { names: ['look it over', 'look over', 'title', 'heading', 'bold'], tell: 'Before the first line, look it over: the title, the headings, the bold words. Ten seconds, and you know where the article is going.' },
  ask: { names: ['question', 'ask', 'how', 'why'], tell: 'When you see a heading, turn it into a question. Then you are reading to find something out.' },
  gist: { names: ['gist', 'one sentence', 'most important', 'main', 'sum', 'what it was about', 'what it is about', 'about'], tell: 'At the end of a part, gist it: who or what it was about, and the most important thing about it, in one sentence. A gist is about the whole part. It is not a why.' },
  shape: { names: ['shape', 'built', 'cause', 'compare', 'problem'], tell: 'When you can see how an article is built, find the shape: cause and effect, a comparison, or a problem and its fix. The shape tells you where each new fact goes.' },
  bubble: { names: ['bubble', 'concept', 'fourth way', 'bring it up', 'bring up'], tell: 'When a part is about one thing and keeps adding to it, build a concept bubble: bring that one thing up as a concept, and say each new thing about it while you stay on the bubble.' },
  movie: { names: ['movie', 'picture', 'see it', 'imagine', 'mind\'s eye'], tell: 'When the words describe something you could see, make the movie of it. It only works for things you could see.' },
  sense: { names: ['make sense', 'sense', 'reread', 'find the spot', 'read on', 'again', 'fit'], tell: 'When a line does not fit, do not push on. Ask: does this make sense? Find the spot, reread just that, think what you already know, then read on. A line that does not fit is not a new word.' },
  why: { names: ['why', 'because', 'reason'], tell: 'When a key fact has a reason behind it, stop and say why, starting with "because". A why is about one fact. It is not the gist of the part.' },
  word: { names: ['key word', 'stop or go', 'guess', 'explanation', 'new word', 'jot', 'key'], tell: 'At a word you do not know, ask one thing: is it a key word? A key word is in the title, a heading, in bold, or said again and again. If it is not, guess and keep reading. If it is, find the text\'s own explanation and jot the word down.' },
  tq: { names: ['question', 'teacher', 'ask'], tell: 'When you have just read something a teacher would ask about, make the question yourself, starting with how or why, and save it for when the book is closed.' },
  close: { names: ['close', 'shut', 'answer', 'question', 'cover', 'without looking'], tell: 'After the last line, close the book and answer your questions. Then open it and fix what you missed. Reading it again is not the move.' },
  tell: { names: ['whole', 'say it', 'few sentences', 'retell', 'tell'], tell: 'When your answers are checked, say the whole thing out loud in a few sentences.' },
  stick: { names: ['stick', 'own words', 'cover', 'word'], tell: 'After reading, make a jotted word stick: say what it means in your own words, then cover it and say it again.' },
  back: { names: ['come back', 'tomorrow', 'again', 'before i look', 'later'], tell: 'Tomorrow, and next week, come back to it: answer before you look.' },
};
const NOW = {       // the light bulb's "right now" line for a move, at stage 0 only
  gist: 'You are at the end of a part. Say who or what it was about and the most important thing, in one sentence.',
  why: 'One line here has a reason behind it. Stop on it and say why, starting with "because".',
  word: 'There are words here that may be new. Only a key word is worth stopping for: one in a heading, in bold, or said again and again.',
  sense: 'One line here seems not to fit. Find the spot, reread just that, think what you already know, then read on.',
  bubble: 'This part is about one thing. Bring it up as a concept bubble, and add each thing the text says about it.',
  movie: 'These words describe something you could see. Make the movie of it.',
  shape: 'Look at how the whole article is built: cause and effect, a comparison, or a problem and its fix.',
  tq: 'Something here is what a teacher would ask about. Write the question yourself, with how or why.',
  close: 'The reading is done. Close the book, answer your questions, then open it and fix what you missed.',
  bar: 'You have read it when you can answer it with the book closed.', look: 'Title, headings, bold words. Ten seconds.', ask: 'Turn a heading into a question.',
};
const tip = (L, id, stage) => { if (L.nested || /^read-\d/.test(L.id)) return;       // a chapter lesson is already teaching the move
  setTip(stage === 0 && NOW[id] ? { text: NOW[id], check: null, line: null, ways: [{ id, now: NOW[id] }] } : null, { engine: true }); setTip(null); };
const reward = (L, gain = 0.12) => { const h = L.film.hand; if (!h || h.up < 0.05) return; h.flare = 0.4; L.tw(h, { power: Math.min(1, h.power + gain) }, 0.7, 'out'); L.film.sparks.burst(h.x, h.pos(L.film.t).ringY + 150, 16, GOLD); sfx.relight?.(); };

// ---------- the page ----------
const strip = (h) => String(h).replace(/<[^>]+>/g, '');
const flat = (t) => strip(t).toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
const esc = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export const sentences = (html) => String(html).split(/(?<=[.?!]["”)]?)\s+(?=["“(]?[A-Z])/);
function partHTML(part, { mark = null, hi = [] } = {}) {
  const want = mark ? sentences(mark).map(flat) : [];
  return sentences(part.text).map((s, k) => {
    let h = s;
    for (const w of hi) { const b = new RegExp(`<b>(${esc(w)})</b>`, 'i'); h = b.test(h) ? h.replace(b, '<b class="nw">$1</b>') : h.replace(new RegExp(`(^|[^\\w>])(${esc(w)})(?![\\w<])`, 'i'), '$1<u class="nw">$2</u>'); }
    return `<span class="s${want.includes(flat(s)) ? ' hi' : ''}" data-k="${k}">${h}</span>`;
  }).join(' ');
}
// an article, or a short page of the field book read as an article with one part
export function asArticle(x) {
  if (!x) return null;
  if (x.parts) return x;
  const c = x.coach || {};
  return { id: x.id, title: x.page.title, short: true, shape: c.shape || 'cause', bold: c.bold || [], idea: x,
    parts: [{ h: x.page.title, art: x.page.art, crop: ILLUS[x.page.illus]?.crop || [960, 0, 640, 900], text: x.page.lines.join(' '), see: true, ...c, q: null }], qs: c.qs || [] };
}
const byId = (id) => asArticle(ARTICLES[id] || IDEAS[id]);
const findArt = (L, id) => byId(id) || L.read?.art;
const anyTaught = () => Object.keys(MOVES).some((id) => mrec(id).taught);
// a page of the field book is coached once the reading chapter has been started
export const coached = (idea) => !!idea?.coach && anyTaught();
function show(L, i, opts = {}) {
  const art = L.read.art, p = art.parts[i]; L.read.i = i;
  L.leftPage([
    art.short ? null : el('div', { class: 'akick', text: `${art.title} · part ${i + 1} of ${art.parts.length}` }),
    el('h3', { text: p.h }),
    opts.cover ? el('div', { class: 'acover', html: opts.cover === true ? 'This part is covered.' : opts.cover }) : el('p', { class: 'atext' + (opts.tap ? ' tap' : ''), html: partHTML(p, opts) }),
    notebook(L),
  ], 'article' + (p.text.length > 430 ? ' long' : ''));
  L.rightArt(p.art, p.crop || CROP);
}
function front(L, sweep = false) {
  const art = L.read.art; let k = 0; const st = () => `--k:${k++}`;
  L.leftPage([
    el('div', { class: 'akick', text: art.by || 'A page to read on your own' }), el('h3', { class: 'atitle', text: art.title, style: st() }),
    art.short ? null : el('ol', { class: 'aheads' }, art.parts.map((p) => el('li', { text: p.h, style: st() }))),
    art.bold?.length ? el('div', { class: 'abold' }, el('span', { text: 'Words in bold:' }), art.bold.map((w) => el('b', { text: w, style: st() }))) : null,
    notebook(L),
  ], 'article front' + (sweep ? ' sweep' : ''));
  L.rightArt(art.parts[0].art, art.parts[0].crop || CROP);
}
// The notebook lies beside every reading: a question or a word can be saved at any time, asked or not. Using it
// without being asked is the habit the whole chapter is for, so it is counted (RD().m.tq / .word, "own": 1).
function notebook(L) {
  const A = arec(L.read.art.id), box = el('div', { class: 'anote' });
  const draw = () => { box.innerHTML = ''; box.append(el('span', { text: 'My notebook' }),
    el('button', { type: 'button', text: `＋ a question${A.qs.length ? ' · ' + A.qs.length : ''}`, onclick: () => jot(L, 'q', draw) }),
    el('button', { type: 'button', text: `＋ a word${A.words.length ? ' · ' + A.words.length : ''}`, onclick: () => jot(L, 'w', draw) })); };
  draw(); return box;
}
let jotting = false;
async function jot(L, kind, redraw) {
  if (jotting || L.read.busy) return; jotting = true; sfx.tap();
  const A = arec(L.read.art.id), w = words({ min: kind === 'q' ? 8 : 2, placeholder: kind === 'q' ? 'A question to answer when the book is closed…' : 'The word, and what you think it means…' });
  const r = await card(L, { ask: kind === 'q' ? 'A question for the notebook' : 'A word for the notebook', sub: kind === 'q' ? 'Start with how or why.' : 'Jot it down and keep reading. You will come back to it after.', widget: w, button: 'Save it', place: 'page' });
  closeCard(L, w); jotting = false;
  if (kind === 'q') { A.qs.push({ q: r.resp.slice(0, 160), part: L.read.i ?? 0, own: 1 }); L.read.ownQ = (L.read.ownQ || 0) + 1; } else { A.words.push({ w: r.resp.slice(0, 80), own: 1 }); L.read.ownW = (L.read.ownW || 0) + 1; }
  log('read', { jot: kind, own: 1 }); save(); redraw(); L.read.resume?.();
}

// ---------- answers ----------
// One typed answer with the ladder under it: the same story in another place, then a plainer line and tiles.
async function typed(L, who, { ask, sub = null, keys = [], good, min = 10, hint = null, walk = null, frame = null, bank = [], max = 0, place = 'page', check = null }) {
  let text = '', story = null;
  const attempt = async (x = {}) => {
    L.capHide();
    const w = words({ value: x.keep ? text + ' ' : '', min });
    const r = await card(L, { ask: x.ask || ask, sub: x.sub ?? sub, story, widget: w, good, button: 'That\'s my answer', place });
    closeCard(L, w); text = r.resp; r.miss = check ? (check(text) ? [] : [1]) : unheard(text, keys); return r;
  };
  L.read.busy = true;
  let r = await attempt();
  if (max && !r.miss.length && text.split(/\s+/).length > max) { await L.say(who, 'All of that is in there. Now squeeze it into one sentence.'); r = await attempt({ sub: 'One sentence.' }); }
  log('text', { lesson: L.id, sealed: text });
  const out = (ok, how) => { L.read.busy = false; return { ok, text, how }; };
  if (!r.miss.length) { sawHit(); sfx.line?.(); return out(true, 'first'); }
  sawMiss(r.ms); sfx.dim?.();
  if (hint) {
    await L.say(who, 'Not yet. Here is the same story, in another place.'); await L.say(who, hint);
    story = `<b>The same story</b>${rich(hint)}`; r = await attempt();
    if (!r.miss.length) { sawHit(); sfx.line?.(); return out(false, 'hint'); }
    sawMiss(r.ms); sfx.dim?.();
  }
  if (walk) await L.say(who, walk);
  if (frame) for (let n = 0; ; n++) {
    L.capHide();
    const w = tiles([frame], bank, n + 7), rr = await card(L, { ask: 'Build it from the pieces.', story, widget: w, button: 'That\'s my sentence', place });
    w.mark(rr.ok);
    if (rr.ok) { sfx.line?.(); sawHit(); await L.wait(0.7); closeCard(L, w); break; }
    sfx.dim?.(); sawMiss(rr.ms); await L.wait(0.5); closeCard(L, w);
    await L.say(who, walk || 'Not yet. Look at the part again, and try the pieces another way.');
  }
  return out(false, 'coached');
}
// a sentence built from tiles, asked until it is right (a plainer line after a miss)
async function built(L, who, { ask, lines, bank = [], walk = null, hint = null, place = 'page' }) {
  let first = true, story = null;
  L.read.busy = true;
  for (let n = 0; ; n++) {
    L.capHide();
    const w = tiles(lines, bank, n + 3), r = await card(L, { ask, story, widget: w, button: 'That\'s my sentence', place });
    w.mark(r.ok);
    if (r.ok) { sfx.line?.(); sawHit(); await L.wait(0.7); closeCard(L, w); break; }
    first = false; sfx.dim?.(); sawMiss(r.ms); await L.wait(0.5); closeCard(L, w);
    if (n === 0 && hint) { await L.say(who, 'Not yet. Here is the same story, in another place.'); await L.say(who, hint); story = `<b>The same story</b>${rich(hint)}`; }
    else await L.say(who, walk || 'Not yet. Read the pieces again.');
  }
  L.read.busy = false; return first;
}
// turn a good sentence into a frame: the first word of each idea that has to be heard becomes a tile
function frameOf(good, keys) {
  let out = good, n = 0;
  for (const g of keys) for (const term of g) {
    const hidden = out.replace(/\[[^\]]*\]/g, (s) => '\u0000'.repeat(s.length)), m = new RegExp(`\\b${esc(term)}[a-z']*`, 'i').exec(hidden);
    if (m) { out = out.slice(0, m.index) + '[' + out.slice(m.index, m.index + m[0].length) + ']' + out.slice(m.index + m[0].length); n++; break; }
  }
  return n ? out : null;
}
const others = (art, i, pick) => art.parts.filter((_, k) => k !== i).map(pick).filter(Boolean).slice(0, 3);

// "What do you do here?" The situation is on the page; the kid names the move or says what they would do.
// A miss gets the explanation: the cue, the move, and what it is not.
const dot = (t) => (/[.?!]$/.test(t) ? t : t + '.');
export async function whatDo(L, who, id, cue = null, { part = null } = {}) {
  if (L.fast) return true;
  if (part != null && L.read) { await L.openBook({}); show(L, part, cueMarks(L.read.art, part, id)); }
  L.capHide(); L.read && (L.read.busy = true);
  const line = cue || `Here: ${MOVES[id].cue.replace(/^I /, 'you ').replace(/\bI\b/g, 'you').replace(/\bmy\b/g, 'your')}.`;
  await L.say(who, line + ' What do you do here?', { keep: true });
  const w = words({ min: 3, placeholder: 'The name of the move, or what you would do…' });
  const r = await card(L, { ask: 'What do you do here?', sub: line, widget: w, good: MOVES[id].name, button: 'That\'s what I do', place: L.read ? 'page' : 'top' });
  closeCard(L, w); L.read && (L.read.busy = false);
  const ok = SAY[id].names.some((t) => hears(r.resp, t));
  log('whatdo', { lesson: L.id, move: id, ok: ok ? 1 : 0 });
  if (ok) { sawHit(); sfx.line?.(); await L.say(who, `Yes. ${dot(MOVES[id].name)}`); }
  else { sawMiss(r.ms); sfx.dim?.(); await L.say(who, MOVES[id].name.endsWith('?') ? `The move here is to ask: ${MOVES[id].name}` : `The move here is ${MOVES[id].name}.`); await L.say(who, SAY[id].tell); }
  return ok;
}
// what is lit on the page to show the situation (stage 0 and 1 only; quiet shows nothing)
function cueMarks(art, i, id) {
  const p = art.parts[i];
  if (id === 'why') return { mark: p.why?.fact };
  if (id === 'sense') return { mark: p.stop?.line };
  if (id === 'word') return { hi: [p.key?.w, p.pass?.w].filter(Boolean) };
  return {};
}

// ---------- the moves, each done on one part ----------
const ideaKeys = (idea) => idea.parts.map((t) => flat(t).split(' ').filter((w) => w.length > 3 && !['that', 'this', 'with', 'from', 'then', 'them', 'means', 'more'].includes(w)).map((w) => w.slice(0, Math.max(4, w.length - 2))));
const heardParts = (text, idea) => ideaKeys(idea).filter((g) => g.some((t) => hears(text, t))).length;

const DO = {
  async gist(L, who, art, i, st) {
    const p = art.parts[i], G = p.gist, frame = frameOf(G.good, G.keys), bank = others(art, i, (q) => q.gist?.keys?.[1]?.[0]);
    const hint = 'A friend calls and asks what the movie was about. You do not tell every scene. You say who it was about and the big thing that happened.';
    if (st === 2) {
      show(L, i, { cover: 'This part is covered.<br>Nobody reminded you this time.' });
      const r = await typed(L, who, { ask: 'What was the gist of that part?', sub: 'Who or what it was about, and the most important thing. One sentence.', keys: G.keys, good: G.good, min: 14, max: 30, hint, walk: 'Open it again. Who or what is this part about? What is the one thing it says about that?', frame, bank });
      show(L, i); await L.say(who, r.ok ? 'You had the gist ready, and nobody asked you to. That is the habit.' : 'This time the gist was not ready. At the end of each part, squeeze it into one sentence before you go on.');
      return r.ok;
    }
    if (st === 1) await whatDo(L, who, 'gist', 'You have reached the end of a part.');
    else await L.say(who, 'End of a part. Gist it: who or what was it about, and what is the most important thing about that? One sentence.', { keep: true });
    const r = await typed(L, who, { ask: 'Gist it. One sentence.', sub: 'Who or what was this part about, and what is the most important thing about it?', keys: G.keys, good: G.good, min: 14, max: 30, hint, walk: 'Who or what is this part about? Say that. Then say the one thing the part tells you about it.', frame, bank });
    if (r.ok) await L.say(who, 'That is the gist. One sentence, and the part is yours to carry.');
    return r.ok;
  },
  async why(L, who, art, i, st) {
    const p = art.parts[i], Y = p.why, frame = frameOf(Y.good, Y.keys), bank = others(art, i, (q) => q.why?.keys?.[0]?.[0]);
    if (st === 2) { show(L, i); await L.say(who, 'Nobody stopped you in that part. Here is one line from it.', { keep: true }); show(L, i, { mark: Y.fact }); }
    else { show(L, i, { mark: Y.fact }); if (st === 1) await whatDo(L, who, 'why', 'The line that is lit is a key fact, and there is a reason behind it.'); else await L.say(who, 'Stop on the line that is lit. It is a key fact with a reason behind it. Say why, starting with "because".', { keep: true }); }
    const r = await typed(L, who, { ask: Y.ask, sub: 'Start with "because".', keys: Y.keys, good: Y.good, min: 14, hint: Y.hint, walk: 'Read the lit line once more, and the line before it. The reason is there. Start with "because".', frame, bank });
    show(L, i);
    if (st === 2) await L.say(who, r.ok ? 'You had the why ready. Nobody asked for it.' : 'When a fact has a reason behind it, stop on it and say the why before you read on.');
    else if (r.ok) await L.say(who, 'That is a why. A fact with its reason is much harder to lose than a fact alone.');
    return r.ok;
  },
  async word(L, who, art, i, st) {
    const p = art.parts[i], K = p.key, P = p.pass;
    if (st === 2) {
      show(L, i);
      const r = await typed(L, who, { ask: 'Was there a word in that part worth stopping for? Type the word, and what the text says it means.', sub: 'Nobody pointed at it this time.', check: (t) => hears(t, K.w) && unheard(t, K.keys).length === 0, good: `${K.w}: ${K.clue}`, min: 8, hint: 'A stranger in the hallway, and a new kid who was just given the seat beside yours. You only need to learn one of their names today.', walk: `Look for a word in bold, or in the heading, that the text stops to explain.`, frame: `The key word is [${K.w}].`, bank: [P.w, 'the'] });
      await L.say(who, r.ok ? `You stopped for ${K.w} without being told. And you let the others go by.` : `The word to stop for was ${K.w}. ${K.why}`);
      if (r.ok) keepWord(art, K.w);
      return r.ok;
    }
    show(L, i, { hi: [K.w, P.w] });
    if (st === 1) await whatDo(L, who, 'word', 'Two words are underlined. They may be new to you.');
    else { await L.say(who, 'Two words are underlined. They may be new to you. You do not stop for every new word. You stop for a key word.'); await L.say(who, 'A key word is in the title, in a heading, in bold, or said again and again. Any other new word: guess, and keep reading.'); }
    const first = await built(L, who, { ask: 'Stop or go? Build what you do with each word.', lines: [`[${K.w}] is a key word, so I [find the text\'s own explanation].`, `[${P.w}] is not, so I [guess and keep reading].`], bank: ['skip the whole part', 'make a picture for it'],
      hint: 'A stranger in the hallway, and a new kid who was just given the seat beside yours. You only need to learn one of their names today.', walk: `${K.w}: ${K.why} That makes it the key word. The other one you can read around.` });
    const r = await typed(L, who, { ask: `Find the text's own explanation. What does "${K.w}" mean here?`, sub: 'The explanation is in the part. Say it in your own words.', keys: K.keys, good: K.clue, min: 6, walk: `The text says: "${strip(K.clue)}"`, hint: 'A game that teaches you a new button the first time you need it. The teaching is right there, beside the thing.' });
    keepWord(art, K.w);
    await L.say(who, `${K.w} goes in your notebook. Do not stop to memorize it now. You will make it stick after the reading. And "${P.w}"? Probably ${dot(P.guess)} Keep reading.`);
    show(L, i);
    return first && r.ok;
  },
  async sense(L, who, art, i, st) {
    const p = art.parts[i], X = p.stop;
    const hint = 'You are following a recipe, and it says to add the eggs you already added. You do not keep stirring. You go back up the page and find where you slipped.';
    let found = true;
    if (st === 0) { show(L, i, { mark: X.line }); await L.say(who, 'One line is lit. It seems not to fit. When that happens, do not push on. Ask: does this make sense?', { keep: true }); }
    else {
      if (st === 1) await whatDo(L, who, 'sense', 'Something in this part does not seem to fit with what you have read.');
      found = await tapLine(L, who, i, X.line, st === 2 ? 'Nobody pointed at it this time. One line in this part seems not to fit. Find the spot: tap that sentence.' : 'First, find the spot. Tap the sentence that does not fit.');
      show(L, i, { mark: X.line });
    }
    const r = await typed(L, who, { ask: X.ask, keys: X.keys, good: X.good, min: 14, hint, walk: 'Say what does not fit. Then say which you would do: reread that line, think what you already know, or read on.' });
    if (st === 0 || !r.ok) await built(L, who, { ask: 'Build the fix, in order.', lines: ['First I [find the spot]. Then I [reread just that part].', 'I think about [what I already know]. If it still does not fit, I [read on], and then I [ask someone].'], bank: ['start the article over', 'skip it'], walk: 'Find the spot. Reread just that. What do I already know? Read on. Ask.' });
    await L.say(who, X.clear);
    show(L, i);
    if (st === 2) await L.say(who, found && r.ok ? 'You caught the line that did not fit, and nobody pointed at it.' : 'A line that does not fit is worth a stop. Most readers push on, and lose the thread right there.');
    return found && r.ok;
  },
  // Build a concept bubble (Ted's technique; film/ways.mjs has the rules). On a reading it is four steps:
  // bring up the one thing the part is about; say each sentence about it, in the text's own words, while staying
  // on the bubble, done by the end of the sentence; link it to the last part's bubble; and, with the words
  // covered, go to the bubble and read the answer off it.
  async bubble(L, who, art, i, st) {
    // a link is only asked for when the bubble before this one was built in this same reading
    const p = art.parts[i], I = p.idea, n = I.parts.length, prev = i > 0 && L.read.built?.has(i - 1) ? art.parts[i - 1].idea : null;
    const hint = 'You know your best friend without a list. Ask one thing about your friend, and the answer is just there. Ask the bubble the same way.';
    if (st === 2) {
      show(L, i, { cover: 'This part is covered.<br>Nobody reminded you this time.' });
      const r = await typed(L, who, { ask: 'That part was about one thing. Bring it back up, and say what the text added to it.', sub: 'If you built a concept bubble for it while you read, go to the bubble and read it off.', check: (t) => heardParts(t, I) >= Math.min(2, n), good: `${I.name}: ${I.parts.join(', ')}`, min: 14, hint, walk: `The one thing was ${I.name}. What did the text say about it, one sentence at a time?` });
      show(L, i); await L.say(who, r.ok ? 'It came back whole, and nobody told you to build it. That is the habit.' : `The one thing was ${I.name}. As you read, bring it up as a concept bubble, and say each new thing about it while you stay on the bubble.`);
      return r.ok;
    }
    show(L, i);
    if (st === 1) await whatDo(L, who, 'bubble', `This part is about one thing, ${I.name}, and every sentence adds to it.`);
    else {
      await L.say(who, `This part is about one thing: ${I.name}. Build a concept bubble for it.`);
      await L.say(who, `Say "${I.name}", and bring it up as a concept: the fourth way. If something with shape, color or size comes up, set it down and bring up the concept.`);
    }
    const fx = bubbleFx(L, I.name, prev?.name);
    await L.tw(fx, { a: 1 }, 0.7);
    if (st === 1) await L.say(who, `Say "${I.name}", and bring it up as a concept bubble.`, { keep: true });
    await L.button('I brought it up');
    await L.say(who, st === 0 ? 'Now read the part again, one sentence at a time. Whisper each sentence, or mouth it, in the text\'s own words. Stay on the bubble while you say it, and feel it change. Be done building when the sentence ends.' : 'Now each sentence, whispered or mouthed, while you stay on the bubble.');
    // one sentence at a time: it is lit on the page, said, and built before the next one
    const ss = sentences(p.text), at = I.parts.map((_, k) => Math.min(ss.length - 1, Math.round((k + 1) * ss.length / n) - 1));
    L.read.busy = true;
    for (let k = 0; k < ss.length; k++) {
      show(L, i, { mark: ss[k] }); L.capHide(); fx.o.focus = 1;
      await L.wait(Math.min(2.2, 0.5 + strip(ss[k]).split(/\s+/).length * 0.12));     // long enough to say it
      await L.button(k === 0 ? 'I said it, and stayed on the bubble' : 'Built it');
      const which = at.indexOf(k);
      if (which >= 0) await addPart(L, fx, I.parts[which]); else { fx.o.pulse = 1; sfx.pick?.(); await L.wait(0.35); }
    }
    fx.o.focus = 0; L.read.busy = false;
    // the link to the last part's bubble: a sentence that makes sense, said while staying on the first bubble
    if (prev && I.link) {
      show(L, i);
      await L.say(who, st === 0 ? `Now link it to the last bubble. Stay on ${prev.name} the whole time you say the link words. Then let go, onto ${I.name}.` : `Now the link from ${prev.name}.`);
      await built(L, who, { ask: `Build the link from ${prev.name} to ${I.name}. Then say it, staying on ${prev.name} until the last words.`, lines: [I.link], bank: I.bank || [], hint: 'Two train cars and the coupling between them. The coupling is what makes two cars one train.', walk: `Read the part once more. What does it say ${prev.name} has to do with ${I.name}?`, place: 'low' });
      L.read.busy = true; await L.tw(fx, { link: 1 }, 0.5, 'out'); fx.o.pulse = 1; sfx.relight?.(); await L.wait(0.5); L.read.busy = false;
    }
    show(L, i, { cover: 'The words are covered.<br>Go to the bubble.' }); L.book.draw = fx.draw;
    const r = await typed(L, who, { ask: `Bring ${I.name} back up. Look at the bubble, and read off what is in it.`, sub: 'Say each thing the text added.', check: (t) => heardParts(t, I) >= Math.min(2, n), good: I.parts.join(', '), min: 14, place: 'low', hint, walk: `Open the words once more. What does the text say about ${I.name}? Say one sentence on the bubble, feel it change, then the next.` });
    await L.tw(fx, { a: 0 }, 0.5); L.book.draw = null; show(L, i);
    (L.read.built ||= new Set()).add(i);
    if (r.ok) await L.say(who, 'You read it off the bubble. You did not have to hunt for the words.');
    return r.ok;
  },
  async movie(L, who, art, i, st) {
    const p = art.parts[i];
    show(L, i);
    if (!p.see) {
      if (st === 1) await whatDo(L, who, 'gist', 'This part is about how two things are alike and why they do not fight. There is nothing in it to see.');
      else await L.say(who, 'Careful here. This part is about how two things are alike. There is nothing in it to see, so a movie will not help. Gist it instead.');
      return DO.gist(L, who, art, i, 0);
    }
    if (st === 1) await whatDo(L, who, 'movie', 'These words describe something you could see happening.');
    else if (st === 0) await L.say(who, 'These words describe something you could see. Make the movie in your head: what is there first, and what happens to it.', { keep: true });
    const r = await typed(L, who, { ask: st === 2 ? 'Nobody reminded you. Did you make the movie of that part? Say what you saw, first to last.' : 'Make the movie. Say what you see first, and what happens next.', sub: 'People are different here. If no picture comes, say it in words: first this, then that.', keys: [p.gist.keys[0]], good: p.gist.good, min: 20, walk: 'Start with what is there at the beginning of the part. Then say what happens to it.' });
    if (st !== 2 && r.ok) await L.say(who, 'A movie only works for things you could see. For an idea you cannot see, use the gist or the bubble.');
    return r.ok;
  },
  async shape(L, who, art, i, st) {
    const F = SHAPES[art.shape], frame = SHAPEF[art.id];
    show(L, i);
    if (st === 1) await whatDo(L, who, 'shape', 'You have read enough of this article to see how it is built.');
    else if (st === 0) { await L.say(who, 'Find the shape. Articles are built in a few ways. Cause and effect: one thing makes the next happen. A comparison: two things side by side. A problem and its fix.'); }
    const r = await typed(L, who, { ask: st === 2 ? 'Nobody asked until now: how is this article built?' : 'How is this article built?', sub: 'Cause and effect, a comparison, or a problem and its fix? Say which, and how you can tell.', keys: [F.keys], good: F.good, min: 8, hint: 'A pile of bricks and a wall are the same bricks. In the wall, each brick has a place, and you can see where the next one goes.', walk: F.walk });
    if (frame) await built(L, who, { ask: 'Now put the article in its shape.', lines: frame.lines, bank: frame.bank, walk: art.shapeSay });
    await L.say(who, art.shapeSay);
    if (st !== 2) await L.say(who, 'Once you have the shape, each new fact has a place to go.');
    return r.ok;
  },
  async tq(L, who, art, i, st) {
    const p = art.parts[i], A = arec(art.id);
    show(L, i);
    if (st === 2) { if (L.read.ownQ) { await L.say(who, 'You saved a question in your notebook by yourself. That is what good readers do.'); return true; } await L.say(who, 'Nothing went in the notebook in that part. Make one question now.', { keep: true }); }
    else if (st === 1) await whatDo(L, who, 'tq', 'You just read something a teacher would ask about.');
    else await L.say(who, 'Make a teacher\'s question. If a teacher wrote one question about this part, what would it be? Start with how or why. It goes in your notebook for when the book is closed.', { keep: true });
    const content = [...new Set(flat(p.h + ' ' + p.gist.keys.flat().join(' ')).split(' ').filter((w) => w.length > 3))];
    const r = await typed(L, who, { ask: 'Write one question about this part.', sub: 'Start with how or why. Ask about the most important thing in it.', check: (t) => /\b(how|why|what)\b/i.test(t) && content.some((w) => hears(t, w.slice(0, Math.max(4, w.length - 2)))), good: p.q?.ask || `Why ${p.h.toLowerCase()}?`, min: 12, hint: 'A quiz you write for a friend. You would not ask what color the cover is. You would ask about the part that matters.', walk: 'Start with "How" or "Why". Then ask about the thing this part is mostly about.' });
    A.qs.push({ q: r.text.slice(0, 160), part: i }); save();
    await L.say(who, 'Saved. A question you wrote is one you are ready for.');
    return st === 2 ? false : r.ok;
  },
};
const SHAPES = {
  cause: { keys: ['cause', 'effect', 'makes', 'leads', 'because', 'chain', 'happen', 'then'], good: 'Cause and effect: one thing makes the next thing happen.', walk: 'Does one thing make the next thing happen? That is cause and effect.' },
  compare: { keys: ['compar', 'alike', 'different', 'both', 'side by side', 'two', 'versus', 'same'], good: 'A comparison: it sets two things side by side.', walk: 'Does it set two things side by side and say how they are alike and different? That is a comparison.' },
  problem: { keys: ['problem', 'fix', 'solution', 'solve', 'answer'], good: 'A problem and its fix.', walk: 'Does it start with something that went wrong and then say how it was fixed? That is a problem and its fix.' },
};
const SHAPEF = {
  'art.cave': { lines: ['First, rain [turns into a weak acid].', 'That makes the limestone [dissolve along a crack].', 'That makes the crack [grow into a room].'], bank: ['fill up with stone', 'freeze solid'] },
  'art.light': { lines: ['Problem: [too little light went out to sea]. Fix: [a lens of rings bent it into one beam].', 'Problem: [every lighthouse looked the same]. Fix: [each one got its own flash pattern].'], bank: ['the towers were too short', 'ships sailed by day'] },
  'art.owl': { lines: ['The owl hunts [at night] with its [ears].', 'The hawk hunts [by day] with its [eyes].', 'Both of them [eat mice in the same field].'], bank: ['in winter', 'nose'] },
};
function keepWord(art, w) { const A = arec(art.id); if (!A.words.some((x) => x.w === w)) A.words.push({ w }); save(); }

// tap the sentence: finding the spot is half of "Does this make sense?"
function tapLine(L, who, i, line, ask) {
  return new Promise((res) => {
    show(L, i, { tap: true }); L.capHide(); L.bar(ask);
    const want = sentences(line).map(flat), spans = [...L.root().querySelectorAll('.bookleft .atext .s')];
    let tries = 0;
    const pick = (sp) => {
      const ok = want.includes(flat(sp.textContent)); tries++;
      if (ok) { sfx.line?.(); sp.classList.add('hi'); L.bar(null); spans.forEach((s) => { s.onclick = null; }); setTimeout(() => res(tries === 1), 500); }
      else { sfx.dim?.(); sp.classList.add('no'); setTimeout(() => sp.classList.remove('no'), 600); if (tries >= 2) L.bar('Look for the line that seems to disagree with something you just read.'); }
    };
    spans.forEach((sp) => { sp.tabIndex = 0; sp.onclick = () => pick(sp); });
    setLive((right) => { const good = spans.find((s) => want.includes(flat(s.textContent))), bad = spans.find((s) => !want.includes(flat(s.textContent))); if (!right && bad) pick(bad); pick(good || spans[0]); });
  });
}

// the bubble over the right-hand page: the painting dims, and the concept is in front of it. The last part's
// bubble waits above and to the left, and a link is drawn to it when the kid has built the link sentence.
// What is drawn is only a pointer: the bubble in the kid's head has no shape and no color.
function bubbleFx(L, name, prev = null) {
  const fx = { a: 0, link: 0, o: { name, parts: [], pulse: 0, focus: 0, seed: name.length }, po: prev ? { name: prev, parts: [{ k: 1 }, { k: 1 }, { k: 1 }], pulse: 0, focus: 0, seed: prev.length + 3 } : null };
  fx.draw = (g, t, r) => {
    if (fx.a < 0.01) return;
    g.save(); g.globalAlpha = fx.a; g.fillStyle = 'rgba(10,14,44,.66)'; g.beginPath(); g.roundRect(r.x + 30 * r.z, r.y + 30 * r.z, r.w - 60 * r.z, r.h - 60 * r.z, 40 * r.z); g.fill();
    const cx = r.x + r.w * (fx.po ? 0.57 : 0.5), cy = r.y + r.h * (fx.po ? 0.48 : 0.42), px = r.x + r.w * 0.27, py = r.y + r.h * 0.15;
    if (fx.po) {
      if (fx.link > 0.01) { g.strokeStyle = `rgba(255,226,150,${0.95 * fx.link})`; g.lineWidth = 5 * r.z; g.lineCap = 'round'; g.shadowColor = 'rgba(255,214,130,.9)'; g.shadowBlur = 14; g.beginPath(); g.moveTo(px, py); g.lineTo(px + (cx - px) * fx.link, py + (cy - py) * fx.link); g.stroke(); g.shadowColor = 'transparent'; }
      g.save(); g.translate(px, py); g.scale(r.z, r.z); drawIdea(g, t, 62, fx.po); g.restore();
    }
    g.translate(cx, cy); g.scale(r.z, r.z); fx.o.pulse = Math.max(0, fx.o.pulse - 0.02); drawIdea(g, t, fx.po ? 112 : 146, fx.o); g.restore();
  };
  L.book.draw = fx.draw; return fx;
}
async function addPart(L, fx, text) {
  const p = { text, k: 0, fx: -520, fy: 40, fs: 30 }; fx.o.parts.push(p);
  if (L.fast) { p.k = 1; return; }
  sfx.pick?.();
  await L.tw(p, { k: 0.72 }, 1.1, 'io'); fx.o.pulse = 1; sfx.relight?.();
  await L.tw(p, { k: 1 }, 0.6, 'out'); await L.wait(0.2);
}

// ---------- before the first line: three moves, each usable by itself (MOVE bar) or in a row (before) ----------
const stems = (t) => [...new Set(flat(t).split(' ').filter((w) => w.length > 3).map((w) => w.slice(0, Math.max(4, w.length - 2))))];
const PRE = {
  async bar(L, who, st) {
    if (st === 0) {
      await L.say(who, 'Something to read on your own. Before the first word, set the bar.');
      return built(L, who, { ask: 'Set the bar. When have you read it?', lines: ['I have read it when I can [answer questions about it] with [the book closed].'], bank: ['get to the last line', 'the book open', 'say I read it'], place: 'top', hint: 'You have not learned a bike trick when you have watched it done. You have learned it when you can do it with nobody holding the seat.', walk: 'Reaching the last line is not the bar. The bar is answering with the book closed.' });
    }
    if (st === 1) return (await typed(L, who, { ask: 'Before you start: what is the bar? When will you have read this?', keys: [['closed', 'shut', 'without looking', 'cover', 'not looking', 'from memory'], ['answer', 'question', 'say', 'tell', 'explain']], good: 'When I can answer questions about it with the book closed.', min: 10, place: 'top', walk: 'You have read it when you can answer it with the book closed.', frame: 'I have read it when I can [answer questions about it] with [the book closed].', bank: ['get to the last line', 'the book open'] })).ok;
    return null;
  },
  async look(L, who, st) {
    const art = L.read.art;
    await L.openBook({}); front(L, st === 0);
    if (art.short) return null;
    if (st === 0) await L.say(who, 'Look it over before you read a line. The title. The headings. The words in bold. Ten seconds.');
    else if (st === 1) await whatDo(L, who, 'look', 'The article is open, and you have not read a line yet.');
    L.capHide(); await L.wait(1.2); await readBtn(L, st === 2 ? 'Start reading' : 'I looked it over');
    if (st === 2) return null;
    // looked, or only pressed? The front page is covered, and one thing is asked.
    L.leftPage([el('div', { class: 'akick', text: art.by || 'A page to read on your own' }), el('div', { class: 'acover', html: 'The page is covered.' })], 'article');
    const want = stems(art.title + ' ' + art.parts.map((p) => p.h).join(' ') + ' ' + (art.bold || []).join(' '));
    const r = await typed(L, who, { ask: 'The page is covered. What is this article going to be about? Name a heading or a word in bold, too.', check: (t) => want.filter((w) => hears(t, w)).length >= 2, good: `${art.title}. One heading: ${art.parts[Math.min(1, art.parts.length - 1)].h}.`, min: 8, hint: 'The picture on a puzzle box. One look at it, and you know what the pieces are going to make.', walk: 'Look once more: the title, each heading, each word in bold. They tell you where the article is going.' });
    front(L); return r.ok;
  },
  async ask(L, who, st, part = null) {
    const art = L.read.art, A = arec(art.id), p = part != null ? art.parts[part] : null;
    if (st === 2) { if (art.short) return null; if (L.read.ownQ) return true; L.read.noQ = true; return null; }       // quiet: the notebook is there, and nobody says so
    if (st === 1) await whatDo(L, who, 'ask', p ? `You are looking at a heading: "${p.h}".` : 'You are looking at the headings.');
    else await L.say(who, p ? `Turn this heading into a question: "${p.h}".` : 'Now turn one heading into a question. Then you are reading to find something out.', { keep: true });
    const heads = stems(p ? p.h : art.parts.map((q) => q.h).join(' ') + ' ' + art.title);
    const r = await typed(L, who, { ask: p ? `Turn this heading into a question: "${p.h}"` : art.short ? `Turn the title into a question: "${art.title}"` : 'Pick one heading and turn it into a question.', sub: 'Start with how, why or what.', check: (t) => /\b(how|why|what|when|where|who|which)\b/i.test(t) && heads.some((w) => hears(t, w)), good: p?.q?.ask || (art.short ? `${art.title}?` : `How does ${art.parts[Math.min(1, art.parts.length - 1)].h.toLowerCase()}?`), min: 10, hint: 'A sign on a shop says "Fresh bread". Walking in, you are already asking: what kind, and is it still warm?', walk: 'Take the words of the heading and put "How" or "Why" or "What" in front of them.' });
    A.qs.push({ q: r.text.slice(0, 160), part: part ?? 0, mine: 1 }); save();
    await L.say(who, 'Saved in your notebook. You will answer it with the book closed.');
    return r.ok;
  },
};

// ---------- after the answers: three more moves ----------
const POST = {
  async tell(L, who, st) {
    const art = L.read.art;
    if (st === 1) await whatDo(L, who, 'tell', 'Your answers are checked, and the article is still fresh.');
    else await L.say(who, 'Say the whole thing, out loud, in a few sentences. As if someone at home asked what it was about.', { keep: true });
    const need = Math.max(1, Math.ceil(art.parts.length / 2));
    return (await typed(L, who, { ask: `Say the whole thing in a few sentences: "${art.title}"`, sub: 'Out loud is best. One sentence for each part, not every detail.', check: (t) => art.parts.filter((p) => p.gist && unheard(t, [p.gist.keys[p.gist.keys.length - 1]]).length === 0).length >= need, good: art.parts.map((p) => p.gist?.good).filter(Boolean).join(' '), min: 30, place: 'top', hint: 'Telling a friend about a movie. You do not act out every scene. You say how it starts, what happens, and how it ends.', walk: art.shapeSay || 'Go part by part: one sentence for each.' })).ok;
  },
  // a jotted word is made to stick after the reading, never in the middle of it
  async stick(L, who, st, force = false) {
    const art = L.read.art, A = arec(art.id);
    let x = A.words.find((w) => !w.done && art.parts.some((q) => q.key?.w === w.w));
    if (!x && force) { const p0 = art.parts.find((q) => q.key && (art.bold || []).includes(q.key.w)) || art.parts.find((q) => q.key); if (p0) { x = { w: p0.key.w }; A.words.push(x); } }
    if (!x) return null;
    const p = art.parts.find((q) => q.key?.w === x.w), good = `${x.w}: ${strip(p.key.clue)}`; x.done = 1; save();
    if (st === 1) await whatDo(L, who, 'stick', `The reading is done, and your notebook has a word in it: ${x.w}.`);
    else await L.say(who, `Your notebook has a word in it: ${x.w}. Now is the time to make it stick.`, { keep: true });
    const r = await typed(L, who, { ask: `Say what "${x.w}" means, in your own words. Then use it in a sentence about the article.`, keys: p.key.keys, good, min: 12, place: 'top', hint: 'A new kid\'s name. Hearing it once is not enough. You have to say it yourself, to somebody.', walk: `The text said: "${strip(p.key.clue)}"` });
    await L.say(who, 'Now cover it. Look away from the screen for one breath.');
    const r2 = await typed(L, who, { ask: `From memory, with nothing to look at: what does "${x.w}" mean?`, keys: p.key.keys, good, min: 6, place: 'top', walk: `The text said: "${strip(p.key.clue)}"` });
    return r.ok && r2.ok;
  },
  async back(L, who, st, force = false) { return comeBack(L, who, { force }); },
};

// ---------- one move, by name (a lesson's MOVE beat, or the routine) ----------
const fits = (art, i, id) => { const p = art.parts[i]; return id === 'gist' ? !!p.gist : id === 'why' ? !!p.why : id === 'word' ? !!p.key && (art.bold || []).includes(p.key.w) : id === 'sense' ? !!p.stop : id === 'bubble' ? !!p.idea && RD().ut !== 'no' && !!RD().ut : id === 'movie' ? p.see != null : id === 'shape' ? !art.short && i >= 1 : id === 'tq' ? !!p.gist : false; };
// the move used least lately that fits; gist is the backbone, so its turn comes round twice as fast
const age = (id, used = null) => { const r = mrec(id); return (RD().n - r.last + 1) * (id === 'gist' ? 2 : 1) + (r.taught ? 0 : -1000) + (used?.has(id) ? -500 : 0); };
export async function move(L, id, { part = null, stage = null, who = null, teach = false } = {}) {
  if (L.fast || !L.read) return true;
  const art = L.read.art, i = part ?? L.read.i ?? 0;
  who = who || L.mentor;
  if (id === 'any') { const pool = DURING.filter((m) => fits(art, i, m) && mrec(m).taught).sort((a, b) => age(b) - age(a)); if (!pool.length) return true; id = pool[0]; }
  const r = mrec(id), st = stage ?? r.stage;
  if (PRE[id] || POST[id]) {
    if (teach) r.taught = 1;
    tip(L, id, st);
    const ok = PRE[id] ? await PRE[id](L, who, st, part) : await POST[id](L, who, st, true);
    if (ok != null) { if (!teach) mark(id, ok); else { r.last = ++RD().n; } if (ok) reward(L); }
    tip(L, id, 9); save(); return ok ?? true;
  }
  if (!DO[id] || !fits(art, i, id)) return true;
  if (teach) r.taught = 1;
  await L.openBook({});
  tip(L, id, st);
  const ok = await DO[id](L, who, art, i, st);
  if (!teach) mark(id, ok); else { r.last = ++RD().n; save(); }
  if (ok) reward(L);
  tip(L, id, 9);
  return ok;
}

// ---------- reading a part ----------
export async function open(L, id, { front: fr = false, quiet = false } = {}) {
  const art = findArt(L, id); if (!art) { console.warn('no article ' + id); return; }
  if (!L.read || L.read.art.id !== art.id) L.read = { art, i: 0, ownQ: 0, ownW: 0, seen: new Set() };
  if (L.fast || quiet) return;
  await L.openBook({});
  if (fr) front(L); else show(L, 0);
}
export async function section(L, i, { mark: m = null, words: hw = false, wait = true, front: fr = false } = {}) {
  if (!L.read) return;
  (L.read.seen ||= new Set()).add(i);
  if (L.fast) return;
  const art = L.read.art, p = art.parts[i];
  await L.openBook({});
  if (fr) { front(L); return; }
  sfx.page?.();
  show(L, i, m === 'why' ? { mark: p.why?.fact } : m === 'stop' ? { mark: p.stop?.line } : hw ? { hi: [p.key?.w, p.pass?.w] } : {});
  if (!wait) return;
  L.capHide();
  await L.wait(Math.min(5, strip(p.text).split(/\s+/).length * 0.05));      // long enough that a press is not a reflex
  await readBtn(L, art.short ? 'I read the page' : 'I read this part');
}
function readBtn(L, label) { return new Promise((res) => { L.read.resume = null; L.button(label).then(res); }); }

// ---------- the whole routine on one article ----------
function plan(art, stops) {
  const used = new Set(), out = [], some = DURING.some((id) => mrec(id).taught);
  for (let i = 0; i < art.parts.length; i++) {
    const pool = DURING.filter((id) => fits(art, i, id) && (!some || mrec(id).taught));
    const here = [];
    for (let k = 0; k < stops && pool.length; k++) { pool.sort((a, b) => age(b, used) - age(a, used)); const id = pool.shift(); here.push(id); used.add(id); }
    out.push(here);
  }
  return out;
}
// a reading night reads the article that has been read the fewest times
const nightPick = () => [...NIGHTS].sort((a, b) => arec(a).reads - arec(b).reads)[0];
export async function routine(L, id, { stage = null, stops = 1, before: doBefore = true, after: doAfter = true, who = null } = {}) {
  if (id === 'night') id = nightPick();
  const art = findArt(L, id); if (!art) return;
  who = who || L.mentor;
  L.read = { art, i: 0, ownQ: 0, ownW: 0, seen: new Set() };
  if (L.fast) return;
  const A = arec(art.id); A.reads++; A.qs = []; save();
  if (doBefore) await before(L, { who, stage });
  else { await L.openBook({}); }
  const steps = plan(art, stops);
  for (let i = 0; i < art.parts.length; i++) {
    L.read.ownQ = 0;
    await section(L, i, {});
    for (const m of steps[i]) await move(L, m, { part: i, stage, who });
  }
  if (doAfter) await after(L, null, { who, stage, tell: A.reads % 2 === 0 || mrec('tell').taught });
}

// before the first line: an earlier reading comes back, then the bar, a look over, and a question
export async function before(L, { who, stage = null } = {}) {
  await comeBack(L, who);
  const some = anyTaught();
  for (const id of ['bar', 'look', 'ask']) {
    const skip = some && !mrec(id).taught, st = skip ? 2 : stage ?? mrec(id).stage;
    tip(L, id, st);
    const ok = await PRE[id](L, who, st);
    if (ok != null && !skip) { mark(id, ok); if (ok) reward(L); }
  }
  if (some && !mrec('ask').taught) L.read.noQ = false;
  tip(L, 'ask', 9);
}

// "Come back to it": a question from an earlier reading, asked before anything is looked at
async function comeBack(L, who, { force = false } = {}) {
  const D = RD(), t = now(), cur = L.read?.art?.id;
  const k = D.due.findIndex((d) => d.id !== cur && t >= d.t);
  let d = k >= 0 ? D.due[k] : null;
  if (!d && force) { const id = D.due.find((x) => x.id !== cur)?.id || Object.keys(D.arts).find((x) => x !== cur && byId(x) && arec(x).first.length) || (cur === 'art.cave' ? 'art.light' : 'art.cave'); d = { id, n: 0, round: 0, forced: 1 }; }
  if (!d) return null;
  const art = byId(d.id); if (!art) { if (k >= 0) D.due.splice(k, 1); return null; }
  const qs = art.short ? art.qs : art.parts.map((p) => p.q), q = qs[d.n % qs.length]; if (!q) { if (k >= 0) D.due.splice(k, 1); return null; }
  if (L.film.bg === 'book-open') await L.openBook({ closed: true });
  await L.say(who, `${d.forced ? 'A while ago' : d.round ? 'Before today\'s reading: a while ago' : 'Before today\'s reading: last time'} you read "${art.title}". Do not look anything up. Answer from memory.`, { keep: true });
  const r = await typed(L, who, { ask: q.ask, sub: `From "${art.title}". Nothing to look at.`, keys: q.keys, good: q.good, min: 8, place: 'top', walk: `Here is what it said: ${q.good}` });
  if (!d.forced) mark('back', r.ok);
  await L.say(who, r.ok ? 'It came back. Each time you pull it out again, it stays longer.' : 'It slipped a little, and now you have pulled it back. That is what coming back is for.');
  if (!d.forced) { if (d.round) D.due.splice(k, 1); else { d.round = 1; d.n++; d.t = t + 6 * DAY; } }
  save(); return r.ok;
}

// after the last line: close the book and answer, then open it and fix what was missed
//   all: every part of the article, not only the parts read in this sitting.  plain: the answers only (no word work)
export async function after(L, id = null, { who = null, stage = null, tell = false, all: whole = false, plain = false } = {}) {
  if (id) { const a = findArt(L, id); if (a && (!L.read || L.read.art.id !== a.id)) L.read = { art: a, i: 0 }; }
  if (L.fast || !L.read) { const h = L.film.hand; if (h) h.power = 1; return; }
  who = who || L.mentor;
  const art = L.read.art, A = arec(art.id), D = RD(), sc = stage ?? mrec('close').stage, h = L.film.hand, seen = L.read.seen;
  let pool = art.short ? art.qs.map((q) => ({ ...q, part: 0 })) : art.parts.map((p, i) => ({ ...p.q, part: i })).filter((q) => whole || !seen?.size || seen.has(q.part));
  if (pool.length > 3) pool.splice((A.reads + 1) % pool.length, 1);
  // the kid's own questions; one that is nearly a question the page asks anyway is not asked twice
  const near = (a, b) => { const x = stems(a), y = stems(b); return x.filter((w) => y.includes(w)).length >= 0.6 * Math.min(x.length, y.length); };
  const mine = A.qs.filter((q) => !q.asked && (whole || !seen?.size || seen.has(q.part))).slice(-2).filter((m) => { const same = pool.some((q) => near(m.q, q.ask)); if (same) { m.asked = 1; m.same = 1; } return !same; });
  const wasSame = A.qs.some((q) => q.same && !q.told);
  tip(L, 'close', sc);
  if (L.read.noQ) { await L.say(who, 'Nothing went into your notebook before you started. Next time, turn a heading into a question first.'); mark('ask', false); }
  if (sc === 0) { await L.say(who, art.short || whole || !seen?.size || seen.size === art.parts.length ? 'That was the last line. Now the part that makes it stay.' : 'That is as far as you read today. Now the part that makes it stay.'); await L.say(who, 'Close the book and answer your questions. Then open it, and fix what you missed. Reading it again would only feel like learning.'); }
  else if (sc === 1) await whatDo(L, who, 'close', 'You have read the last line.');
  L.capHide(); await L.button('Close the book'); await L.openBook({ closed: true });
  const got = pool.map(() => false), said = [], bub = D.ut && D.ut !== 'no' && mrec('bubble').taught;
  const askAll = async (which, again) => {
    for (const k of which) {
      const q = pool[k]; L.capHide();
      const w = words({ min: 8, placeholder: 'From memory…' }), r = await card(L, { ask: q.ask, sub: again ? 'The book is closed again. This is the one you went back for.' : `The book is closed. Question ${which.indexOf(k) + 1} of ${which.length}.` + (bub ? ' If you built a bubble for it, go to the bubble first and talk from it.' : ''), widget: w, good: q.good, button: 'That\'s my answer', place: 'top' });
      closeCard(L, w); said[k] = r.resp; got[k] = unheard(r.resp, q.keys).length === 0; if (got[k]) sawHit(); else sawMiss(r.ms);
      log('text', { lesson: L.id, sealed: r.resp });
    }
  };
  L.read.busy = true;
  await askAll(pool.map((_, k) => k), false);
  for (const m of mine) { L.capHide(); const w = words({ min: 6 }), r = await card(L, { ask: m.q, sub: 'This one is your own question, from your notebook.', widget: w, good: 'my answer', button: 'That\'s my answer', place: 'top' }); closeCard(L, w); m.a = r.resp; m.asked = 1; }
  const first = got.filter(Boolean).length, n = pool.length;
  const heard = () => { L.leftPage([el('h3', { text: 'What the page heard you say' }), ...pool.map((q, k) => el('div', { class: 'point heard' + (got[k] ? ' sel' : ' missed') }, el('i', { text: got[k] ? '✓' : '' }), el('span', { html: rich(q.ask) })))], 'ticks'); L.rightArt(art.parts[0].art, art.parts[0].crop || CROP); };
  await L.openBook({}); heard(); await L.wait(0.9);
  if (first) { sfx.relight?.(); L.film.sparks.burst(h.x, h.pos(L.film.t).ringY + 150, 10 + 8 * first, GOLD); h.flare = 0.4; }
  await L.tw(h, { power: Math.max(h.power, 0.1 + 0.9 * first / n) }, 0.7, 'out');
  A.first.push(first / n); if (A.first.length > 6) A.first.shift();
  const hist = D.hist = (D.hist || []); hist.push(Math.round(100 * first / n)); if (hist.length > 12) hist.shift();
  log('read', { after: art.id, got: first, of: n });
  if (first === n) await L.say(who, mrec('bar').taught ? `${n === 1 ? 'You had it' : 'Every one'}, with the book shut. That is the bar, and you cleared it.` : `${n === 1 ? 'You had it' : 'Every one'}, with the book shut. Nothing was in front of you, and it was all there.`);
  else {
    const missed = pool.map((_, k) => k).filter((k) => !got[k]);
    await L.say(who, first ? `${first} of ${n} with the book shut. Now you know which part to go back to. Reading the whole thing again would not have told you.` : 'Not yet, and that is what a first try is for. Now you know where to look.');
    for (const k of missed) { show(L, pool[k].part, pool[k].line ? { mark: pool[k].line } : {}); L.bar(`Read just this part again, for: ${pool[k].ask}`); await L.wait(1.5); await readBtn(L, 'I read it. Close the book.'); L.bar(null); }
    await L.openBook({ closed: true });
    await askAll(missed, true);
    await L.openBook({}); heard(); await L.wait(0.8);
    const k2 = got.filter(Boolean).length;
    if (k2 > first) { sfx.relight?.(); h.flare = 0.4; await L.tw(h, { power: Math.max(h.power, 0.1 + 0.9 * (first + 0.6 * (k2 - first)) / n) }, 0.7, 'out'); }
    const still = pool.filter((_, k) => !got[k]);
    await L.say(who, k2 === n ? 'All of it now. The ones you had to go back for are the ones that will stay.' : `${k2} of ${n}. ${still.length === 1 ? 'One is' : 'Some are'} still loose.`);
    for (const q of still) await L.say(who, `"${q.ask}" ${q.good}`);
  }
  mark('close', first === n);
  if (wasSame) { A.qs.forEach((q) => { if (q.same) q.told = 1; }); await L.say(who, 'One of those was nearly the question you wrote yourself. You asked what a teacher would ask.'); }
  if (mine.length && mine[0].a) { show(L, mine[0].part); await L.say(who, `Your own question was: "${mine[0].q}" Check your answer against the page yourself.`); await readBtn(L, 'I checked it'); }
  // the kid's own curve: closed-book answers across readings
  // said only when it went up, or stayed whole. No number, and nothing is said when it went down (nothing here is a grade).
  if (hist.length >= 2) { const prev = hist[hist.length - 2], cur = hist[hist.length - 1]; if (cur > prev) await L.say(who, 'More of it came back the first time than on your last reading, with the book closed. That is you getting better at reading.'); else if (cur === 100 && prev === 100) await L.say(who, 'Two readings in a row with every answer there the first time, book closed.'); }
  if (tell && !art.short) { const st = stage ?? mrec('tell').stage; tip(L, 'tell', st); heard(); mark('tell', await POST.tell(L, who, st === 2 ? 1 : st)); }
  if (!plain) for (let k = 0; k < 2; k++) { const st = stage ?? mrec('stick').stage; tip(L, 'stick', st); const ok = await POST.stick(L, who, st === 2 ? 1 : st); if (ok == null) break; mark('stick', ok); }
  L.read.busy = false;
  if (!D.due.some((d) => d.id === art.id)) D.due.push({ id: art.id, t: now() + 0.7 * DAY, n: A.reads, round: 0 });
  save(); tip(L, 'close', 9); L.bar(null);
}

// ---------- "What do you do here?", many times over, mixed (Ted, 12/5: "you're in this situation, what should you do?") ----------
// Places in articles the kid has read. Each one shows the situation and asks for the move by name. Nothing names
// it first. Moves that look alike sit next to each other (a gist and a why on the same part; a line that does
// not fit and a new word), because telling them apart is the skill.
const CUE = {
  gist: () => 'You have just reached the end of this part.',
  why: () => 'The line that is lit is a key fact, and there is a reason behind it.',
  sense: () => 'The line that is lit seems not to fit with what you just read.',
  word: () => 'Two words are underlined. They may be new to you.',
  movie: () => 'The words in this part describe something you could see happening.',
  shape: () => 'You have read enough of this article to see how it is built.',
  tq: () => 'You have just read something a teacher would ask about.',
  bubble: (p) => `This part is about one thing, ${p.idea.name}, and every sentence adds to it.`,
  bar: () => 'You are about to read something on your own. You have not opened it yet.',
  close: () => 'You have just read the last line of the whole article.',
  stick: () => 'The reading is done, and your notebook has a word in it.',
  back: () => 'It is the next day. Yesterday you read an article and answered its questions.',
};
const ORDER = ['gist', 'why', 'sense', 'word', 'movie', 'shape', 'tq', 'bubble'];
export async function drill(L, ids, { n = 5, who = null } = {}) {
  if (L.fast) return;
  who = who || L.mentor;
  const keep = L.read, D = RD(), by = {};
  for (const id of ids) {
    const art = byId(id); if (!art) continue;
    const seen = keep?.art.id === art.id && keep.seen?.size ? keep.seen : null;
    art.parts.forEach((p, i) => { if (seen && !seen.has(i)) return; for (const m of ORDER) if (mrec(m).taught && fits(art, i, m) && (m !== 'movie' || p.see)) (by[m] ||= []).push({ art, i, m }); });
  }
  const moves = ORDER.filter((m) => by[m]?.length), sits = [];
  if (!moves.length) return;
  for (let k = 0; sits.length < n && k < n * 3; k++) {
    const m = moves[(k + D.n) % moves.length], list = by[m], last = sits[sits.length - 1];
    // a look-alike goes on the same part as the one before it when it can
    const s = (last && list.find((x) => x.art === last.art && x.i === last.i && !sits.includes(x))) || list.find((x) => !sits.includes(x));
    if (s && (!last || last.m !== s.m)) sits.push(s);
  }
  for (const m of ['bar', 'close', 'stick', 'back']) if (mrec(m).taught && sits.length < n + 2 && (D.n + m.length) % 2 === 0) sits.splice(1 + (m.length % Math.max(1, sits.length)), 0, { m, art: sits[0].art });
  let hits = 0;
  for (const s of sits) {
    L.read = { art: s.art, i: s.i ?? 0, ownQ: 0, ownW: 0, drill: 1 };
    if (s.i == null) { await L.openBook({ closed: true }); if (await whatDo(L, who, s.m, CUE[s.m]())) hits++; }
    else if (await whatDo(L, who, s.m, CUE[s.m](s.art.parts[s.i]), { part: s.i })) hits++;
  }
  L.read = keep;
  log('drill', { lesson: L.id, got: hits, of: sits.length });
  await L.say(who, hits === sits.length ? `${hits} of ${sits.length}, and nobody named a single one for you.` : `${hits} of ${sits.length} named with nobody telling you. The ones that slipped will come round again.`);
  if (hits >= sits.length - 1) reward(L, 0.2);
}

// ---------- the same coach on a short page of the field book (three sentences and a living picture) ----------
// The engine calls these by itself for every page that has coach data, once the reading chapter has been started
// (lesson.mjs: BOOK, LEAVEPAGE, SAYIT). A script can also call them: COACH before|move|after idea=page.stones
//   before   an earlier reading comes back; the bar; a question from the title
//   move     one move on the page, picked by the schedule, at that move's own stage, after the last line
//   after    close the book and answer; open and fix
export async function pageCoach(L, what, idea, { who = null } = {}) {
  const art = asArticle(idea); if (!art) return;
  who = who || L.mentor;
  if (!L.read || L.read.art.id !== art.id) { L.read = { art, i: 0, ownQ: 0, ownW: 0 }; arec(art.id).reads++; arec(art.id).qs = []; }
  if (L.fast) { if (what === 'after') { const h = L.film.hand; if (h) h.power = 1; } return; }
  if (what === 'before') { await before(L, { who }); L.capHide(); return; }
  if (what === 'move') {
    const pool = ['gist', 'why', 'bubble', 'movie', 'tq'].filter((id) => fits(art, 0, id) && mrec(id).taught).sort((a, b) => age(b) - age(a));
    if (!pool[0]) return;
    await L.openBook({}); show(L, 0);
    await move(L, pool[0], { part: 0, who });
    return;
  }
  await after(L, null, { who });
}
