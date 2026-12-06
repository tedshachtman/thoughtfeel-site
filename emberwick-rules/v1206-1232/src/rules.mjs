// Ted's own Emberwick: his house, whose lanterns are the reasoning rules he is learning (Ted, 12/6/2026:
// "build my key value learning system for myself, essentially in a subset of Emberwick"). Later that day he changed
// what it is: "I just want to learn rules. But like on Emberwick with high quality lessons. And then I think the way
// I'm going to study them is just like, I make versions of my own and I reason about them... it doesn't like do all
// this stuff that it has for the kids." So: Ines teaches each rule in a lesson, in order (content/rule-lesson.mjs);
// each lesson ends with his own versions and questions to reason about; a lantern that dims is thought through again
// (parts/rethink.mjs). No puzzles, no rounds, no mends. Its own save. Nothing leaves the device.
//   rules.html sets window.EMBERWICK_PACK = 'rules' before this loads.
import { go, load } from './core/stage.mjs';
import { unlock } from './core/audio.mjs';
import { state, save, flag, reset, shift, now } from './core/save.mjs';
import { robot } from './core/robot.mjs';
import { house } from './scenes/house.mjs';

addEventListener('pointerdown', unlock, { once: false });
addEventListener('keydown', unlock, { once: false });

function seed() {
  const S = state();
  if (!S.seen['lesson:first-light']) { S.seen['lesson:first-light'] = { done: true, t: now() }; save(); }   // the house's greeting runs from the start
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
