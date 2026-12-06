// Emberwick. Start here.
import { go, load } from './core/stage.mjs';
import { unlock } from './core/audio.mjs';
import { state, flag, reset, shift, now } from './core/save.mjs';
import { demoHouse, eveningHouse } from './mind/play.mjs';
import { town } from './scenes/town.mjs';
import { house } from './scenes/house.mjs';
import { robot } from './core/robot.mjs';
import { lesson } from './film/lesson.mjs';

addEventListener('pointerdown', unlock, { once: false });
addEventListener('keydown', unlock, { once: false });

async function boot() {
  if (flag('reset')) reset();
  const S = state();
  // Until the first-week lessons are in, a new save starts in a house a month into the year, so the game can be seen.
  const les = new URLSearchParams(location.search).get('lesson');
  // ?evening=1 is one ordinary January evening: rounds at home, then tonight's episode. Add &reset to start it over.
  const evening = flag('evening');
  if (evening) { if (!S.evening || !S.nights) eveningHouse(); }
  else if (flag('demo') || (!les && !Object.keys(S.lanterns).length)) demoHouse();
  await document.fonts.ready.catch(() => {});
  await load(['town', 'wren', 'lantern']);
  const to = new URLSearchParams(location.search).get('to');
  if (les) go(() => lesson(les), { fade: false });
  else if (to === 'night') import('./scenes/night.mjs').then((m) => go(() => m.night(), { fade: false }));
  else if (to === 'dim') import('./scenes/dim.mjs').then((m) => go(() => m.dim(), { fade: false }));
  else if (to === 'house' || evening) go(() => house(), { fade: false });
  else go(() => town({ title: !flag('skip') }), { fade: false });
}
boot();

// for testing from the console: GAME.shift(2) moves the clock two days on
window.GAME = { state, shift, now, reset, go, town, house, demoHouse, eveningHouse, robot, lesson };
import('./parts/bulb.mjs').then((m) => { window.GAME.learn = m.bulbLearn; });
// GAME.auto(0.8) answers every page by itself, right 80% of the time, and presses Mend it. For playtests.
window.GAME.auto = (rate = 1, ms = 350) => setInterval(() => { robot(Math.random() < rate); }, ms);
