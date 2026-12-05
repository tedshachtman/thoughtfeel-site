// Answers a kid MAKES (Ted, 12/4: nothing that is checked is picked from a few choices).
// Three ways to make one, and the card they sit on:
//   fillIn  numbers typed into blanks, on the keyboard or the pad on screen, so a phone needs no keyboard
//   words   a sentence typed or spoken (the device's own voice typing; the page records nothing)
//   tiles   a sentence or a matching built from tiles, with tiles that don't belong
// The whole answer is judged once, when the kid presses the button. Nothing here says which part was wrong,
// and a miss never takes a choice away. Guessing has to be slower than thinking: after a miss that came too
// fast to have been read, the next card holds its button for a few seconds.

import { el } from '../core/stage.mjs';
import { sfx } from '../core/audio.mjs';
import { rich, rng } from '../content/kit.mjs';
import { setLive } from '../core/robot.mjs';

const TOUCH = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
if (TOUCH) document.documentElement.classList.add('touch');

// The light bulb's card can sit on top of a lesson's card. Keys go only to the one on top.
export const onTop = (node) => !node.closest?.('.scene.asleep') && document.documentElement.classList.contains('bulb-open') === !!node.closest?.('.bulbcard');

// ---------- numbers in blanks ----------
// template: "{3/4} = [9]/12 and {1/3} = [4]/12"   [9] is a blank whose answer is 9; [5]/[12] is a fraction with two.
// check(values) may replace the plain "every blank equals its answer".
export function fillIn(template, check = null) {
  const cells = [], box = el('div', { class: 'fill' });
  let cur = 0, locked = false;
  const w = { el: el('div', { class: 'fillwrap' }), onchange: null };
  const show = () => cells.forEach((c, i) => { c.textContent = c.val; c.classList.toggle('on', i === cur && !locked); });
  const focus = (i) => { if (locked) return; cur = i; show(); };
  const mk = (ans) => { const c = el('button', { class: 'ncell', type: 'button', 'aria-label': 'a blank for a number' }); c.val = ''; c.ans = Number(ans); const i = cells.length; c.onclick = () => focus(i); cells.push(c); return c; };
  // three spaces in a template part it into groups; a line may break between groups, never inside one
  for (const piece of template.split(/\s{3,}/)) {
    const grp = el('span', { class: 'fgroup' }); box.appendChild(grp);
    const text = (s) => { if (s.trim()) grp.appendChild(el('span', { html: rich(s.trim()) })); };
    const re = /\{[^}]*\}|(\[\d+\]|\d+)\/(\[\d+\]|\d+)|\[(\d+)\]/g;
    let last = 0, m;
    while ((m = re.exec(piece))) {
      text(piece.slice(last, m.index)); last = re.lastIndex;
      if (m[0][0] === '{') text(m[0]);
      else if (m[3] != null) grp.appendChild(mk(m[3]));
      else if (m[1][0] === '[' || m[2][0] === '[') { const part = (t) => (t[0] === '[' ? mk(t.slice(1, -1)) : el('b', { text: t })); grp.appendChild(el('span', { class: 'fstack' }, part(m[1]), el('i'), part(m[2]))); }
      else text(m[0]);
    }
    text(piece.slice(last));
  }
  const type = (ch) => {
    if (locked || !cells.length) return;
    const c = cells[cur];
    if (ch === 'back') c.val = c.val.slice(0, -1); else if (c.val.length < 3) c.val += ch;
    show(); w.onchange?.();
  };
  const step = (d) => { cur = (cur + d + cells.length) % cells.length; show(); };
  const pad = el('div', { class: 'npad' }, [...'1234567890'].map((d) => el('button', { type: 'button', text: d, onclick: () => { sfx.pick(); type(d); } })),
    el('button', { type: 'button', class: 'bk', text: '⌫', 'aria-label': 'erase', onclick: () => type('back') }),
    cells.length > 1 ? el('button', { type: 'button', class: 'bk', text: 'next ▸', onclick: () => step(1) }) : null);
  const key = (e) => {
    if (locked || e.metaKey || e.ctrlKey || e.altKey || !onTop(w.el)) return;
    if (/^\d$/.test(e.key)) { type(e.key); e.preventDefault(); }
    else if (e.key === 'Backspace') { type('back'); e.preventDefault(); }
    else if (e.key === 'Tab' || e.key === '/' || e.key === 'ArrowRight' || e.key === 'ArrowDown') { step(e.shiftKey ? -1 : 1); e.preventDefault(); }
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { step(-1); e.preventDefault(); }
  };
  document.addEventListener('keydown', key, true);
  w.el.append(box, pad);
  Object.assign(w, {
    get: () => (cells.every((c) => c.val !== '') ? cells.map((c) => Number(c.val)) : null),
    ok: (v) => (check ? !!check(v) : cells.every((c, i) => c.ans === v[i])),
    focus() { show(); }, lock() { locked = true; show(); pad.classList.add('hide'); },
    mark(ok) { cells.forEach((c) => c.classList.add(ok ? 'ok' : 'no')); },
    fill(right) { cells.forEach((c) => { c.val = String(right ? c.ans : c.ans + 1); }); show(); w.onchange?.(); },
    dispose() { document.removeEventListener('keydown', key, true); },
  });
  show();
  return w;
}

// ---------- a sentence, typed or spoken ----------
export function words({ value = '', min = 2, placeholder = 'Your words go here…' } = {}) {
  const ta = el('textarea', { class: 'mwords', placeholder, 'aria-label': 'your answer', spellcheck: 'false', rows: 3, enterkeyhint: 'done' });
  ta.value = value;
  const w = { onchange: null };
  ta.addEventListener('input', () => w.onchange?.());
  const mic = el('div', { class: 'mic', html: TOUCH ? '<b>Say it out loud.</b> Tap the microphone on your keyboard and talk. Or type it.' : '<b>Say it out loud as you type it.</b> If your keyboard has a microphone key, press it and talk.' });
  Object.assign(w, {
    el: el('div', { class: 'mtext' }, ta, mic),
    get: () => (ta.value.trim().length >= min ? ta.value.trim() : null), ok: () => true,
    focus() { if (!TOUCH) ta.focus({ preventScroll: true }); }, lock() { ta.readOnly = true; }, mark() {},
    fill(right, good) { ta.value = right ? (good || 'yes') : 'zz qq '.repeat(Math.ceil(min / 6) + 1).trim(); w.onchange?.(); }, dispose() {},
  });
  return w;
}

// does this text say the idea? term: a word or a few words; it may start a longer word ("drop" hears "dropped")
// "4x3=12" and "12/4" are heard as "4 times 3 12" and "12 / 4": digits stand apart from letters and signs
const norm = (t) => ' ' + String(t).toLowerCase().replace(/[’‘]/g, '\'').replace(/(\d)\s*[x×*]\s*(?=\d)/g, '$1 times ').replace(/[×*]/g, ' times ')
  .replace(/(\d)(?=[a-z])/g, '$1 ').replace(/([a-z])(?=\d)/g, '$1 ').replace(/\//g, ' / ').replace(/[^a-z0-9'/ ]+/g, ' ').replace(/\s+/g, ' ').trim() + ' ';
export const hears = (text, term) => norm(text).includes(' ' + norm(term).trim());
// every group of terms must be heard; returns the groups that were not
export const unheard = (text, groups) => groups.filter((g) => !g.some((term) => hears(text, term)));

// ---------- a sentence or a matching, built from tiles ----------
// lines: ["No. Burning leaves [less] oil than he started with."]   bank: tiles that don't belong
export function tiles(lines, bank = [], seed = 1) {
  const R = rng(seed * 2654435761 + lines.join('').length), slots = [];
  const w = { onchange: null };
  let cur = 0, locked = false;
  const rows = lines.map((line) => {
    const row = el('div', { class: 'trow' }), re = /\[([^\]]+)\]/g; let last = 0, m;
    while ((m = re.exec(line))) {
      if (m.index > last) row.appendChild(el('span', { html: rich(line.slice(last, m.index)) }));
      const s = { ans: m[1], chip: null }; const i = slots.length;
      s.el = el('button', { class: 'tslot', type: 'button', 'aria-label': 'a blank', onclick: () => { if (locked) return; if (s.chip) { s.chip.slot = null; s.chip = null; } cur = i; show(); w.onchange?.(); } });
      slots.push(s); row.appendChild(s.el); last = re.lastIndex;
    }
    if (last < line.length) row.appendChild(el('span', { html: rich(line.slice(last)) }));
    return row;
  });
  const mine = slots.map((s) => s.ans), extra = [...new Set(bank)].filter((t) => !mine.includes(t));   // a tile that doesn't belong is offered once
  const chips = R.shuffle([...mine, ...extra]).map((t) => {
    const c = { text: t, slot: null };
    c.el = el('button', { class: 'tchip', type: 'button', html: rich(t), onclick: () => {
      if (locked) return; sfx.pick();
      if (c.slot) { c.slot.chip = null; cur = slots.indexOf(c.slot); c.slot = null; }
      else { const s = slots[cur]; if (!s) return; if (s.chip) s.chip.slot = null; s.chip = c; c.slot = s; const e = slots.findIndex((x) => !x.chip); if (e >= 0) cur = e; }
      show(); w.onchange?.();
    } });
    return c;
  });
  function show() {
    slots.forEach((s, i) => { s.el.innerHTML = s.chip ? rich(s.chip.text) : ''; s.el.classList.toggle('full', !!s.chip); s.el.classList.toggle('on', i === cur && !locked && !s.chip); });
    chips.forEach((c) => c.el.classList.toggle('used', !!c.slot));
  }
  const right = () => slots.filter((s) => s.chip && s.chip.text === s.ans).length;
  Object.assign(w, {
    el: el('div', { class: 'tiles' }, el('div', { class: 'trows' }, rows), el('div', { class: 'tbank' }, chips.map((c) => c.el))),
    get: () => (slots.every((s) => s.chip) ? slots.map((s) => s.chip.text) : null),
    ok: () => right() === slots.length, right, firstWrong: () => slots.findIndex((s) => !s.chip || s.chip.text !== s.ans), n: slots.length,
    focus() {}, lock() { locked = true; show(); }, mark(ok) { slots.forEach((s) => s.el.classList.add(ok ? 'ok' : 'no')); },
    fill(good) {
      for (const s of slots) { if (s.chip) { s.chip.slot = null; s.chip = null; } }
      slots.forEach((s, i) => { const want = good ? s.ans : slots[(i + 1) % slots.length].ans; const c = chips.find((x) => !x.slot && x.text === want) || chips.find((x) => !x.slot); s.chip = c; c.slot = s; });
      if (!good && right() === slots.length) { const a = slots[0], b = chips.find((x) => !x.slot); if (b) { a.chip.slot = null; a.chip = b; b.slot = a; } }
      show(); w.onchange?.();
    },
    dispose() {},
  });
  show();
  return w;
}

// ---------- fractions put on a line from 0 to 1 ----------
// fracs: [{ n, d }]. ticks: the line comes cut into that many jumps. cut: the kid cuts it (a - and + beside the line).
export function lineIn(fracs, { ticks = 0, cut = false, shown = false, tol = 0.045 } = {}) {
  const w = { onchange: null };
  let cur = 0, locked = shown, cuts = ticks || 1;
  const marks = fracs.map((f) => ({ f, at: shown ? f.n / f.d : null }));
  const track = el('div', { class: 'ntrack' }), tickBox = el('div', { class: 'nticks' }), pins = el('div', { class: 'npins' });
  const chips = el('div', { class: 'nchips' });
  const cutN = el('b', { text: String(cuts) });
  const cutter = cut ? el('div', { class: 'ncut' }, el('span', { text: 'Cut the line into' }),
    el('button', { type: 'button', text: '−', 'aria-label': 'fewer jumps', onclick: () => setCuts(cuts - 1) }), cutN,
    el('button', { type: 'button', text: '+', 'aria-label': 'more jumps', onclick: () => setCuts(cuts + 1) }), el('span', { text: 'equal jumps' })) : null;
  function setCuts(n) { if (locked) return; cuts = Math.max(1, Math.min(12, n)); sfx.pick(); draw(); }
  function draw() {
    cutN.textContent = String(cuts);
    tickBox.innerHTML = ''; for (let i = 1; i < cuts; i++) tickBox.appendChild(el('i', { style: { left: (i / cuts) * 100 + '%' } }));
    pins.innerHTML = '';
    marks.forEach((m, i) => { if (m.at == null) return; pins.appendChild(el('div', { class: 'npin c' + (i % 3) + (m.cls ? ' ' + m.cls : ''), style: { left: m.at * 100 + '%' }, html: rich(`{${m.f.n}/${m.f.d}}`) })); });
    chips.innerHTML = '';
    if (!shown) marks.forEach((m, i) => chips.appendChild(el('button', { type: 'button', class: 'nchip c' + (i % 3) + (i === cur && !locked ? ' on' : '') + (m.at != null ? ' put' : ''), html: rich(`{${m.f.n}/${m.f.d}}`), onclick: () => { if (locked) return; cur = i; draw(); } })));
  }
  track.addEventListener('pointerdown', (e) => {
    if (locked) return;
    const r = track.getBoundingClientRect(); let v = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
    if (cuts > 1) { const near = Math.round(v * cuts) / cuts; if (Math.abs(near - v) < 0.022) v = near; }     // a tap near a cut lands on it
    marks[cur].at = v; sfx.pick();
    const next = marks.findIndex((m) => m.at == null); if (next >= 0) cur = next;
    draw(); w.onchange?.();
  });
  track.append(el('div', { class: 'nbar' }), tickBox, pins, el('span', { class: 'nend l', text: '0' }), el('span', { class: 'nend r', text: '1' }));
  Object.assign(w, {
    el: el('div', { class: 'nline' + (shown ? ' shown' : '') }, shown ? null : el('div', { class: 'nhow', text: fracs.length > 1 ? 'Tap a fraction, then tap where it goes on the line.' : 'Tap where it goes on the line.' }), chips, track, cutter),
    get: () => (marks.every((m) => m.at != null) ? marks.map((m) => m.at) : null),
    ok: (v) => marks.every((m, i) => Math.abs(v[i] - m.f.n / m.f.d) <= tol),
    focus() {}, lock() { locked = true; draw(); }, mark(ok) { marks.forEach((m) => { m.cls = ok ? 'ok' : 'no'; }); draw(); },
    fill(right) { marks.forEach((m) => { m.at = right ? m.f.n / m.f.d : (m.f.n / m.f.d + 0.3) % 1; }); draw(); w.onchange?.(); }, dispose() {},
  });
  draw();
  return w;
}

// ---------- the card an answer is made on ----------
// Resolves { resp, ok, ms } when the kid presses the button. The caller says what happens next and closes it.
let quick = 0;                                             // misses in a row that came too fast to have been read
export const sawMiss = (ms) => { quick = ms < 3200 ? quick + 1 : 0; };
export const sawHit = () => { quick = 0; };
export function card(L, { ask, sub = null, story = null, widget, button = 'Check', place = 'top', good = null }) {
  return new Promise((res) => {
    const t0 = performance.now(), hold = quick ? 3600 : 0;
    let done = false;
    const note = el('span', { class: 'mnote', text: hold ? 'Slow down. Read it first.' : '' });
    const go = el('button', { class: 'btn small', type: 'button', text: button, disabled: true, onclick: submit });
    const ready = () => { go.disabled = done || !widget.get() || performance.now() - t0 < hold; };
    widget.onchange = ready;
    if (hold) setTimeout(() => { note.textContent = ''; ready(); }, hold + 30);
    const p = L.panel(
      ask ? el('div', { class: 'mq', html: rich(ask) }) : null,
      sub ? el('div', { class: 'msub', html: rich(sub) }) : null,
      story ? el('div', { class: 'mstory', html: story }) : null,
      widget.el,
      el('div', { class: 'mfoot' }, note, go));
    p.className = 'fpanel make ' + place;
    const enter = (e) => { if (e.key === 'Enter' && !e.shiftKey && onTop(widget.el)) { e.preventDefault(); e.stopPropagation(); submit(); } };
    document.addEventListener('keydown', enter, true);
    function submit() {
      if (done || go.disabled) return;
      const resp = widget.get(); if (!resp) return;
      done = true; document.removeEventListener('keydown', enter, true);
      widget.lock(); go.disabled = true; sfx.tap();
      res({ resp, ok: widget.ok(resp), ms: performance.now() - t0 });
    }
    setLive((right) => { widget.fill(right, good); go.disabled = false; submit(); });
    setTimeout(() => widget.focus(), 80);
  });
}
export function closeCard(L, widget) { widget?.dispose?.(); L.panelOff(); }
