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
import { bulbLearn } from './parts/bulb.mjs';
import { STRATS, LEARN, FILM } from './content/strategies.mjs';
import { PEOPLE } from './content/people.mjs';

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
          parts.map((p, i) => el('a', { href: `?at=${p.name}`, text: `${i + 1}. ${p.label}` }))),
        el('div', { class: 'jump' }, el('a', { href: '?learn', text: 'The strategy lessons, one at a time' })))));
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

// the strategy lessons by themselves (Ted, 12/4: "give me a link directly to the analogy lesson").
//   ?learn          the shelf: every strategy's own lesson
//   ?learn=same     that one lesson, straight away
const ORDER = ['same', 'run', 'picture', 'say', 'story', 'bubble', 'predict', 'why', 'close', 'explain', 'rule', 'amount', 'cause', 'model', 'learning'].filter((k) => LEARN[k]);
function shelf() {
  return {
    needs: ['valley-wide'],
    enter(root) {
      const done = (k) => !!state().strat?.[k]?.learned;
      root.append(el('div', { class: 'shelfwall' },
        el('div', { class: 'shelfhead' }, el('div', { class: 'kick', text: 'Emberwick · the strategy lessons' }), el('h2', { text: 'What should I be doing?' }),
          el('p', { text: 'One lesson for each strategy, each with the person in the valley who teaches it. In the game, the light bulb opens the one that fits the step you are on.' })),
        el('div', { class: 'shelfgrid' }, ORDER.map((k, i) => { const F = FILM[k] || {}; return el('a', { class: 'lcard' + (done(k) ? ' done' : ''), href: `?learn=${k}`, style: { animationDelay: 0.04 * i + 's' } },
          el('div', { class: 'lpic', style: { backgroundImage: `url(../art/${F.place}.webp)` } }, el('img', { class: 'lwho' + (F.who === 'pim' ? ' small' : ''), src: `../art/${F.img}.webp`, alt: '' })),
          el('b', { class: STRATS[k].name.length > 26 ? 'long' : '', text: STRATS[k].name }), el('span', { text: `${PEOPLE[F.who]?.name || ''}` }), done(k) ? el('i', { text: 'done once' }) : null); })),
        el('div', { class: 'shelffoot' }, el('a', { href: location.pathname, text: 'The Crossing, the whole evening' }))));
    },
    draw(g) { const im = image('valley-wide'); if (im) { g.drawImage(im, 0, 0, 1600, 900); g.fillStyle = 'rgba(6,8,30,.72)'; g.fillRect(0, 0, 1600, 900); } else backdrop(g); },
  };
}
function oneLesson(k) {
  return { enter() { setTimeout(() => bulbLearn(k, { back: 'All the lessons', done: () => { location.href = location.pathname + '?learn'; } }), 250); }, draw: backdrop };
}

async function boot() {
  if (flag('reset')) reset();
  document.documentElement.classList.add('solo');
  await document.fonts.ready.catch(() => {});
  const [text] = await Promise.all([fetch(`src/content/lessons/${id}.txt`, { cache: 'no-store' }).then((x) => x.text()), load(['ferry-landing', 'lantern'])]);
  if (flag('learn')) go(() => (LEARN[param('learn')] ? oneLesson(param('learn')) : shelf()), { fade: false });
  else if (param('at')) play(); else go(() => title(parse(text)), { fade: false });
}
boot();
window.GAME = { state, reset, robot };
import('./parts/bulb.mjs').then((m) => { window.GAME.learn = m.bulbLearn; });
