// Ted's rules as Emberwick lanterns (Ted, 12/6). Each lantern is one rule: the key is the kind of situation,
// the value is the rule. The data comes from lessons/rules-game through tools/rules-pack.mjs.
//
// The levels of the edge (LEARNING-DESIGN.md, section 5), as they fit a rule:
//   1  the key itself: the kind of situation, in general words. Name the rule and its move.
//   2  a plain situation from the practice bank. Name the rule; say what it gives here.
//   3  any situation, the disguised ones too, and look-alikes whose lure is a rule already held.
//   4  a chain: a puzzle that strings this rule with others already held. Say the plan, rule by rule.
// A typed name is checked (a robot that taps through gets nothing). What it gives here is said out loud and
// checked against the book by the player, the "close the book and say it" kind of answer (section 6).

import DATA from './rules-data.mjs';

export const RULE_DATA = DATA;
export const BY_N = new Map(DATA.rules.map((r) => [r.n, r]));
const BY_SRC = new Map(DATA.rules.map((r) => [r.src, r]));
export const CHAPTER = new Map(DATA.chapters.map((c) => [c.n, c.title]));
export const ruleId = (n) => BY_N.get(n)?.id;

// one sentence to a line: Ted builds each sentence as he reads it (story-short-sentences)
export const lined = (s) => String(s).split(/(?<=[.?!])\s+(?=[A-Z0-9"“])/).join('<br>');

// ---------- the typed name ----------
const STOP = new Set(['a', 'an', 'the', 'of', 'to', 'and', 'or', 'in', 'on', 'by', 'for', 'is', 'be', 'it', 'one', 'rule', 'then', 'only', 'what', 'must', 'every', 'each', 'all']);
const norm = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
const stem = (w) => w.replace(/(ings|ing|ers|er|es|ed|s)$/, '') || w;
const words = (s) => norm(s).split(' ').filter((w) => w && !STOP.has(w)).map(stem);
function slip(a, b) { // within one typo
  if (a === b) return true;
  if (Math.abs(a.length - b.length) > 1 || Math.min(a.length, b.length) < 4) return false;
  let i = 0, j = 0, n = 0;
  while (i < a.length && j < b.length) { if (a[i] === b[j]) { i++; j++; continue; } if (++n > 1) return false; if (a.length > b.length) i++; else if (a.length < b.length) j++; else { i++; j++; } }
  return n + (a.length - i) + (b.length - j) <= 1;
}
// Which rule did the player name? Returns the rule's number, or 0 when the words fit no rule. Words that fit two rules
// equally count for the asked rule when it is one of them (Ted, 12/6: never hold up an answer over its wording).
export function matchRule(typed, target = 0) {
  const t = norm(typed); if (!t) return 0;
  const exact = DATA.rules.filter((r) => norm(r.name) === t || r.handles.some((h) => norm(h) === t));
  if (exact.length === 1) return exact[0].n;
  const tw = words(t); if (!tw.length) return 0;
  let best = 0, bestScore = 0, tied = [];
  for (const r of DATA.rules) {
    let score = 0;
    for (const h of r.handles) { const hn = norm(h); if (hn === t) score = Math.max(score, 10); else if (t.length >= 5 && hn.includes(t)) score = Math.max(score, 6); else if (hn.length >= 5 && t.includes(hn)) score = Math.max(score, 7); }
    if (norm(r.name) === t) score = 10;
    const nw = new Set([...words(r.name), ...r.handles.flatMap(words)]);
    // a word spelled right counts more than one a typo away ("price" is not "prime")
    const hit = tw.reduce((a, w) => a + (nw.has(w) ? 1 : [...nw].some((x) => slip(w, x)) ? 0.6 : 0), 0);
    // words from the rule's own name break a tie ("both ways" is rule 8's name, and only an echo of rule 17's)
    const own = new Set(words(r.name)), named = tw.filter((w) => own.has(w)).length;
    score = Math.max(score, hit ? 2 + 3 * hit / tw.length + hit * 0.5 + named * 0.25 : 0);
    if (score > bestScore) { best = r.n; bestScore = score; tied = [r.n]; } else if (score && score === bestScore) tied.push(r.n);
  }
  if (bestScore < 3) return 0;
  return tied.length > 1 && tied.includes(target) ? target : best;
}

// ---------- making a problem ----------
const held = (me, n) => !!me?.lanterns?.[ruleId(n)];
// remember the last few situations shown for a rule, so the bank doesn't repeat itself soon
function fresh(me, r, kind, count, R) {
  const seen = (me.ruleSeen ||= {})[r.id + kind] ||= [];
  const all = [...Array(count).keys()];
  const open = all.filter((i) => !seen.includes(i));
  const i = R.pick(open.length ? open : all);
  seen.push(i); while (seen.length > Math.min(5, count - 1)) seen.shift();
  return i;
}

// the hint is a case the player has seen: Ines's second case for a rule she taught, the November case for the rest
let seenCase = () => false;
function spot(r, s, level, extra = {}) {
  const name = r.name, two = r.case2 && !seenCase(r);
  return {
    part: 'rule', level, target: r.n, ask: lined(s.s), here: s.here, sub: 'Which rule? Say its first move here out loud, then type a word or two of its name, or leave it blank to see it.',
    hint: two ? { case: r.case2, solved: r.solved2 } : { case: r.case, solved: r.solved },
    check(v) {
      if (v.n === r.n) return { ok: true, note: `Yes: ${name}.` };
      if (!v.n && v.typed) return { ok: false, tag: 'faded', unread: true };
      const said = BY_N.get(v.n);
      if (extra.lure && v.n === extra.lure.n) return { ok: false, tag: 'wrong-story', why: `That's the look-alike, <b>${extra.lure.name}</b>. This one is <b>${name}</b>. ${extra.why}` };
      if (said) return { ok: false, tag: 'wrong-story', why: `You named <b>${said.name}</b>. This one is <b>${name}</b>.<br>Here: ${s.here}` };
      return { ok: false, tag: 'faded', why: `It's <b>${name}</b>.<br>Here: ${s.here}` };
    },
    ...extra,
  };
}

function keyCard(r) {
  return {
    part: 'rule', level: 1, target: r.n, ask: lined(r.key), sub: 'Which rule fits this kind of situation? Say its move out loud, then type a word or two of its name, or leave it blank to see it.',
    here: r.lines.join(' '), hint: { case: r.case, solved: r.solved },
    check(v) { return v.n === r.n ? { ok: true, note: `Yes: ${r.name}.` } : !v.n && v.typed ? { ok: false, tag: 'faded', unread: true } : { ok: false, tag: v.n ? 'wrong-story' : 'faded', why: `It's <b>${r.name}</b>. ${r.lines.join(' ')}` }; },
  };
}

const chainsOf = (r, me) => DATA.chains.filter((c) => c.uses?.includes(r.n) && c.uses.length >= 2 && c.uses.every((u) => held(me, u)));
function chainFor(r, me, R) {
  // Ted, 11/10: puzzles of one or two rules are too easy and boring. Three or more whenever there are any.
  const all = chainsOf(r, me), three = all.filter((c) => c.uses.length >= 3);
  const ok = three.length ? three : all;
  if (!ok.length) return null;
  const hard = ok.filter((c) => c.hard);
  const pool = hard.length && R.chance(0.7) ? hard : ok;
  const seen = (me.chainSeen ||= []);
  const open = pool.filter((c) => !seen.includes(c.id));
  const c = R.pick(open.length ? open : pool);
  seen.push(c.id); while (seen.length > 30) seen.shift();
  return c;
}
export function chainProblem(c, r) {
  return {
    part: 'say', level: 4, chain: c.id, ask: lined(c.text),
    sub: 'Say the plan out loud, rule by rule: each rule, and what it gives here. No arithmetic needed.',
    points: c.steps.map((s) => (s.n ? `<b>${BY_N.get(s.n).name}:</b> ${s.gives}` : s.gives) + (s.more.length ? `<small>${s.more.join(' ')}</small>` : '')),
    probe: r ? (r.spots.length ? spot(r, r.spots[0], 2) : keyCard(r)) : undefined,
  };
}

function gen(r) {
  return function (level, R, me) {
    me = me || {};
    seenCase = (x) => !!me.lanterns?.[x.id]?.seeded;
    const spots = r.spots;
    if (level === 4) { const c = chainFor(r, me, R); if (c) return chainProblem(c, r); }
    if (!spots.length || level <= 1) return keyCard(r);
    if (level === 2) return spot(r, spots[fresh(me, r, 's', Math.min(5, spots.length), R)], 2);
    // level 3 (and 4 with no chain yet): a look-alike about a third of the time, when its lure is a rule already held
    const looks = r.looks.filter((l) => { const lure = BY_SRC.get(l.lure); return lure && held(me, lure.n); });
    if (looks.length && R.chance(level === 4 ? 0.6 : 0.33)) {
      const l = looks[fresh(me, r, 'l', looks.length, R)], lure = BY_SRC.get(l.lure);
      return spot(r, l, level, { lure, why: l.why });
    }
    return spot(r, spots[fresh(me, r, 's', spots.length, R)], level);
  };
}

export default DATA.rules.map((r) => ({
  id: r.id, n: r.n, name: r.name, subject: 'rules', family: 'ch' + r.ch, room: r.room, craft: 'rule', chapter: CHAPTER.get(r.ch),
  key: r.key, rule: r, match: matchRule, nameOf: (n) => BY_N.get(n)?.name || '', chains: (me) => chainsOf(r, me),
  say: `<span class="when">When: ${r.key}</span><br><b>${r.name}.</b><br>${r.lines.join('<br>')}`,
  story: { name: 'Example', tell: `${r.case} ${r.solved}` },
  gen: gen(r),
}));
