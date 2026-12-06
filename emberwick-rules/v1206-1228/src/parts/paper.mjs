// Things on paper that the kid keeps: a letter from someone in the valley, a page of the Company's book,
// and the journal that holds them all (LEARNING-DESIGN.md, section 15b).

import { el } from '../core/stage.mjs';
import { sfx } from '../core/audio.mjs';
import { setLive } from '../core/robot.mjs';
import { PEOPLE } from '../content/people.mjs';
import { rich } from '../content/kit.mjs';
import { letters, readLetter, signer, BOOK, nights, guessesOf, markPage, nextPage } from '../mind/nights.mjs';
import { dayOf, } from '../mind/scheduler.mjs';
import { now, state } from '../core/save.mjs';
import { LEAVES } from '../content/trails.mjs';

// one sheet of paper over the scene. Resolves when it is put away.
export function paper(root, { kicker, title, lines, sign = null, who = null, button = 'Put it away' }) {
  return new Promise((res) => {
    const sheet = el('div', { class: 'layer papers' });
    const shut = () => { sheet.remove(); sfx.page(); res(); };
    const P = who ? PEOPLE[who] : null;
    sheet.append(el('div', { class: 'shade', onclick: shut }),
      P ? el('img', { class: 'sender' + (P.small ? ' small' : ''), src: `../art/${P.art}.webp`, alt: P.name, draggable: 'false' }) : null,
      el('div', { class: 'page paper' + (P ? ' from' : '') },
        el('div', { class: 'kicker' }, el('span', { class: 'dot' }), el('span', { text: kicker })),
        title ? el('h3', { text: title }) : null,
        ...lines.map((t) => el('p', { html: rich(t) })),
        sign ? el('p', { class: 'sign', text: sign }) : null,
        el('div', { class: 'foot' }, el('span', { class: 'sp' }), el('button', { class: 'btn small', text: button, onclick: shut }))));
    root.appendChild(sheet); sfx.page();
    setTimeout(() => sheet.querySelector('.btn')?.focus({ preventScroll: true }), 60);
    setLive(shut);
  });
}

export const showLetter = async (root, l) => { await paper(root, { kicker: 'A letter at your door', lines: l.lines, sign: signer(l.from), who: l.from }); readLetter(l); };
export const showPage = async (root, p) => { await paper(root, { kicker: `The Company's book · opened on night ${p.n}`, title: p.title, lines: p.text, button: 'Close the book' }); markPage(p.id); };

const ago = (day) => { const d = dayOf(now()) - day; return d <= 0 ? 'tonight' : d === 1 ? 'last night' : `${d} nights ago`; };

// The journal: the pole, the letters kept, the kid's own guesses about the Beacon, and the Company's book.
export function journal(root) {
  return new Promise((res) => {
    const sheet = el('div', { class: 'layer papers' });
    const shut = () => { sheet.remove(); res(); };
    const n = nights(), ls = letters(), gs = guessesOf('beacon').slice().reverse(), np = nextPage();
    const lv = (state().dim?.leaves || []).filter((id) => LEAVES[id]);
    const col = (title, ...kids) => el('div', { class: 'jcol' }, el('h4', { text: title }), ...kids);
    const open = async (fn) => { sheet.classList.add('hide'); await fn(); sheet.classList.remove('hide'); };
    sheet.append(el('div', { class: 'shade', onclick: shut }), el('div', { class: 'page wide journal' },
      el('div', { class: 'kicker' }, el('span', { class: 'dot' }), el('span', { text: 'Your journal' }), el('span', { class: 'lv', text: n ? `${n} ${n === 1 ? 'notch' : 'notches'} on your pole` : 'Your pole is new' })),
      el('div', { class: 'jcols' },
        col('Letters', ls.length ? el('div', { class: 'jlist' }, ls.map((l) => el('button', { class: 'jrow' + (l.read ? '' : ' new'), onclick: () => open(() => showLetter(root, l)) }, el('b', { text: signer(l.from) }), el('small', { text: ago(l.day) })))) : el('p', { class: 'none', text: 'No letters yet. The first one comes the night after your first night.' })),
        col('The Beacon: what you think', gs.length ? el('div', { class: 'jlist' }, gs.map((g, i) => el('div', { class: 'jrow still' + (i ? ' old' : '') }, el('b', { text: g.text }), el('small', { text: (i ? 'you thought, ' : 'your guess, ') + ago(dayOf(g.t)) })))) : el('p', { class: 'none', text: 'Nobody knows why the Beacon went dark. When you hear a fact about it, your guess goes here.' }),
          el('h4', { class: 'sub', text: 'Her notebook' }),
          lv.length ? el('div', { class: 'jlist' }, lv.map((id) => el('button', { class: 'jrow', onclick: () => open(() => paper(root, { kicker: 'A leaf of the Head Lamplighter\'s notebook', title: LEAVES[id].title, lines: LEAVES[id].lines, button: 'Close the page' })) }, el('b', { text: LEAVES[id].title }), el('small', { text: 'found in the Dim' }))))
            : el('p', { class: 'none', text: 'She wrote everything down. Leaves of her notebook are still out on the roads.' })),
        col('The Company\'s book', el('div', { class: 'jlist' }, BOOK.map((p) => p.n <= n
          ? el('button', { class: 'jrow', onclick: () => open(() => showPage(root, p)) }, el('b', { text: p.title }), el('small', { text: `night ${p.n}` }))
          : el('div', { class: 'jrow locked' }, el('b', { text: p === np ? `Opens on night ${p.n}` : '· · ·' }), el('small', { text: p === np ? `${p.n - n} to go` : `night ${p.n}` })))))),
      el('div', { class: 'foot' }, el('span', { class: 'sp' }), el('button', { class: 'btn small', text: 'Close', onclick: shut }))));
    root.appendChild(sheet); sfx.page();
    setTimeout(() => sheet.querySelector('.foot .btn')?.focus({ preventScroll: true }), 60);
  });
}
