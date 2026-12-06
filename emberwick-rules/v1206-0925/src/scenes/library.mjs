// The Company's Library (LEARNING-DESIGN.md, section 26). Nell prints a book for every question the Company asks.
// Three shelves: questions the raffle drew, questions that were parked, and the nights already told.
// Reading here is open play: it never counts against anything, and nothing here runs out.

import { go, paint, el, image } from '../core/stage.mjs';
import { glow, flick, Moths, vignette, AMBER, GOLD, MOON } from '../fx/light.mjs';
import { state, save } from '../core/save.mjs';
import { talk } from '../core/talk.mjs';
import { sfx } from '../core/audio.mjs';
import { setLive } from '../core/robot.mjs';
import { gear } from '../core/settings.mjs';
import { paper } from '../parts/paper.mjs';
import { shelves, opened, wasRead } from '../mind/library.mjs';

// where each shelf sits in the painting: the row of books, and the painted spines the game's books glow on
const ROWS = {
  asked: { y: 141, plank: 203, xs: [470, 530, 600, 660, 850, 1030, 1090, 1150] },
  lot: { y: 288, plank: 348, xs: [480, 545, 610, 670, 820, 880, 950, 1130, 1200, 1260] },
  missed: { y: 424, plank: 481, xs: [480, 540, 610, 680, 1020, 1090, 1160, 1230] },
};
const LAMP = [1000, 548];
const NELL = { x: 1338, feet: 838, h: 520 };

const RIBBON = { first: 'Yours first', yours: 'You asked this', tomorrow: 'Tomorrow', soon: 'Being printed' };
function words(b) {
  const S = state(), kept = S.guesses?.[b.id];
  if (b.shelf === 'lot') return { sub: 'Parked in class. The answer is printed here.', button: wasRead(b) ? 'Read it again' : 'Read the answer' };
  if (b.shelf === 'missed') return { sub: 'A night that has been told. It plays the same as it did.', button: 'Hear it again' };
  if (b.state === 'first') return { sub: 'You asked this. Tonight it is yours alone. The whole Company gets it tomorrow.', button: 'Open it' };
  if (b.state === 'yours') return { sub: 'You asked this one.', button: wasRead(b) ? 'Open it again' : 'Open it' };
  if (b.state === 'tomorrow') return { sub: kept ? `It opens tomorrow. Your guess is kept: "${kept}"` : 'A lamplighter asked this today. Nell prints the answer tonight. It opens tomorrow.', button: kept ? null : 'Guess first', guess: true };
  if (b.state === 'soon') return { sub: 'Nell is still setting the type. Come back tomorrow.', button: null };
  return { sub: 'Asked by a lamplighter in the Company.', button: wasRead(b) ? 'Open it again' : 'Open it', fresh: !wasRead(b) };
}

export function library() {
  const moths = new Moths(5);
  let root, plaques, sheet = null, clock = 0, hover = null;
  let rows = shelves();

  const self = {
    needs: ['company-library', 'nell'],
    enter(r) {
      root = r;
      root.appendChild(el('div', { class: 'bar' },
        el('div', { class: 'where', html: 'The Company\'s Library<small>Every question gets a book</small>' }),
        el('button', { class: 'ghost', text: 'Lamp Street', onclick: leave }), gear()));
      plaques = el('div', { class: 'plaques' }); root.appendChild(plaques);
      root.appendChild(el('button', { class: 'nellspot', 'aria-label': 'Nell the printer', style: { left: NELL.x - 110 + 'px', top: NELL.feet - NELL.h + 'px', width: '220px', height: NELL.h + 'px' }, onclick: () => nell(true) }));
      build();
      const S = state();
      if (!S.seen['library']) { S.seen['library'] = { done: true }; save(); setTimeout(() => nell(false), 600); }
      else setLive(() => plaques.querySelector('button')?.click());
    },
    leave() { sheet?.remove(); },
    update(dt) { clock += dt; },
    draw(g, t) {
      paint(g, 'company-library', t, 3);
      // the table lantern is lit while the Library is open, and its light reaches the shelves
      const f = flick(t, 3, 0.16);
      glow(g, LAMP[0], LAMP[1], 560, 0.2 * f, AMBER); glow(g, LAMP[0], LAMP[1], 210, 0.5 * f, AMBER); glow(g, LAMP[0], LAMP[1] + 4, 46, 0.95 * f, GOLD);
      glow(g, 232, 300, 300, 0.1, MOON);
      // the game's books: one lit spine each. An unread one is brighter and breathes.
      for (const s of rows) {
        const R = ROWS[s.id];
        s.books.forEach((b, i) => {
          const x = R.xs[i % R.xs.length], fresh = (b.state === 'open' || b.state === 'yours' || b.state === 'first') && !wasRead(b) && b.shelf !== 'missed';
          const wait = b.state === 'tomorrow' || b.state === 'soon';
          const a = wait ? 0.3 + 0.12 * Math.sin(t * 1.3 + i) : fresh ? 0.62 + 0.2 * Math.sin(t * 2 + i * 1.7) : 0.3;
          glow(g, x, R.y, 54, a * (hover === s.id ? 1.25 : 1), wait ? MOON : GOLD); glow(g, x, R.y + 6, 20, a, wait ? MOON : GOLD);
        });
        if (hover === s.id) { glow(g, 880, R.plank, 520, 0.1, GOLD); }
      }
      const im = image('nell');
      if (im) {
        const h = NELL.h, w = h * im.width / im.height, bob = Math.sin(t * 0.9) * 2;
        g.save(); g.globalAlpha = 0.4; g.fillStyle = '#04050f'; g.beginPath(); g.ellipse(NELL.x, NELL.feet - 4, w * 0.42, 15, 0, 0, 7); g.fill(); g.restore();
        g.drawImage(im, NELL.x - w / 2, NELL.feet - h + bob, w, h);
      }
      moths.draw(g, t, 0.016, [[LAMP[0], LAMP[1]]]);
      vignette(g, 0.5);
    },
    key(e) { if (e.key === 'Escape' && sheet) closeSheet(); },
  };

  function leave() { sfx.page(); import('./town.mjs').then((m) => go(() => m.town())); }

  function build() {
    rows = shelves();
    plaques.innerHTML = '';
    for (const s of rows) {
      const R = ROWS[s.id];
      const fresh = s.books.filter((b) => (b.state === 'open' || b.state === 'yours' || b.state === 'first') && !wasRead(b) && s.id !== 'missed').length;
      const coming = s.books.filter((b) => b.state === 'tomorrow').length;
      const count = fresh ? `${fresh} new` : coming ? 'One for tomorrow' : s.books.length ? `${s.books.length} ${s.books.length === 1 ? 'book' : 'books'}` : 'Empty for now';
      const b = el('button', { class: 'plaque' + (fresh ? ' fresh' : ''), style: { top: R.plank - 25 + 'px' }, onclick: () => openShelf(s.id),
        onmouseenter: () => { hover = s.id; }, onmouseleave: () => { hover = null; }, onfocus: () => { hover = s.id; }, onblur: () => { hover = null; } },
        el('b', { text: s.name }), el('span', { text: count }));
      plaques.appendChild(b);
    }
  }

  async function nell(asked) {
    const n = rows.flatMap((s) => s.books).length;
    await talk('nell', asked
      ? ['Three shelves. Questions the Company asked, questions that got parked, and the nights already told.', n ? 'Pick a shelf. The lit books are yours to open.' : 'Nothing printed yet. Ask something in class.']
      : ['Mind the wet ink. I\'m Nell. I print a book for every question the Company asks.', 'A question gets drawn in class. I print the answer that night.', { text: 'The one who asked reads it first. Everyone else, the day after.', law: true }, 'Pick a shelf.']);
    setLive(() => plaques.querySelector('button')?.click());
  }

  function closeSheet() { sheet?.remove(); sheet = null; sfx.page(); build(); setLive(() => leave()); }

  function openShelf(id) {
    sheet?.remove();
    const s = shelves().find((x) => x.id === id);
    const list = el('div', { class: 'booklist' });
    let first = null;
    for (const b of s.books) {
      const w = words(b);
      const act = w.button ? el('button', { class: 'btn small', text: w.button, onclick: () => (w.guess ? guess(b, card) : read(b)) }) : null;
      if (act && !first && !w.guess) first = act;
      const card = el('div', { class: 'bookcard ' + b.state + (w.fresh ? ' fresh' : '') },
        el('i', { class: 'spine' }),
        el('div', { class: 'txt' },
          RIBBON[b.state] || w.fresh ? el('span', { class: 'ribbon', text: RIBBON[b.state] || 'New' }) : null,
          el('b', { text: b.title }), el('span', { class: 'sub', text: w.sub })),
        act);
      list.appendChild(card);
    }
    if (!s.books.length) list.appendChild(el('p', { class: 'none', text: s.empty }));
    const shut = el('button', { class: 'ghost dark', text: 'Back to the shelves', onclick: closeSheet });
    sheet = el('div', { class: 'layer shelfsheet' }, el('div', { class: 'shade', onclick: closeSheet }),
      el('div', { class: 'page shelfpage' },
        el('div', { class: 'kicker' }, el('span', { class: 'dot' }), el('span', { text: 'The Company\'s Library' })),
        el('h3', { text: s.name }), list,
        el('div', { class: 'foot' }, el('span', { class: 'sp' }), shut)));
    root.appendChild(sheet); sfx.page();
    setTimeout(() => (first || shut).focus({ preventScroll: true }), 60);
    setLive(() => (first || shut).click());
  }

  // tomorrow's book: the question is the cliffhanger, and a guess made tonight is kept for when it opens
  function guess(b, card) {
    const S = state();
    const ta = el('textarea', { class: 'guessbox', rows: '2', maxlength: '140', placeholder: 'My guess is…', 'aria-label': 'Your guess' });
    const keep = el('button', { class: 'btn small', text: 'Keep my guess', onclick: () => {
      const text = ta.value.trim().replace(/\s+/g, ' '); if (!text) { ta.focus(); return; }
      S.guesses = S.guesses || {}; S.guesses[b.id] = text; save(); sfx.kindle?.(); openShelf(b.shelf);
    } });
    card.querySelector('.btn')?.remove();
    card.querySelector('.txt').append(el('div', { class: 'guessrow' }, ta, keep));
    setTimeout(() => ta.focus({ preventScroll: true }), 40);
    setLive(() => { ta.value = 'It pushes the hot air away.'; keep.click(); });
  }

  async function read(b) {
    opened(b);
    if (b.answer) {
      await paper(root, { kicker: 'From the Parking Lot', title: b.title, lines: b.answer, sign: 'Printed by Nell', button: 'Back on the shelf' });
      openShelf(b.shelf);
      return;
    }
    sheet?.remove(); sheet = null;
    const back = () => go(() => library());
    const S = state();
    const { lesson } = await import('../film/lesson.mjs');
    go(() => lesson(b.lesson, { plain: b.shelf === 'missed', onDone: back, onLeave: back, vars: { kept: S.guesses?.[b.id] || '', asker: b.guess || '', mine: b.state === 'first' || b.state === 'yours' ? 1 : 0 } }));
  }

  return self;
}
