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

// on the test server only, ?solo=first-light plays another lesson from this page
const id = (location.hostname === 'localhost' && param('solo')) || window.EMBERWICK_SOLO || param('solo') || 'ep-crossing';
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
        el('div', { class: 'jump' }, el('a', { href: '?learn', text: 'The strategy lessons, one at a time' }), el('a', { href: '?read', text: 'How am I supposed to read? The reading chapter' })))));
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
        el('div', { class: 'shelffoot' }, el('a', { href: location.pathname, text: 'The Crossing, the whole evening' }), el('span', { text: ' · ' }), el('a', { href: '?read', text: 'How am I supposed to read?' }))));
    },
    draw(g) { const im = image('valley-wide'); if (im) { g.drawImage(im, 0, 0, 1600, 900); g.fillStyle = 'rgba(6,8,30,.72)'; g.fillRect(0, 0, 1600, 900); } else backdrop(g); },
  };
}
function oneLesson(k) {
  return { enter() { setTimeout(() => bulbLearn(k, { back: 'All the lessons', done: () => { location.href = location.pathname + '?learn'; } }), 250); }, draw: backdrop };
}

// "How am I supposed to read?" (Ted, 12/5): the reading chapter, and a reading night.
//   ?read           the chapter's shelf: six lessons and the concept bubble lesson, in order
//   ?read=3         that lesson (also ?read=read-3)      ?read=night   a reading night
const CHAPTER = [
  { n: 1, id: 'read-1', name: 'Before the first line', sub: 'Set the bar. Look it over. Ask a question.', img: 'wren-book' },
  { n: 2, id: 'read-2', name: 'The gist and the shape', sub: 'Gist each part. Find how the article is built.', img: 'wren-think' },
  { n: 3, id: 'read-3', name: 'Stop where it matters', sub: 'A line that does not fit. A key fact. Something you could see.', img: 'wren-point' },
  { n: 4, id: 'bubble', name: 'Build a concept bubble', sub: 'The fourth way of thinking, used to read.', img: 'hesper-talk', place: 'pond-dusk', href: '?learn=bubble' },
  { n: 5, id: 'read-4', name: 'A new word: stop or go?', sub: 'Key words, and a teacher\'s question for each part.', img: 'wren-talk' },
  { n: 6, id: 'read-5', name: 'After the last line', sub: 'Close and answer. Say it. Make the word stick. Come back.', img: 'wren-proud' },
  { n: 7, id: 'read-6', name: 'On your own', sub: 'A whole article. Nobody names the moves.', img: 'wren-wave' },
];
const NIGHT = { place: 'company-library', img: 'wren-offer' };
const readId = (v) => (v === 'night' ? 'read-night' : /^[1-6]$/.test(v) ? 'read-' + v : v);
function chapter() {
  return {
    needs: ['valley-wide'],
    enter(root) {
      const done = (c) => (c.href ? !!state().strat?.bubble?.learned : !!state().seen?.['lesson:' + c.id]?.done);
      root.append(el('div', { class: 'shelfwall' },
        el('div', { class: 'shelfhead' }, el('div', { class: 'kick', text: 'Emberwick · the reading chapter' }), el('h2', { text: 'How am I supposed to read?' }),
          el('p', { text: 'What to do in your head before, while and after you read something on your own. Seven short lessons. After them, every page and every reading night asks for the moves, with less help each time.' })),
        el('div', { class: 'shelfgrid' }, CHAPTER.map((c, i) => el('a', { class: 'lcard' + (done(c) ? ' done' : ''), href: c.href || `?read=${c.n > 4 ? c.n - 1 : c.n}`, style: { animationDelay: 0.04 * i + 's' } },
          el('div', { class: 'lpic', style: { backgroundImage: `url(../art/${c.place || 'company-library'}.webp)` } }, el('img', { class: 'lwho', src: `../art/${c.img}.webp`, alt: '' })),
          el('b', { class: c.name.length > 26 ? 'long' : c.name.length > 22 ? 'mid' : '', text: `${c.n}. ${c.name}` }), el('span', { text: c.sub }), done(c) ? el('i', { text: 'done once' }) : null)),
          el('a', { class: 'lcard', href: '?read=night', style: { animationDelay: '.32s' } },
            el('div', { class: 'lpic', style: { backgroundImage: `url(../art/${NIGHT.place}.webp)` } }, el('img', { class: 'lwho', src: `../art/${NIGHT.img}.webp`, alt: '' })),
            el('b', { text: 'A reading night' }), el('span', { text: 'One article on your own. The help fades move by move.' }))),
        el('div', { class: 'shelffoot' }, el('a', { href: location.pathname, text: 'The Crossing, the whole evening' }), el('span', { text: ' · ' }), el('a', { href: '?learn', text: 'The strategy lessons' }))));
    },
    draw(g) { const im = image('valley-wide'); if (im) { g.drawImage(im, 0, 0, 1600, 900); g.fillStyle = 'rgba(6,8,30,.72)'; g.fillRect(0, 0, 1600, 900); } else backdrop(g); },
  };
}
const toChapter = () => { location.href = location.pathname + '?read' + (flag('mute') ? '&mute=1' : ''); };
function readLesson(v) { const rid = readId(v); go(() => lesson(rid, { from: param('at') || null, onDone: toChapter, onLeave: toChapter })); }

async function boot() {
  if (flag('reset')) reset();
  document.documentElement.classList.add('solo');
  await document.fonts.ready.catch(() => {});
  const [text] = await Promise.all([fetch(`src/content/lessons/${id}.txt`, { cache: 'no-store' }).then((x) => x.text()), load(['ferry-landing', 'lantern'])]);
  // for whoever is testing: ?taught=gist,why marks those moves as learned; ?taught=all marks every one; ?ut=yes answers the four-ways question
  if (param('taught') || param('ut')) { const R = await import('./film/reading.mjs'), A = await import('./content/articles.mjs'); if (param('taught')) R.taught(param('taught') === 'all' ? Object.keys(A.MOVES) : param('taught').split(',')); if (param('ut')) { R.RD().ut = param('ut'); } }
  if (flag('read')) { if (param('read')) readLesson(param('read')); else go(() => chapter(), { fade: false }); }
  else if (flag('learn')) go(() => (LEARN[param('learn')] ? oneLesson(param('learn')) : shelf()), { fade: false });
  else if (param('at')) play(); else go(() => title(parse(text)), { fade: false });
}
boot();
window.GAME = { state, reset, robot };
import('./parts/bulb.mjs').then((m) => { window.GAME.learn = m.bulbLearn; });
