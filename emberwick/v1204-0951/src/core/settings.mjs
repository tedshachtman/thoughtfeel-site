// Settings: a small gear any scene can show. Two choices, in a kid's words, and both can be changed back at any time.
import { el, stage } from './stage.mjs';
import { sfx, setMuted, isMuted } from './audio.mjs';
import { isAuto, setAuto } from './prefs.mjs';

let open = null;
export const settingsOpen = () => !!open;

function pair(title, sub, choices, get, set) {
  const row = el('div', { class: 'setrow' }, el('div', { class: 'what' }, el('b', { text: title }), el('span', { text: sub })));
  const btns = choices.map(([value, label, hint]) => el('button', {
    class: 'setopt', 'aria-pressed': 'false',
    onclick: () => { set(value); sfx.pick(); mark(); },
  }, el('b', { text: label }), el('span', { text: hint })));
  const mark = () => btns.forEach((b, i) => { const on = choices[i][0] === get(); b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); });
  mark();
  row.appendChild(el('div', { class: 'opts' }, btns));
  return row;
}

export function openSettings() {
  if (open) return;
  const shut = () => { open?.remove(); open = null; removeEventListener('keydown', key, true); sfx.tap(); };
  const key = (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); shut(); } };
  const done = el('button', { class: 'btn small', text: 'Done', onclick: shut });
  open = el('div', { class: 'settings', role: 'dialog', 'aria-label': 'Settings', onclick: (e) => { if (e.target === open) shut(); } },
    el('div', { class: 'setcard' },
      el('h3', { text: 'Settings' }),
      pair('The story', 'How the words go by.', [
        [false, 'Wait for me', 'Each line stays until I press Next.'],
        [true, 'Play by itself', 'The lines go on without me.'],
      ], isAuto, setAuto),
      pair('Sound', 'Bells, pages and voices.', [
        [false, 'On', 'I can hear the valley.'],
        [true, 'Off', 'Everything is quiet.'],
      ], isMuted, setMuted),
      el('div', { class: 'row' }, done)));
  stage.ui.appendChild(open);
  addEventListener('keydown', key, true);
  sfx.page?.();
  setTimeout(() => done.focus({ preventScroll: true }), 60);
}

// the gear itself; a scene puts it where it has room
export const gear = (cls = '') => el('button', { class: 'ghost gear ' + cls, 'aria-label': 'Settings', title: 'Settings', onclick: (e) => { e.stopPropagation(); openSettings(); },
  html: '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path fill="currentColor" d="M19.4 13a7.6 7.6 0 0 0 0-2l2-1.6-2-3.4-2.4 1a7.4 7.4 0 0 0-1.7-1L15 3.5h-4l-.4 2.5a7.4 7.4 0 0 0-1.7 1l-2.4-1-2 3.4 2 1.6a7.6 7.6 0 0 0 0 2l-2 1.6 2 3.4 2.4-1c.5.4 1.1.7 1.7 1l.4 2.5h4l.4-2.5c.6-.3 1.2-.6 1.7-1l2.4 1 2-3.4-2-1.6ZM13 15.2a3.2 3.2 0 1 1 0-6.4 3.2 3.2 0 0 1 0 6.4Z"/></svg>' });
