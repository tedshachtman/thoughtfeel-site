// People talking: a painted figure and a page of speech. One or two short sentences a bubble.
// A tap or Space finishes the line, then moves on. Every line can be read aloud.

import { el, layer } from './stage.mjs';
import { sfx, speak, hush } from './audio.mjs';
import { rich, plain } from '../content/kit.mjs';
import { PEOPLE } from '../content/people.mjs';
import { setLive } from './robot.mjs';

let live = null, endLive = null;
// a scene change closes whoever is talking, so a page of speech never rides along into the next scene
export function endTalk() { endLive?.(); }

// lines: strings, or { text, law: true }.  Resolves with the id of the chosen action, or undefined.
export function talk(who, lines, { actions = null, side = 'left', voice = false } = {}) {
  const person = PEOPLE[who];
  return new Promise((resolve) => {
    endLive?.();
    const root = live = layer('talking');
    const line = el('div', { class: 'line' });
    const next = el('div', { class: 'next', text: '▸' });
    const acts = el('div', { class: 'acts hide' });
    const bubble = el('div', { class: 'bubble', role: 'dialog', 'aria-live': 'polite' }, el('div', { class: 'name', text: person.name }), line, acts, next);
    const fig = el('img', { class: 'who' + (person.small ? ' small' : ''), src: `../art/${person.art}.webp`, alt: person.name, draggable: 'false' });
    root.appendChild(el('div', { class: 'talk ' + (side === 'right' ? 'right' : '') }, fig, bubble));
    let i = 0, typing = null, full = '';

    function show() {
      const item = lines[i], text = typeof item === 'string' ? item : item.text;
      full = rich(text);
      line.innerHTML = '';
      const span = el('span', { class: item.law ? 'law' : '' });
      line.appendChild(span);
      // type by words so markup never shows half-open
      const words = text.split(' '); let k = 0;
      clearInterval(typing);
      typing = setInterval(() => {
        k++; span.innerHTML = rich(words.slice(0, k).join(' '));
        if (k % 2 === 0) sfx.talk(k + who.length);
        if (k >= words.length) finish();
      }, 55);
      if (voice) speak(plain(text));
      next.classList.remove('hide'); acts.classList.add('hide');
      setLive(() => { if (typing) finish(); if (i === lines.length - 1 && actions) acts.querySelector('button')?.click(); else step(); });
    }
    function finish() {
      clearInterval(typing); typing = null;
      line.firstChild.innerHTML = full;
      if (i === lines.length - 1 && actions) {
        acts.innerHTML = ''; next.classList.add('hide'); acts.classList.remove('hide');
        actions.forEach(([id, label, primary], n) => { const b = el('button', { class: primary === false ? 'ghost dark' : 'btn small', text: label, onclick: (e) => { e.stopPropagation(); end(id); } }); acts.appendChild(b); if (n === 0) setTimeout(() => b.focus(), 30); });
      }
    }
    function step() {
      if (typing) return finish();
      if (i === lines.length - 1) { if (!actions) end(); return; }
      i++; sfx.tap(); show();
    }
    function end(id) { clearInterval(typing); removeEventListener('keydown', key, true); hush(); root.remove(); if (live === root) { live = null; endLive = null; } resolve(id); }
    function key(e) { if (e.key === ' ' || e.key === 'Enter') { if (document.activeElement?.tagName === 'BUTTON' && acts.contains(document.activeElement)) return; e.preventDefault(); e.stopPropagation(); step(); } }
    bubble.addEventListener('click', step);
    fig.addEventListener('click', step);
    addEventListener('keydown', key, true);
    endLive = () => end();
    show();
  });
}
