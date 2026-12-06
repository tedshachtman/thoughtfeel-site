// Thinking a rule through again, in Ted's rules copy (Ted, 12/6: "the way I'm going to study them is just like, I make
// versions of my own and I reason about them"). A lantern that has dimmed comes back this way, never as a puzzle:
//   1. the key, the kind of situation: he says the rule and its move out loud, then "Show me"
//   2. the rule, his last version beside it, and an optional box for a new version and why the rule holds in it;
//      he says whether he had the rule
// Nothing is typed unless he wants to (free words are never required, Ted 12/6). Resolves { ok, text }.

import { el, layer } from '../core/stage.mjs';
import { sfx } from '../core/audio.mjs';
import { setLive } from '../core/robot.mjs';
import { state } from '../core/save.mjs';
import { rich } from '../content/kit.mjs';
import { IDEAS } from '../content/index.mjs';

const lined = (s) => String(s).split(/(?<=[.?!])\s+(?=[A-Z0-9"“])/).join('<br>');

export function rethink(id, { kicker = 'Think again' } = {}) {
  const idea = IDEAS[id], r = idea.rule, S = state();
  const host = layer('asking'); host.appendChild(el('div', { class: 'shade' }));
  const page = (cls = '') => { host.querySelectorAll('.page').forEach((p) => p.remove()); const pg = el('div', { class: 'page ' + cls }); host.appendChild(pg); sfx.page(); return pg; };
  const kick = () => el('div', { class: 'kicker' }, el('span', { class: 'dot' }), el('span', { text: kicker }));
  const tap = (btn, v, res) => { btn.onclick = () => { sfx.tap(); res(v); }; };
  return new Promise(async (done) => {
    // 1. the key
    await new Promise((res) => {
      const pg = page(), go = el('button', { class: 'btn', text: 'Show me' });
      pg.append(kick(), el('p', { class: 'ask', html: rich(lined(r.key)) }),
        el('p', { class: 'sub', text: 'Which rule is this? Say it and its move out loud.' }),
        el('div', { class: 'foot' }, el('span', { class: 'sp' }), go));
      tap(go, 1, res); setLive(() => res(1)); setTimeout(() => go.focus({ preventScroll: true }), 60);
    });
    // 2. the rule, and a new version
    const notes = S.ruleNotes?.[id] || [];
    const last = [...notes].reverse().find((n) => n.key === 'own' || n.key === 'again');
    const ta = el('textarea', { class: 'hintta', placeholder: 'A new version, and why the rule holds in it (optional)', 'aria-label': 'a new version' });
    const ok = await new Promise((res) => {
      const pg = page('wide');
      const yes = el('button', { class: 'btn small', text: 'I had it' }), no = el('button', { class: 'ghost dark', text: 'I didn\'t' });
      pg.append(kick(),
        el('div', { class: 'rulecard' },
          el('div', { class: 'when' }, el('small', { text: 'When' }), el('p', { html: rich(lined(r.key)) })),
          el('div', { class: 'move' }, el('small', { text: 'The rule' }), el('h3', { text: r.name + '.' }), el('p', { html: rich(r.lines.join('<br>')) }))),
        last ? el('p', { class: 'sub lastver', html: `<b>Your last version:</b> ${rich(last.text)}` }) : null,
        el('p', { class: 'sub', text: last ? 'Make a new version, from a different place. Say why the rule holds in it.' : 'Make a version of your own. Say why the rule holds in it.' }), ta,
        el('div', { class: 'foot' }, el('span', { class: 'sp' }), no, yes));
      tap(yes, true, res); tap(no, false, res);
      setLive((right) => res(!!right)); setTimeout(() => yes.focus({ preventScroll: true }), 60);
    });
    const text = ta.value.trim();
    host.remove();
    done({ ok, text });
  });
}
