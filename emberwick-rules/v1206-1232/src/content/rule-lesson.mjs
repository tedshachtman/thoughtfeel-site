// A lesson for one of Ted's rules, built as a script for the lesson player (film/lesson.mjs). Ted, 12/6: "I just want
// to learn rules. But like on Emberwick with high quality lessons. And then... I make versions of my own and I reason
// about them... it doesn't like do all this stuff that it has for the kids." So a lesson teaches, and then asks him to
// think; nothing in it is checked.
//
// The parts, in order (Classroom DNA: examples before the rule, the rule told plainly, then the same story elsewhere):
//   case   the rule's first case on a slip, worked out loud
//   rule   When I see ... / I ..., tied by a thread; the rule's name and its lines
//   why    why the rule holds
//   same   a second case from another place; its parts matched to the first's; the one story both tell
//   edge   where the rule stops; a look-alike, when its look-alike rule is one he already has
//   own    his own version, and two questions to reason about (THINK: an optional box, never required)
//   keep   the rule in one line, and the lantern goes home
// The words come from lessons/rules-game/emberwick/lessons-*.json, through tools/rules-pack.mjs.

import { RULE_DATA, BY_N } from './rules.mjs';

const BY_SRC = new Map(RULE_DATA.rules.map((r) => [r.src, r]));
export const lessonId = (r) => `rule-${String(r.n).padStart(2, '0')}`;

// a line of a script holds one beat; keep the words from being read as script
const clean = (s) => String(s || '').replace(/\s+/g, ' ').replace(/ \| /g, ' / ').replace(/[{}]/g, '').replace(/\[\[/g, '[').trim();
const sentences = (s) => clean(s).split(/(?<=[.?!])\s+(?=[A-Z0-9"“])/);
// sentences said in twos while short, so the Next button isn't pressed for every few words
function chunks(text, max = 24) {
  const out = [];
  for (const s of sentences(text)) {
    const last = out[out.length - 1];
    if (last && (last + ' ' + s).split(' ').length <= max) out[out.length - 1] = last + ' ' + s; else out.push(s);
  }
  return out;
}

export function ruleScript(r) {
  const x = r.lesson;
  if (!x) return null;
  const L = [];
  const say = (t, pose) => L.push(`SAY ines${pose ? ' pose=' + pose : ''} | ${clean(t)}`);
  L.push(`LESSON ${lessonId(r)}`, `TITLE ${clean(r.name)}`, 'MENTOR ines', 'ART shop-clock', '');

  L.push('PART case | A case');
  L.push('SHOT shop-clock still cam=900,400,1.18 bars=1 dark=.34 fade=1.2', 'ILLUS craft', 'MOTHS 3', 'CAM to=800,450,1 in=5 e=soft nowait',
    'ENTER ines from=left at=250,892 h=540 pose=base in=1.8');
  x.need.forEach((t, i) => say(t, i === 0 ? 'talk' : null));
  L.push(`DO slip c1 at=960,250 w=860 size=30 | ${clean(r.case)}`);
  x.walk.forEach((t, i) => say(t, i === 0 ? 'talk' : null));

  L.push('', 'PART rule | The rule', 'DO clear');
  L.push(`DO slip see at=700,270 w=470 size=34 rot=-2 tint=blue | When I see // ${clean(x.see)}`);
  L.push(`DO slip do at=1210,290 w=450 size=34 rot=2 tint=gold | I ${clean(x.do)}`);
  L.push('DO thread see do sag=50');
  say(`This rule is called ${r.name}.`, 'talk');
  r.lines.forEach((t) => say(t));

  L.push('', 'PART why | Why it holds');
  x.why.forEach((t, i) => say(t, i === 0 ? 'talk' : null));

  L.push('', 'PART same | Same story', 'DO clear');
  L.push(`DO slip a at=720,250 w=540 size=25 rot=-1 tint=blue | ${clean(r.case)}`);
  L.push(`DO slip b at=1260,260 w=540 size=25 rot=1 tint=gold | ${clean(r.case2)}`);
  say('The first case, and a second one from another place.', 'talk');
  chunks(r.solved2).forEach((t) => say(t));
  L.push('DO clear');
  x.map.forEach(([p, q], i) => {
    const y = 190 + i * 150;
    L.push(`DO slip m${i}a at=740,${y} w=430 size=28 rot=-1 tint=blue | ${clean(p)}`);
    L.push(`DO slip m${i}b at=1230,${y + 8} w=430 size=28 rot=1 tint=gold | ${clean(q)}`);
    L.push(`DO thread m${i}a m${i}b sag=18`);
  });
  say('Different things. Same story.', 'glad');
  say(x.story, 'talk');

  L.push('', 'PART edge | Where it stops', 'DO clear');
  x.edge.forEach((t, i) => say(t, i === 0 ? 'talk' : null));
  // a look-alike, only when the rule it looks like is one he has already been taught
  const look = r.looks.find((l) => { const o = BY_SRC.get(l.lure); return o && o.n < r.n; });
  if (look) {
    const lure = BY_SRC.get(look.lure);
    L.push(`DO slip lk at=960,250 w=860 size=28 | ${clean(look.s)}`);
    say(`This one looks like ${lure.name}.`, 'talk');
    say(look.why);
    say(`So it is still ${r.name}. ${look.here}`);
  }

  L.push('', 'PART own | Yours', 'DO clear');
  L.push('THINK ines key=own | Make a version of your own, from a place you know well. Say the situation. Then say the rule\'s move in it.');
  x.think.forEach((t, i) => L.push(`THINK ines key=think${i + 1} | ${clean(t)}`));

  L.push('', 'PART keep | Keep it', 'HAND x=1474 up=.9 power=0 wait', `LAW | ${clean(x.law)}`, 'HAND flare power=1');
  say('Take it home and give it a place.', 'glad');
  L.push('DONE');
  return L.join('\n');
}

export { BY_N };
