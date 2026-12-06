// Every lantern the game knows, by id, and how to make a problem for one.
import fractions from './fractions.mjs';
import world from './world.mjs';
import pages from './pages.mjs';
import { rng } from './kit.mjs';
import { RULES } from '../core/pack.mjs';

// Ted's own copy of the game holds only his rules (core/pack.mjs); the class's holds everything else.
export const IDEAS = {};
// (loaded only on that page, so the class's build never carries the rules)
for (const idea of RULES ? (await import('./rules.mjs')).default : [...fractions, ...world, ...pages]) IDEAS[idea.id] = idea;

export const SUBJECTS = { math: 'Math', science: 'Science', history: 'History', words: 'Words', craft: 'Crafts', rules: 'Rules' };

// make one problem for an idea at a level; the seed lets a twin or a test make it again
export function problem(id, level, me, seed) {
  const idea = IDEAS[id];
  const R = rng(seed);
  const p = idea.gen(Math.max(1, Math.min(4, level)), R, me);
  p.idea = id; p.seed = R.seed; p.level = p.level || level;
  return p;
}
