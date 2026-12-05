// Every lantern the game knows, by id, and how to make a problem for one.
import fractions from './fractions.mjs';
import world from './world.mjs';
import pages from './pages.mjs';
import { rng } from './kit.mjs';

export const IDEAS = {};
for (const idea of [...fractions, ...world, ...pages]) IDEAS[idea.id] = idea;

export const SUBJECTS = { math: 'Math', science: 'Science', history: 'History', words: 'Words', craft: 'Crafts' };

// make one problem for an idea at a level; the seed lets a twin or a test make it again
export function problem(id, level, me, seed) {
  const idea = IDEAS[id];
  const R = rng(seed);
  const p = idea.gen(Math.max(1, Math.min(4, level)), R, me);
  p.idea = id; p.seed = R.seed; p.level = p.level || level;
  return p;
}
