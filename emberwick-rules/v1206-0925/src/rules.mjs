// Ted's own Emberwick: his house, whose lanterns are the reasoning rules he is learning (Ted, 12/6/2026:
// "build my key value learning system for myself, essentially in a subset of Emberwick, so I can test out what
// it's like to learn and like play Emberwick and see if it actually works"). Same engine as the class's game:
// the scheduler, evening rounds, mends, Ines's new rules, chains, night's end. Its own save. Nothing leaves the device.
//   rules.html sets window.EMBERWICK_PACK = 'rules' before this loads.
import { go, load } from './core/stage.mjs';
import { unlock } from './core/audio.mjs';
import { state, save, flag, reset, shift, now } from './core/save.mjs';
import { kindle, dayOf, dayStart, DAY } from './mind/scheduler.mjs';
import { robot } from './core/robot.mjs';
import { IDEAS } from './content/index.mjs';
import { ROOMS } from './content/rooms.mjs';
import { house } from './scenes/house.mjs';

addEventListener('pointerdown', unlock, { once: false });
addEventListener('keydown', unlock, { once: false });

// The ten rules Ted learned in the stories app (11/9 to 11/10/2026) come into the house as embers: lit once,
// a month ago, and long past due. The first evening's rounds are the honest test of what is left of them.
const OLD = 10;
function seed() {
  const S = state();
  if (Object.keys(S.lanterns).length) return;
  const born = new Date(2026, 10, 9, 20).getTime(), last = new Date(2026, 10, 10, 21).getTime();
  const next = {};
  for (const idea of Object.values(IDEAS).sort((a, b) => a.n - b.n).slice(0, OLD)) {
    const room = idea.room, spots = ROOMS[room].spots;
    const k = (next[room] = (next[room] ?? -1) + 1), spot = (k * 5) % spots.length;
    const l = kindle(idea.id, last, { room, spot });
    Object.assign(l, { born, step: 1, last, due: dayStart(dayOf(last) + 1), days: [dayOf(born)], lv: 2, tries: 1, right: 1, seeded: true });
    l.hist = [{ t: last, ok: 1, lv: 2 }];
    S.lanterns[idea.id] = l;
  }
  S.seen['lesson:first-light'] = { done: true, t: born };   // the house's own greeting runs from the first evening
  save();
}

async function boot() {
  if (flag('reset')) reset();
  document.documentElement.classList.add('solo');
  seed();
  try { navigator.storage?.persist?.(); } catch { /* not offered */ }   // ask the browser to keep the save
  await document.fonts.ready.catch(() => {});
  await load(['wren', 'lantern']);
  go(() => house(), { fade: false });
}
boot();

// for testing from the console: GAME.shift(2) moves the clock two days on
window.GAME = { state, shift, now, reset, go, house, robot };
window.GAME.auto = (rate = 1, ms = 350) => setInterval(() => { robot(Math.random() < rate); }, ms);
