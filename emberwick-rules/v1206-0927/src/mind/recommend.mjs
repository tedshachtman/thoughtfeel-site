// When a miss calls for a craft, the person whose craft it is says so, by name (LEARNING-DESIGN.md, section 14).
// The mistake picks the mentor: a wrong answer is tagged by what made it (content files), and how it was given
// (too fast, or marked sure) matters as much as what it was. A craft is named only once the kid has learned it;
// before that the same advice comes in plain words. `move` is what the mend does differently because of it.

import { PEOPLE, CRAFTS } from '../content/people.mjs';
import { state, log, save } from '../core/save.mjs';
import { RULES as RULE_PACK } from '../core/pack.mjs';

// In Ted's rules copy the mentor for a missed rule is Ines, whose machines all run on rules.
const INES = {
  'wrong-story': 'Two of your rules got crossed. Look at what the situation hands you. Then ask which rule starts from that.',
  faded: 'That rule has gone dim. That is how rules are. Look at its card once, then try a fresh case.',
  'felt-bright': 'It felt bright, and it flickered. Look at its card once, then try a fresh case.',
};

const QUICK = { frac: 4500, number: 3500, text: 3500, choice: 2600 };

const RULES = [
  { when: (o) => o.sure === 'sure' || o.tag === 'felt-bright', who: 'wren', craft: 'close-the-book',
    line: 'You marked that one sure, and it wasn\'t there. That\'s a light that only felt bright. The one way to know is to close the book and check.' },
  { when: (o, p) => o.ms < (QUICK[p.part || 'frac'] || 3000), who: 'kofi', craft: 'run-it', move: (p) => (p.est ? 'estimate' : null),
    line: 'That one left the dock in a hurry. Before the numbers, run it in your head: about how big should the answer be?' },
  { when: (o) => o.tag === 'no-picture', who: 'tomas', craft: 'picture-it-first', move: (p) => (p.pic?.rows?.length === 2 && p.pic.rows.every((r) => r.recut) ? 'picture' : null),
    line: 'The numbers got used before anyone looked at the pieces. Picture it first: are these pieces the same size?' },
  { when: (o) => o.tag === 'wrong-story', who: 'sola', craft: 'same-story', move: (p) => (p.kind ? 'story' : null),
    line: 'Careful work, on the wrong story. Before the numbers, ask what is happening here. Which story is it?' },
  { when: (o) => o.tag === 'faded', who: 'june', craft: 'make-it-stick',
    line: 'That one has faded. Every light does. Look at its story once more and hang the idea on something you can see.' },
  { when: (o) => o.tag === 'compute', who: 'ines', craft: null,
    line: 'Your thinking was right. One small gear slipped in the counting. That\'s the easy kind to fix.' },
];

export function recommend(out, p) {
  const S = state();
  if (RULE_PACK) {
    const line = INES[out.tag] || INES.faded;
    log('mentor', { who: 'ines', craft: null, named: 0, move: '', idea: p.idea, tag: out.tag });
    return { who: 'ines', name: PEOPLE.ines.name, first: 'Ines', craft: null, craftName: null, phrase: null, line, move: null };
  }
  const rule = RULES.find((r) => r.when(out, p));
  if (!rule) return null;
  const known = !!(rule.craft && S.crafts?.[rule.craft]);
  if (known) { const c = S.crafts[rule.craft]; c.used = c.used || {}; c.used[p.subject || 'all'] = (c.used[p.subject || 'all'] || 0) + 1; save(); }
  const rec = { who: rule.who, name: PEOPLE[rule.who].name, first: PEOPLE[rule.who].name.split(' ').find((w) => !/^(Captain|Grandmother|Doctor)$/.test(w)), craft: known ? rule.craft : null, craftName: known ? CRAFTS[rule.craft].name : null, phrase: known ? CRAFTS[rule.craft].phrase : null, line: rule.line, move: rule.move ? rule.move(p) : null };
  log('mentor', { who: rec.who, craft: rule.craft, named: known ? 1 : 0, move: rec.move || '', idea: p.idea, tag: out.tag });
  return rec;
}

// where each mentor's face is in their picture: across, down (fractions of the picture)
export const FACE = { wren: [0.54, 0.14], kofi: [0.51, 0.13], tomas: [0.41, 0.13], sola: [0.44, 0.135], june: [0.44, 0.16], ines: [0.51, 0.14], marta: [0.5, 0.13] };
