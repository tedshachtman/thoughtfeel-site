// Coming back (LEARNING-DESIGN.md, section 15b). The rules every piece here keeps:
//   nothing is random, nothing is lost by being away, the night ends, nobody is ranked.
//
//   the pole     a notch for every night the kid tended their lights. It never resets.
//   the book     pages of the Company's book open at set notch counts, the same for everyone.
//   letters      one a day at the door, about a real thing the kid did last time. They wait.
//   guesses      what the kid predicted, kept with the night it was made.
//   night's end  what tonight added, in real numbers, and three true things that wait for tomorrow.

import { state, save, now } from '../core/save.mjs';
import { dayOf, DAY, isDue } from './scheduler.mjs';
import { IDEAS } from '../content/index.mjs';
import { ROOMS } from '../content/rooms.mjs';
import { PEOPLE } from '../content/people.mjs';
import { TRAILS, LEAVES } from '../content/trails.mjs';
import { waiting } from './dim.mjs';

const today = () => dayOf(now());
const S0 = () => { const S = state(); S.nights ||= []; S.letters ||= []; S.guesses ||= []; S.pages ||= []; return S; };

// ---------- the pole ----------
// called whenever the kid does real work: a light brought back, a lesson finished
export function tend() {
  const S = S0(), d = today();
  if (S.nights.includes(d)) return false;
  S.nights.push(d); S.nights.sort((a, b) => a - b); save();
  return true;
}
export const nights = () => S0().nights.length;
export const tendedToday = () => S0().nights.includes(today());
// days since the last night before this one (0 if they were here yesterday or never)
export function away() { const S = S0(), d = today(), before = S.nights.filter((x) => x < d); return before.length ? d - before[before.length - 1] - 1 : 0; }

// ---------- the Company's book ----------
// Lore, not plot: nothing here gives away why the Beacon went dark. A page opens at its notch, for everyone.
export const BOOK = [
  { n: 3, id: 'whistle', title: 'Why lamplighters whistle', text: ['The first lamplighters worked alone, at night, on ladders. People kept taking them for burglars.', 'Old Bram Tolliver was hit with a soup ladle twice in one week. After that he whistled on his rounds, so every house would know who was at the lamp.', 'Every lamplighter since has whistled. Captain Wren can\'t. She hums, and the Company has agreed not to bring it up.'] },
  { n: 7, id: 'pole', title: 'What the notches are for', text: ['A lamplighter\'s pole has a hook at one end, for opening the lamp, and a wick at the other, for lighting it.', 'New lamplighters always ask about the notches down the side. One notch for every night its owner went out to the lamps.', 'Nobody has ever taken a notch off a pole. A night you stayed home is not on it. Neither is anything else you didn\'t do.'] },
  { n: 12, id: 'duck', title: 'The duck', text: ['Kofi\'s duck has ridden the ferry every day for six years. In that time it has been asked for the fare about four hundred times, and has paid nothing.', 'Marta did the sum once. At a penny a crossing, both ways, the duck owes more than forty dollars.', 'Kofi says the money is not the point. Nobody knows what the point is. This includes Kofi.'] },
  { n: 20, id: 'forty', title: 'The night of forty lamps', text: ['One March a wind came down the valley and blew out forty street lamps in an hour.', 'The lamplighter on duty lit them one at a time. Each time she finished a street, the first lamp on it was out again.', 'Near midnight a baker came out with a taper. Then a boy. Then most of Mill Lane. Forty lamps, forty people, about ten minutes.', 'The Company has had more than one lamplighter ever since.'] },
  { n: 30, id: 'blank', title: 'The book Wren carries', text: ['Captain Wren carries a small book on her rounds and never opens it. People assume it is the rule book.', 'A new lamplighter once looked inside while Wren was up a ladder. Every page was blank.', 'Wren says a lamplighter who has to look it up hasn\'t lit it yet. She carries the book to remember that.'] },
];
export const pagesOpen = () => BOOK.filter((p) => p.n <= nights());
export const nextPage = () => BOOK.find((p) => p.n > nights()) || null;
// pages that opened and haven't been shown yet
export function newPages() { const S = S0(); const fresh = pagesOpen().filter((p) => !S.pages.includes(p.id)); return fresh; }
export function markPage(id) { const S = S0(); if (!S.pages.includes(id)) { S.pages.push(id); save(); } }

// ---------- guesses ----------
export function keepGuess(lesson, key, text) {
  if (!key) return;
  const S = S0(); S.guesses.push({ t: now(), lesson, key, text }); if (S.guesses.length > 200) S.guesses.shift(); save();
}
export const guessesOf = (key) => S0().guesses.filter((g) => g.key === key);
// what the kid guessed in an earlier lesson, for the next one to say back to them
export const guessBefore = (key, lesson) => { const g = guessesOf(key).filter((x) => x.lesson !== lesson); return g.length ? g[g.length - 1].text : null; };
const lastGuess = (key, day = null) => { const g = guessesOf(key).filter((x) => day == null || dayOf(x.t) === day); return g.length ? g[g.length - 1].text : null; };

// ---------- what one night held ----------
function dayLog(day) {
  const S = S0(), ev = S.log.filter((e) => dayOf(e.t) === day);
  const ans = ev.filter((e) => e.type === 'answer' && e.idea);
  const missed = new Set(), mended = [];
  for (const a of ans) { if (!a.ok) missed.add(a.idea); else if (missed.has(a.idea) && !mended.includes(a.idea)) mended.push(a.idea); }
  const right = ans.filter((a) => a.ok && a.moved !== 'early');
  const top = right.reduce((b, a) => (!b || (a.lv || 0) > (b.lv || 0) ? a : b), null);
  return {
    relit: new Set(right.map((a) => a.idea)).size,
    placed: ev.filter((e) => e.type === 'kindle').map((e) => e.idea),
    mended, reach: ev.filter((e) => e.type === 'reach').map((e) => e.idea),
    lessons: ev.filter((e) => e.type === 'lesson' && e.done).map((e) => e.id),
    top, acts: ev.filter((e) => e.type === 'answer' || e.type === 'guess').length,
    // out in the Dim: stops walked, posts lit, leaves of the notebook found, and what Pim was taught
    stops: ev.filter((e) => e.type === 'stop' && e.kind !== 'post').length,
    posts: ev.filter((e) => e.type === 'post').map((e) => e.trail),
    leaves: ev.filter((e) => e.type === 'stop' && e.kind === 'find').map((e) => leafAt(e.trail, e.i)).filter(Boolean),
    bridges: ev.filter((e) => e.type === 'bridge' && e.kind === 'new'),
    pim: ev.filter((e) => e.type === 'stop' && e.kind === 'camp' && e.ok && e.idea).map((e) => e.idea),
  };
}
const trailOf = (id) => TRAILS.find((t) => t.id === id);
function leafAt(trailId, i) { const st = trailOf(trailId)?.steps[i]; const all = st ? (st.fork || [st]) : []; return all.find((x) => x.leaf)?.leaf || null; }
const nameOf = (id) => IDEAS[id]?.name || 'one of your lights';

// Tonight, in real numbers, and the hardest thing the kid did, said as effort and method (never "smart").
export function recap() {
  const d = dayLog(today()), S = S0();
  const lines = [];
  const n = (k, one, many) => `${k} ${k === 1 ? one : many}`;
  if (d.relit) lines.push({ k: d.relit, text: n(d.relit, 'light brought back', 'lights brought back') });
  if (d.placed.length) lines.push({ k: d.placed.length, text: n(d.placed.length, 'new light, in a spot you chose', 'new lights, in spots you chose'), fresh: true });
  if (d.mended.length) lines.push({ k: d.mended.length, text: n(d.mended.length, 'missed, then mended', 'missed, then mended') });
  const crafts = d.lessons.map((id) => id).filter((id) => id === 'same-story' || id === 'first-light');
  if (crafts.length) lines.push({ k: crafts.length, text: crafts.includes('same-story') ? 'a new craft: Same Story' : 'a new craft: Close the Book and Say It' });
  for (const b of d.bridges) lines.push({ k: 0, text: `A bridge of light: ${nameOf(b.a)} and ${nameOf(b.b)}. It stays.` });
  if (d.stops) lines.push({ k: d.stops, text: n(d.stops, 'stop walked, out in the Dim', 'stops walked, out in the Dim') });
  if (d.leaves.length) lines.push({ k: d.leaves.length, text: n(d.leaves.length, 'leaf of her notebook, found', 'leaves of her notebook, found') });
  for (const id of d.posts) { const t = trailOf(id); if (t) lines.push({ k: 0, text: `The lamp at ${t.place} is lit. It stays lit.`, post: true }); }
  if (!lines.length) lines.push({ k: 0, text: 'You looked in on your lights.' });
  let hard = null;
  if (d.mended.length) hard = `You missed "${nameOf(d.mended[0])}", went back, and got it. Going back is the hard way, and it's the one that lasts.`;
  else if (d.posts.length) hard = `You walked ${(trailOf(d.posts[0])?.name || 'a road').replace(/^The /, 'the ')} to its end and lit the lamp. Every stop on it was a light you carried there yourself.`;
  else if (d.reach.length) hard = `The game stepped up on "${nameOf(d.reach[0])}" and you kept going. You didn't ask it to get easier.`;
  else if (d.top && (d.top.lv || 0) >= 3) hard = `"${nameOf(d.top.idea)}", with no picture and no hint. That came out of your own head.`;
  else if (d.lessons.includes('same-story')) hard = 'You stretched one story until it fit a squirrel, a bear, a pantry and a rain barrel.';
  else if (d.lessons.includes('first-light')) hard = 'You closed the book and said the page back. That feels harder than reading it again, because it is.';
  else if (d.relit) hard = `You brought back ${d.relit === 1 ? 'a light' : 'lights'} that had gone dim. Pulling it out again is the work.`;
  const bright = Object.values(S.lanterns).filter((l) => IDEAS[l.id] && !isDue(l, now())).length;
  return { lines, hard, bright, all: Object.values(S.lanterns).filter((l) => IDEAS[l.id]).length, fresh: d.placed.length, did: d.acts > 0 || d.lessons.length > 0 || d.stops > 0 };
}

// ---------- letters ----------
// One a day, written from the last night the kid was here. Each rule is a person noticing a real thing.
const quote = (t) => `"${String(t).replace(/[.]$/, '')}"`;
const LETTERS = [
  { id: 'first', from: 'wren', when: (d) => d.lessons.includes('first-light'), write: () => ['Your first night with the Company, and three lights to show for it.', 'They will be flickering by the time you read this. That isn\'t you slipping. That is what lights do.', 'Bring them back tonight and they will burn longer than before.'] },
  { id: 'same', from: 'sola', when: (d) => d.lessons.includes('same-story'), write: () => ['The fox is telling me what to write, so forgive the spelling.', 'He has a new one for you. The moon, and a lantern. Same story, or not? He will not tell me his answer.', 'Come by the stage and tell him yours. He will say he knew.'] },
  { id: 'hook', from: 'kofi', when: (d) => d.hook, write: (d) => [`You said: ${quote(d.hook)}. I have changed my own mind twice since supper.`, 'Tomorrow we pour it and find out. Don\'t tell Marta I wasn\'t sure.', 'P.S. The duck rode again today. Still nothing.'] },
  { id: 'post', from: 'tomas', when: (d) => d.posts.length, write: (d) => { const t = trailOf(d.posts[0]); return [`I saw the lamp at ${t?.place || 'the post'} from my window. I checked the map before I believed it.`, 'I have drawn it in ink this time. Not pencil. A lit post stays lit.', waiting() ? `There is more road past it. I only have the start of ${waiting().trail.name.replace(/^The /, 'the ')} drawn. You will see the rest before I do.` : 'That is every road I know of. Past them is the old tower, and I have no map of that.']; } },
  { id: 'leaf', from: 'mirabel', when: (d) => d.leaves.length, write: (d) => [`Tomas says you found a leaf of her notebook. "${LEAVES[d.leaves[0]]?.title || 'A leaf'}."`, 'That is her handwriting. She wrote everything down. She used to say it saved her the trouble of remembering.', 'Read the last line of it again. I have, four times.'] },
  { id: 'pim', from: 'pim', when: (d) => d.pim.length, write: (d) => [`You taught me "${nameOf(d.pim[0])}" at my camp.`, 'I am going to say it to a beetle. I have picked the beetle. I am going to say all of it, with no looking.', 'If the beetle asks me anything, I am coming to find you.'] },
  { id: 'mend', from: 'marta', when: (d) => d.mended.length, write: (d) => [`I hear you missed one about "${nameOf(d.mended[0])}", went back, and got it.`, 'Good. Most people only want the ones they get the first time.', 'The ones you go back for are the ones that stay.'] },
  { id: 'beacon', from: 'mirabel', when: (d) => d.beacon, write: (d) => [`Kofi told me your guess about the Beacon: ${quote(d.beacon)}.`, 'I keep the weather book, so I looked up that month. No storm. Not one windy night.', 'So it wasn\'t the weather. Keep your guess somewhere you can change it.'] },
  { id: 'reach', from: 'wren', when: (d) => d.reach.length, write: (d) => [`Five quick ones in a row last time, so I made "${nameOf(d.reach[0])}" a step harder. You may have noticed.`, 'You held it. I will keep doing that, and I won\'t always warn you.'] },
  { id: 'place', from: 'june', when: (d) => d.placed.length, write: (d) => [`Word is that "${nameOf(d.placed[0])}" has a home in ${(ROOMS[IDEAS[d.placed[0]]?.room]?.name || 'your house').replace(/^The/, 'the')} now.`, 'I was going to paint a sign for it. Then I thought: you picked the spot, so you will know where to look.', 'Signs are for people who didn\'t choose.'] },
  { id: 'count', from: 'pim', when: () => true, write: (d, S) => { const n = Object.values(S.lanterns).filter((l) => IDEAS[l.id]).length; return [`I counted your lights through the window. ${n}.`, 'I counted twice, to be sure. Then a moth flew past and I had to start over.', `Still ${n}. I checked.`]; } },
];
// Called when the kid comes home. Writes today's letter if there isn't one, and returns the unread one.
export function letter() {
  const S = S0(), d = today();
  if (!S.letters.some((l) => l.day === d)) {
    const before = S.nights.filter((x) => x < d);
    if (before.length) {
      const last = before[before.length - 1], data = { ...dayLog(last), hook: lastGuess('hook', last), beacon: lastGuess('beacon', last) };
      const recent = S.letters.slice(-3).map((l) => l.id);
      const rule = LETTERS.find((r) => r.when(data) && !recent.includes(r.id)) || LETTERS[LETTERS.length - 1];
      S.letters.push({ day: d, id: rule.id, from: rule.from, lines: rule.write(data, S), read: 0 });
      if (S.letters.length > 120) S.letters.shift();
      save();
    }
  }
  return S.letters.find((l) => !l.read) || null;
}
export function readLetter(l) { l.read = 1; save(); }
export const letters = () => S0().letters.slice().reverse();
export const signer = (who) => PEOPLE[who]?.name || 'A friend';

// ---------- to tell at dinner ----------
// The classroom's Dinner-Table Letter, in the game (LEARNING-DESIGN.md, section 26): one question from tonight to ask
// someone at home, then answer for them. Saying it to a person is recall and teaching at once. It is an offer:
// nobody checks, and the game never asks whether it happened.
export function dinner() {
  const d = dayLog(today());
  const ids = [...d.placed, ...(d.top ? [d.top.idea] : []), ...S0().log.filter((e) => dayOf(e.t) === today() && e.type === 'answer' && e.ok).map((e) => e.idea).reverse()];
  const id = ids.find((x) => x && x.startsWith('page.') && IDEAS[x]?.dinner) || ids.find((x) => IDEAS[x]?.dinner);
  return id ? { idea: id, text: `Ask someone at home ${IDEAS[id].dinner}. Hear their guess first. Then tell them.` } : null;
}

// ---------- tomorrow ----------
// Three true things that will be there. None of them expires.
export function tomorrow({ ep = null, last = null } = {}) {
  const S = S0(), out = [];
  if (ep) out.push({ title: `${signer(ep.who).split(' ')[0]} is still waiting`, text: ep.still });
  else if (last?.next) out.push({ title: last.next.title, text: last.next.tease.replace('[[hook]]', lastGuess('hook') ? quote(lastGuess('hook')) : 'nothing yet') });
  out.push({ title: 'A letter', text: 'Somebody in the valley is writing to you tonight. It will be at your door.' });
  const np = nextPage(), left = np ? np.n - nights() : 99;
  const w = S.dim ? waiting() : null, walked = S.log.some((e) => e.type === 'stop' && dayOf(e.t) === today());
  const soon = Object.values(S.lanterns).filter((l) => IDEAS[l.id] && l.due <= now() + DAY).length;
  if (np && left <= 3) out.push({ title: 'The Company\'s book', text: `${left === 1 ? 'One more night' : `${left} more nights`} on your pole, and a page opens: "${np.title}".` });
  else if (w && (walked || !soon)) out.push({ title: w.trail.name, text: w.at ? `${w.left === 1 ? 'One stop' : `${w.left} stops`} from the lamp at ${w.trail.place}. The road keeps your place.` : `A road you haven't walked. ${w.of} stops, and a dark lamp at ${w.trail.place}.` });
  else if (soon) out.push({ title: `${soon} ${soon === 1 ? 'light' : 'lights'} to bring back`, text: `${soon === 1 ? 'It' : 'They'} will be flickering by tomorrow evening. ${soon === 1 ? 'It waits' : 'They wait'} for you.` });
  else if (np) out.push({ title: 'The Company\'s book', text: `${left} more nights on your pole, and a page opens: "${np.title}".` });
  return out.slice(0, 3);
}
