// One lesson, published by itself, so it can be tried on a phone (Ted, 12/4: "publish the things you want me to
// test"). The page opens on a title card, plays the one lesson, and ends on a card. It never enters the town or
// the house, so nothing that hasn't been rebuilt is reachable from here. Nothing leaves the device.
//   window.EMBERWICK_SOLO = 'ep-crossing' in the page, or ?solo=ep-crossing here.  ?at=<part> starts at that part.
import { W, H, go, load, el, image } from './core/stage.mjs';
import { unlock, sfx } from './core/audio.mjs';
import { state, flag, reset, param, now } from './core/save.mjs';
import { robot } from './core/robot.mjs';
import { parse } from './film/script.mjs';
import { lesson } from './film/lesson.mjs';

addEventListener('pointerdown', unlock, { once: false });
addEventListener('keydown', unlock, { once: false });

const id = window.EMBERWICK_SOLO || param('solo') || 'ep-crossing';
const home = () => { location.href = location.pathname + (flag('mute') ? '?mute=1' : ''); };
const backdrop = (g) => {
  const im = image('ferry-landing');
  if (im) g.drawImage(im, 0, 0, W, H);
  g.fillStyle = 'rgba(4,6,22,.62)'; g.fillRect(0, 0, W, H);
};

let began = 0;
function play() {
  began = now();
  go(() => lesson(id, { onDone: () => go(() => ending()), onLeave: home }));
}

// the title card: what this is, a Begin button, and a way to start at any part (for whoever is testing it)
function title(script) {
  const parts = script.beats.filter((b) => b.key === 'PART').map((b) => ({ name: b.pos[0], label: b.text }));
  return {
    enter(root) {
      root.append(el('div', { class: 'solo-end' }, el('div', { class: 'card' },
        el('div', { class: 'kick', text: 'Emberwick · one evening' }),
        el('h2', { text: script.meta.title || 'Tonight' }),
        el('p', { text: 'Kofi the ferryman has a tank of lamp oil and a river to cross. Help him work out what is left.' }),
        el('p', { class: 'soft', html: 'You will <b>type or say</b> your answers. Nothing here is graded.' }),
        el('div', { class: 'row' }, el('button', { class: 'btn', text: 'Begin', onclick: () => { sfx.tap(); play(); } })),
        el('div', { class: 'jump' }, el('span', { text: 'Or start at a part:' }),
          parts.map((p, i) => el('a', { href: `?at=${p.name}`, text: `${i + 1}. ${p.label}` }))))));
    },
    draw: backdrop,
  };
}

// the end card. The counts are for the teacher trying the page; they come from the same log every lesson keeps.
function ending() {
  const mine = state().log.filter((e) => e.t >= began);
  const ans = mine.filter((e) => e.type === 'answer');
  const first = ans.filter((e) => e.ok && (!e.how || e.how === 'first') && !e.help).length;
  const walked = mine.filter((e) => e.type === 'match').length;
  return {
    enter(root) {
      root.append(el('div', { class: 'solo-end' }, el('div', { class: 'card' },
        el('div', { class: 'kick', text: 'Emberwick' }),
        el('h2', { text: 'The crossing is lit.' }),
        el('p', { text: 'That was one evening. Kofi got home with one twelfth of a tank to spare.' }),
        el('p', { class: 'soft', text: `For the teacher: ${ans.length} answers were typed or built tonight. ${first} were right the first time. A story was matched part by part ${walked} ${walked === 1 ? 'time' : 'times'}.` }),
        el('div', { class: 'row' }, el('button', { class: 'btn', text: 'Play it again', onclick: () => { sfx.tap(); home(); } })))));
    },
    draw: backdrop,
  };
}

async function boot() {
  if (flag('reset')) reset();
  document.documentElement.classList.add('solo');
  await document.fonts.ready.catch(() => {});
  const [text] = await Promise.all([fetch(`src/content/lessons/${id}.txt`, { cache: 'no-store' }).then((x) => x.text()), load(['ferry-landing', 'lantern'])]);
  if (param('at')) play(); else go(() => title(parse(text)), { fade: false });
}
boot();
window.GAME = { state, reset, robot };
import('./parts/bulb.mjs').then((m) => { window.GAME.learn = m.bulbLearn; });
