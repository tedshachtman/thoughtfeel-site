// The Library's rules (LEARNING-DESIGN.md, section 26). Pure: the room is scenes/library.mjs.
//   - a raffle lesson opens for its asker on day one and for everyone on day two (the classroom's early access);
//   - the day before it opens for you, you can see its question and who asked. That is the cliffhanger;
//   - a night's story is on the shelf once you have been told it, so replaying never skips ahead;
//   - reading here is open play. It never counts against anything and never blocks the night's episode.

import { state, save, log, now } from '../core/save.mjs';
import { dayOf } from './scheduler.mjs';
import { BOOKS, SHELVES } from '../content/library.mjs';

const q = new URLSearchParams(globalThis.location?.search || '');
export const me = () => { const S = state(); return q.get('me') || S.me?.code || null; };
const dayNo = (d, today) => (d === 'today' ? today : d === 'yesterday' ? today - 1 : d);

// 'open' | 'yours' (open, and you asked it) | 'first' (yours alone today) | 'tomorrow' (someone else's first day)
// | 'soon' (drawn, not built yet) | 'hidden'
export function stateOf(b, t = now()) {
  const S = state(), today = dayOf(t);
  if (b.after) return S.seen[b.after]?.done ? 'open' : 'hidden';
  if (b.shelf !== 'asked') return 'open';
  const d = dayNo(b.day, today), mine = !!b.by && b.by === me();
  if (d == null || today < d) return 'hidden';
  if (today === d) return mine ? (b.lesson ? 'first' : 'soon') : 'tomorrow';
  return b.lesson ? (mine ? 'yours' : 'open') : 'soon';
}
export const shelf = (id, t = now()) => BOOKS.filter((b) => b.shelf === id).map((b) => ({ ...b, state: stateOf(b, t) })).filter((b) => b.state !== 'hidden');
export const shelves = (t = now()) => SHELVES.map((s) => ({ ...s, books: shelf(s.id, t) }));
export function opened(b) { const S = state(); S.read = S.read || {}; S.read[b.id] = (S.read[b.id] || 0) + 1; log('library', { book: b.id }); save(); }
export const wasRead = (b) => !!state().read?.[b.id];
// what the town's sign says: something new counts only until it has been opened once
export function news(t = now()) { const all = SHELVES.flatMap((s) => shelf(s.id, t)); const fresh = all.filter((b) => (b.state === 'open' || b.state === 'yours' || b.state === 'first') && b.shelf !== 'missed' && !wasRead(b)); const coming = all.filter((b) => b.state === 'tomorrow'); return { fresh, coming }; }
