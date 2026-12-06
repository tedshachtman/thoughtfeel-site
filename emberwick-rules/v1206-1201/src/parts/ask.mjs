// The page: how one problem is asked, answered once, and mended if it's missed.
// Rules from the learning design (section 6): answers are built, one try, a miss costs a mend and buys
// nothing, and the only lit thing on the screen is the problem.

import { el, layer, wait } from '../core/stage.mjs';
import { sfx, speak, hush } from '../core/audio.mjs';
import { rich, plain, same, rng, ths } from '../content/kit.mjs';
import { IDEAS, problem, SUBJECTS } from '../content/index.mjs';
import { picture, bars } from './pictures.mjs';
import { recommend, FACE } from '../mind/recommend.mjs';
import { setLive, robot } from '../core/robot.mjs';
import { isAuto } from '../core/prefs.mjs';
export { robot };

const ROOM_NAME = { kitchen: 'Kitchen', library: 'Library', workshop: 'Workshop', maproom: 'Map Room', greenhouse: 'Greenhouse', observatory: 'Observatory' };
const FAST_MS = { choice: 5000, frac: 9000, number: 7000, text: 7000, say: 0, rule: 12000 };

const lines = (t) => String(t).split(/(?<=[.?!])\s+(?=[A-Z0-9"“])/).join('<br>');

// ---------- parts: each returns { el, get(), focus(), lock(), mark(ok) } ----------
function cell(cls, fixed) {
  const c = el('input', { class: 'cell ' + cls, inputmode: 'numeric', maxlength: 3, autocomplete: 'off', 'aria-label': cls });
  if (fixed != null) { c.value = fixed; c.readOnly = true; c.tabIndex = -1; }
  c.addEventListener('input', () => { c.value = c.value.replace(/\D/g, ''); });
  return c;
}

const PARTS = {
  frac(p, changed) {
    const w = p.mixed ? cell('whole') : null;
    const n = cell('top', p.fix?.n), d = cell('bottom', p.fix?.d);
    const box = el('div', { class: 'fracin' }, w, el('div', { class: 'stack' }, n, el('i'), d));
    const cells = [w, n, d].filter(Boolean);
    cells.forEach((c) => c.addEventListener('input', changed));
    n.addEventListener('keydown', (e) => { if (e.key === '/' || e.key === 'ArrowDown') { e.preventDefault(); d.focus(); } });
    d.addEventListener('keydown', (e) => { if (e.key === 'ArrowUp') { e.preventDefault(); n.focus(); } });
    return {
      el: box,
      get() { if (!n.value || !d.value || +d.value === 0 || (p.needWhole && !w.value)) return null; return { w: w && w.value ? +w.value : 0, n: +n.value, d: +d.value }; },
      focus() { (cells.find((c) => !c.readOnly && !c.value) || cells[0]).focus(); },
      lock() { cells.forEach((c) => { c.readOnly = true; }); },
      mark(ok) { cells.forEach((c) => c.classList.add(ok ? 'ok' : 'no')); },
      fill(right) { const a = p.answer; const set = (c, v) => { if (c && !c.readOnly) { c.value = String(v); c.dispatchEvent(new Event('input')); } }; if (w) set(w, a.w || ''); set(n, right ? a.n : a.n + 1); set(d, a.d); },
      unlockWhen(promise) { cells.filter((c) => !c.readOnly).forEach((c) => { c.classList.add('locked'); c.disabled = true; }); promise.then(() => cells.forEach((c) => { c.classList.remove('locked'); c.disabled = false; })); },
    };
  },
  number(p, changed) {
    const c = cell('whole'); c.style.width = '170px'; c.addEventListener('input', changed);
    return { el: el('div', { class: 'fracin' }, c), get: () => (c.value ? +c.value : null), focus: () => c.focus(), lock() { c.readOnly = true; }, mark(ok) { c.classList.add(ok ? 'ok' : 'no'); }, fill(right) { c.value = String(right ? p.answer : p.answer + 1); changed(); } };
  },
  text(p, changed) {
    const c = el('input', { class: 'cell', style: { width: '460px', fontSize: '44px' }, autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', 'aria-label': 'your answer' });
    c.addEventListener('input', changed);
    return { el: el('div', { class: 'fracin' }, c), get: () => (c.value.trim() ? c.value.trim() : null), focus: () => c.focus(), lock() { c.readOnly = true; }, mark(ok) { c.classList.add(ok ? 'ok' : 'no'); }, fill(right) { c.value = right ? p.answer[0] : 'zzz'; changed(); } };
  },
  choice(p, changed) {
    const R = rng(p.seed ? p.seed + 7 : undefined);
    const order = p.keepOrder ? p.options : R.shuffle(p.options);
    let sel = null;
    const btns = order.map((o, i) => el('button', { class: 'opt', html: rich(o.html), onclick: () => { sel = i; btns.forEach((b, k) => b.classList.toggle('sel', k === i)); sfx.pick(); changed(); } }));
    const box = el('div', { class: 'opts' + (p.one || order.some((o) => o.html.length > 34) ? ' one' : '') }, btns);
    return {
      el: box, get: () => (sel == null ? null : order[sel]), focus: () => btns[0].focus(),
      lock() { btns.forEach((b) => { b.disabled = true; }); },
      mark(ok) { btns.forEach((b, k) => { if (order[k].ok) b.classList.add('ok'); else if (k === sel) b.classList.add('no'); }); },
      keys(e) { const k = '1234'.indexOf(e.key); if (k >= 0 && btns[k]) btns[k].click(); },
      fill(right) { const k = order.findIndex((o) => !!o.ok === right); btns[k < 0 ? 0 : k].click(); },
    };
  },
  // Name the rule (Ted's rules copy, content/rules.mjs). The typed words are checked against the rule's name and
  // its handles. The hint is an analogy, for everyone (Classroom DNA, 12/5): an earlier case of the same rule, and the
  // question of what story both tell.
  // Ted, 12/6: a box for free words never requires a certain string, or a certain feature in the answer. Nothing here
  // blocks the button. Blank shows the answer. Words that fit no rule (or two rules) are never marked wrong for it:
  // the answer is shown and the player says whether they had it. Only naming a different rule is a miss.
  rule(p, changed) {
    const c = el('input', { class: 'cell rulein', autocomplete: 'off', autocapitalize: 'off', autocorrect: 'off', spellcheck: 'false', placeholder: 'the rule, in a word or two', 'aria-label': 'which rule' });
    c.addEventListener('input', () => changed());
    let box = null;
    const hintBtn = p.hint ? el('button', { class: 'ghost dark hintbtn', text: 'Same story? A hint', onclick: () => openHint() }) : null;
    function openHint() {
      if (box) return;
      hintBtn.remove();
      // opening the hint is the help, so the rule stays on its step whatever is written; the box itself is optional
      const ta = el('textarea', { class: 'hintta', placeholder: 'Say it out loud, or write it here if you like', 'aria-label': 'the story both share' });
      box = el('div', { class: 'hintbox' }, el('b', { text: 'A case you have seen. ' }), el('span', { html: rich(lines(p.hint.case)) }), el('div', { class: 'solved', html: rich(lines(p.hint.solved)) }),
        el('p', { class: 'sub', text: 'What story do this case and the one above both tell? Say it in story words, so it fits both. Then name the rule below.' }), ta);
      wrap.insertBefore(box, wrap.firstChild); p._hinted = true; p._hintTa = ta; changed();
      setTimeout(() => ta.focus(), 60);
    }
    const idea = IDEAS[p.idea];   // the rules pack is only loaded on its own page, so its tools come through the idea
    const wrap = el('div', { class: 'ruleask' }, el('div', { class: 'fracin' }, c), hintBtn);
    return {
      el: wrap,
      label: () => (c.value.trim() ? null : 'Show me'),
      get: () => { const typed = c.value.trim(); return { typed, n: typed ? idea.match(typed, p.target) : 0 }; },
      focus: () => c.focus(), lock() { c.readOnly = true; hintBtn?.remove(); if (p._hintTa) p._hintTa.readOnly = true; }, mark(ok) { c.classList.add(ok ? 'ok' : 'no'); },
      fill(right) { c.value = right ? idea.nameOf(p.target) : 'zzz'; changed(); },
    };
  },
  // Close the book and say it: say or type it, then tick which key points you said
  say(p, changed) {
    let phase = 0; const ticked = p.points.map(() => false);
    const ta = el('textarea', { placeholder: 'Type it here…', 'aria-label': 'say it in your own words' });
    const said = el('button', { class: 'btn small', text: 'I said it', onclick: () => { phase = 1; first.classList.add('hide'); second.classList.remove('hide'); sfx.page(); changed(); } });
    const first = el('div', {}, ta, el('div', { class: 'or', text: 'Or say it out loud to the room. Then:' }), said);
    const pts = p.points.map((t, i) => el('button', { class: 'point', onclick: () => { ticked[i] = !ticked[i]; pts[i].classList.toggle('sel', ticked[i]); sfx.pick(); changed(); } }, el('i', { text: '✓' }), el('span', { html: rich(t) })));
    const second = el('div', { class: 'hide' }, el('p', { class: 'sub', text: 'Here is what the book says. Tick each thing you said.' }), el('div', { class: 'points' }, pts));
    return {
      el: el('div', { class: 'sayit' }, first, second), selfScored: true,
      get: () => (phase ? { text: ta.value.trim(), ticked: ticked.slice() } : null),
      focus: () => ta.focus(), lock() { pts.forEach((b) => { b.disabled = true; }); ta.readOnly = true; }, mark() {},
      fill(right) { ta.value = 'robot'; said.click(); pts.forEach((b, i) => { if (right || i === 0) b.click(); }); },
    };
  },
};

function defaultCheck(p, r) {
  const part = p.part || 'frac';
  if (part === 'frac') return { ok: p.exact ? (r.n === p.answer.n && r.d === p.answer.d && (r.w || 0) === (p.answer.w || 0)) : same({ n: (r.w || 0) * r.d + r.n, d: r.d }, { n: (p.answer.w || 0) * p.answer.d + p.answer.n, d: p.answer.d }) };
  if (part === 'number') return { ok: r === p.answer };
  if (part === 'text') return { ok: p.answer.some((a) => a.toLowerCase() === String(r).toLowerCase()) };
  if (part === 'choice') return { ok: !!r.ok, tag: r.tag };
  if (part === 'say') return { ok: r.ticked.every(Boolean), tag: 'faded' };
  return { ok: false };
}
function judge(p, r) {
  let v = r;
  if ((p.part || 'frac') === 'frac' && !p.exact && !p.check) v = r;
  if ((p.part || 'frac') === 'frac' && r.w && p.check && !p.needWhole) v = { n: r.w * r.d + r.n, d: r.d }; // a mixed answer to a plain problem
  const out = p.check && (p.part || 'frac') !== 'choice' ? p.check(v) : defaultCheck(p, r);
  return { tag: 'other', ...out };
}

const answerText = (p) => {
  const part = p.part || 'frac';
  if (part === 'frac') return p.answer.w ? `{${p.answer.w} ${p.answer.n}/${p.answer.d}}` : `{${p.answer.n}/${p.answer.d}}`;
  if (part === 'number') return String(p.answer);
  if (part === 'text') return p.answer[0];
  if (part === 'choice') return p.options.find((o) => o.ok).html;
  return '';
};

// ---------- the page ----------
let host = null;
// A note the kid has to read stays until they press Next (Ted, 12/4: nothing to read goes by on a timer).
// `must` is false for a bare "Yes."; those keep their short beat. With "Play by itself" on, the timer is back.
async function read(v, ms, must = true) {
  if (!must || isAuto()) return wait(ms);
  await wait(300);
  await new Promise((res) => {
    const b = el('button', { class: 'btn', text: 'Next', onclick: () => { if (b.disabled) return; b.disabled = true; sfx.tap(); res(); } });
    if (v.go?.isConnected) v.go.replaceWith(b); else v.page.appendChild(el('div', { class: 'foot' }, el('span', { class: 'sp' }), b));
    if (v.page.scrollHeight > v.page.clientHeight + 4) v.page.scrollTop = v.page.scrollHeight;
    setLive(() => b.click()); setTimeout(() => b.focus({ preventScroll: true }), 60);
  });
}
function open() { if (!host) { host = layer('asking'); host.appendChild(el('div', { class: 'shade' })); } return host; }
export function close() { hush(); if (host) { host.remove(); host = null; } }
function newPage(cls = '') {
  const h = open();
  h.querySelectorAll('.page').forEach((n) => n.remove());
  const pg = el('div', { class: 'page ' + cls });
  h.appendChild(pg);
  sfx.page();
  return pg;
}

// level 1: the anchor story beside the problem, already mapped part by part
function storyStrip(story) {
  return el('div', { class: 'strip' },
    el('h4', { text: `Same story: ${story.name}` }), el('p', { html: rich(story.tell) }),
    (story.pairs || []).map(([a, b]) => el('div', { class: 'pair' }, el('span', { class: 's', html: rich(a) }), el('i', { text: '→' }), el('span', { class: 'p', html: rich(b) }))));
}

// one question on a page. resolves { ok, tag, why, note, ms, resp, sure }
function one(p, { kicker = '', sureProbe = false, button = 'Light it', lead = null, showStory = false, showPic = false, wide = false } = {}) {
  return new Promise((resolve) => {
    const pg = newPage();
    const t0 = performance.now();
    let sure = null, done = false, part;
    const go = el('button', { class: 'btn', text: button, disabled: true, onclick: submit });
    const changed = () => { go.disabled = !part.get(); if (part.label) go.textContent = part.label() || button; };
    part = PARTS[p.part || 'frac'](p, changed);
    const sureRow = el('div', { class: 'sure hide' }, el('span', { text: 'How sure are you?' }),
      ...[['sure', 'Sure'], ['think', 'I think so'], ['guess', 'Guessing']].map(([k, label]) => el('button', { text: label, onclick: (e) => { sure = k; sureRow.querySelectorAll('button').forEach((b) => b.classList.remove('sel')); e.currentTarget.classList.add('sel'); sfx.pick(); submit(); } })));
    const note = el('p', { class: 'note hide' });
    const readText = plain(p.ask) + (p.sub ? '. ' + plain(p.sub) : '');
    // a bare sum takes its answer right in the line: 1/4 + 1/10 = [ ]
    const inline = p.big && (p.part || 'frac') === 'frac';
    const askEl = inline
      ? el('div', { class: 'ask big row' }, el('span', { html: rich(p.ask.replace(/\s*\{\?\/\d+\}\s*$/, '').replace(/\s*\?\s*$/, '')) }), part.el)
      : el('p', { class: 'ask' + (p.big ? ' big' : ''), html: rich(p.ask) });
    const body = [
      askEl,
      p.sub ? el('p', { class: 'sub', html: rich(p.sub), style: p.big ? { textAlign: 'center' } : {} }) : null,
      showPic && p.pic ? picture(p.pic) : null,
      inline ? null : part.el, note,
    ];
    const withStory = showStory && p.story;
    pg.classList.toggle('wide', !!(wide || withStory || (showPic && p.pic)));
    pg.append(...[
      el('div', { class: 'kicker' }, el('span', { class: 'dot' }), el('span', { text: kicker }), el('button', { class: 'readit lv', text: '🔊 Read it to me', onclick: () => speak(readText) })),
      lead,
      withStory ? el('div', { class: 'two' }, storyStrip(p.story), el('div', {}, body)) : body,
      el('div', { class: 'foot' }, sureRow, el('span', { class: 'sp' }), go),
    ].flat().filter(Boolean));
    changed();
    setTimeout(() => part.focus(), 60);
    setLive((right) => { part.fill(right); submit(); if (!done) { sureRow.querySelector('button')?.click(); } });
    pg.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey && e.target.tagName !== 'TEXTAREA') { if (done) return; e.preventDefault(); if (!go.disabled) submit(); } else if (e.target.tagName !== 'INPUT' && e.target.tagName !== 'TEXTAREA') part.keys?.(e); });

    function submit() {
      if (done) return;
      const r = part.get();
      if (!r) return;
      if (sureProbe && !sure) { sureRow.classList.remove('hide'); go.classList.add('hide'); return; }
      done = true;
      const ms = performance.now() - t0;
      const v = judge(p, r);
      part.lock(); if (!v.unread) part.mark(v.ok);
      go.disabled = true;
      resolve({ ...v, ms, resp: r, sure, fast: v.ok && ms < (FAST_MS[p.part || 'frac'] || 0), selfScored: !!part.selfScored, page: pg, note, go });
    }
  });
}

// the mapping: story on the left, problem on the right. `auto` lines are drawn for the kid; the rest are theirs.
function mapping(pg, story, auto, R) {
  return new Promise((resolve) => {
    const n = story.pairs.length;
    const order = R.shuffle(story.pairs.map((_, i) => i));
    const rightOrder = auto >= n ? story.pairs.map((_, i) => i) : [...story.pairs.keys()].slice(0, auto).concat(order.filter((i) => i >= auto));
    const left = story.pairs.map(([s], i) => el('button', { class: 'chip', html: rich(s), 'data-i': i }));
    const right = rightOrder.map((i) => el('button', { class: 'chip', html: rich(story.pairs[i][1]), 'data-i': i }));
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('class', 'lines');
    const box = el('div', { class: 'mend' }, el('div', { class: 'col story' }, el('h4', { text: story.name }), left), el('div', { class: 'col prob' }, el('h4', { text: story.right || 'This problem' }), right), svg);
    pg.appendChild(box);
    let picked = null, linked = 0, slips = 0;
    const line = (i) => {
      const a = left[i].getBoundingClientRect(), b = right.find((c) => +c.dataset.i === i).getBoundingClientRect(), o = box.getBoundingClientRect(), k = box.offsetWidth / o.width;
      const x1 = (a.right - o.left) * k, y1 = (a.top + a.height / 2 - o.top) * k, x2 = (b.left - o.left) * k, y2 = (b.top + b.height / 2 - o.top) * k;
      const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      path.setAttribute('d', `M${x1},${y1} C${x1 + 50},${y1} ${x2 - 50},${y2} ${x2},${y2}`);
      svg.appendChild(path); sfx.line(); linked++;
      left[i].classList.remove('pick', 'can'); left[i].disabled = true;
      const rc = right.find((c) => +c.dataset.i === i); rc.classList.remove('can', 'wait'); rc.disabled = true;
      if (linked === n) setTimeout(() => resolve({ slips }), 500);
    };
    (async () => {
      left.forEach((c, i) => { if (i >= auto) c.classList.add('can'); else c.disabled = true; });
      right.forEach((c) => { if (+c.dataset.i >= auto) c.classList.add('can'); else c.disabled = true; });
      await wait(450);
      for (let i = 0; i < Math.min(auto, n); i++) { line(i); await wait(650); }
    })();
    setLive(() => { for (let i = 0; i < n; i++) if (!left[i].disabled) line(i); });
    left.forEach((c) => c.addEventListener('click', () => { left.forEach((x) => x.classList.remove('pick')); c.classList.add('pick'); picked = +c.dataset.i; sfx.pick(); }));
    right.forEach((c) => c.addEventListener('click', () => {
      if (picked == null) { left.find((x) => !x.disabled)?.focus(); return; }
      if (+c.dataset.i === picked) { line(picked); picked = null; }
      else { slips++; sfx.dim(); c.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-8px)' }, { transform: 'translateX(8px)' }, { transform: 'translateX(0)' }], { duration: 260 }); }
    }));
  });
}

// ---------- a bridge: two lanterns, one story (LEARNING-DESIGN.md, sections 13 and 26) ----------
// q comes from mind/bridges.mjs. A new bridge: the story words are told, the kid pulls the other light from memory,
// then matches the parts. An old bridge: the two lights are named, and the kid says which story joins them.
// Resolves { ok, slips }. The page stays up for the caller to close, like ask().
export async function bridge(q) {
  const R = rng(), words = `&ldquo;${q.story.words}&rdquo;`;
  const first = q.kind === 'new'
    ? { part: 'choice', one: true, ask: words, sub: `That is the story of <b>${q.a.name}</b>, the light you just lit. Which other light of yours tells the same story?`, options: [{ html: q.b.name, ok: true }, ...q.others.map((n) => ({ html: n, tag: 'wrong-story' }))] }
    : { part: 'choice', one: true, ask: `<b>${q.a.name}</b> and <b>${q.b.name}</b>`, sub: 'A bridge joins these two lights. Which story do they both tell?', options: [{ html: q.story.words, ok: true }, ...q.wrong.map((n) => ({ html: n, tag: 'wrong-story' }))] };
  const v = await one(first, { kicker: q.kind === 'new' ? 'Same story?' : 'Across the bridge', button: 'That one' });
  if (v.ok) sfx.line(); else sfx.dim();
  v.note.innerHTML = rich(q.kind === 'new'
    ? (v.ok ? `Yes. ${q.b.name}. Now match the parts.` : `It is ${q.b.name}. Match the parts and you will see it.`)
    : (v.ok ? 'Yes. The bridge holds.' : `They both tell this one: ${q.story.words} Match the parts again.`));
  v.note.classList.remove('hide'); v.note.classList.toggle('good', v.ok);
  await read(v, v.ok ? 1000 : 2200, !v.ok);
  let slips = 0;
  if (q.kind === 'new' || !v.ok) {
    const pg = newPage('wide');
    pg.append(el('div', { class: 'kicker' }, el('span', { class: 'dot' }), el('span', { text: 'One story, two lights' })),
      el('p', { class: 'ask', html: words, style: { textAlign: 'center' } }),
      el('p', { class: 'sub', text: 'Tap a part on the left. Then tap the part on the right that does the same job.', style: { textAlign: 'center' } }));
    const m = await mapping(pg, { name: q.a.name, right: q.b.name, pairs: q.a.parts.map((x, i) => [x, q.b.parts[i]]) }, v.ok ? 0 : 1, R);
    slips = m.slips;
    const note = el('p', { class: 'note good', html: q.kind === 'new' ? 'A bridge of light joins them now. A bridge stays.' : 'The bridge holds.', style: { textAlign: 'center' } });
    pg.appendChild(note); sfx.relight?.();
    await read({ page: pg }, 1700);
  }
  return { ok: v.ok, slips };
}

// ---------- asking a whole problem ----------
// Returns { ok, tag, storyOk, sure, fast, ms, mended, twinOk, selfScored }
export async function ask(id, level, me, { sureProbe = false, kicker, mend: doMend = true } = {}) {
  const idea = IDEAS[id];
  const p = problem(id, level, me);
  const R = rng(p.seed + 1);
  kicker = kicker || `${ROOM_NAME[idea.room] || ''} · ${SUBJECTS[idea.subject] || ''}`;
  let storyOk = null;

  if (p.which) { // which story is this? scored apart from the answer
    const w = await one({ part: 'choice', ask: p.ask, sub: p.which.ask, options: p.which.options.map(([html, ok]) => ({ html, ok })), keepOrder: true, one: true, seed: p.seed }, { kicker, button: 'That one' });
    storyOk = w.ok;
    if (w.ok) sfx.line(); else sfx.dim();
    w.note.textContent = w.ok ? 'Yes.' : `Look again: this one is "${p.which.options.find((o) => o[1])[0].toLowerCase()}".`;
    w.note.classList.remove('hide'); w.note.classList.toggle('good', w.ok);
    await read(w, w.ok ? 500 : 1700, !w.ok);
  } else if (p.level === 2 && p.story?.map) { // the kid draws the lines from the story to the problem
    const pg = newPage('wide');
    pg.append(el('div', { class: 'kicker' }, el('span', { class: 'dot' }), el('span', { text: kicker })), el('p', { class: 'ask', html: rich(p.ask), style: { textAlign: 'center' } }), el('p', { class: 'sub', text: `Same story: ${p.story.name}. Tap a part of the story, then the part of the problem it matches.`, style: { textAlign: 'center' } }));
    const m = await mapping(pg, { ...p.story, pairs: p.story.map }, 0, R);
    storyOk = m.slips === 0;
    await wait(350);
  }

  const res = await one(p, { kicker, sureProbe, showStory: p.level === 1, showPic: p.level === 1 });
  const out = { ok: res.ok, tag: res.tag, storyOk, sure: res.sure, fast: res.fast, ms: res.ms, level: p.level, part: p.part || 'frac', selfScored: res.selfScored, mended: false, twinOk: null, text: res.resp?.text || null, chain: p.chain || null };

  if (p.part === 'rule') {
    // a rule named with the hint open stays where it is on the ladder: the hint did part of the finding
    if (p._hinted) { out.sure = 'guess'; out.fast = false; out.hinted = true; out.text = p._hintTa?.value.trim() || null; }
    if (res.unread) {
      // words the page couldn't read as a rule: show the answer, and the player says whether they had it
      const had = await hereCheck(res, p, true);
      out.fast = false;
      if (had) { out.ok = res.ok = true; out.tag = null; } else { res.why = `It's <b>${IDEAS[p.idea].nameOf(p.target)}</b>.` + (p.here ? `<br>Here: ${p.here}` : ''); }
    } else if (res.ok && !(await hereCheck(res, p))) { out.ok = false; out.tag = 'faded'; res.ok = false; res.note.classList.remove('good'); res.why = `The rule was right. Its move here: ${p.here}`; }
  }
  if (res.ok) {
    // a say-it that was ticked in full is sometimes checked with a quick probe (calibration)
    if (res.selfScored && p.probe && Math.random() < 0.34) {
      p.probe.idea = id;
      const pr = await one(p.probe, { kicker, button: 'Check it', lead: el('p', { class: 'note', text: 'One quick check that it\'s really there.' }) });
      if (!pr.ok) { out.ok = false; out.tag = 'felt-bright'; pr.note.textContent = 'It felt bright, but it flickered. It only counts when it\'s really there.'; pr.note.classList.remove('hide'); sfx.dim(); await read(pr, 2400); }
    }
    if (res.note && out.ok && res.resp && p.check && p.part !== 'rule') { const v = p.check(res.resp); if (v.note) { res.note.textContent = v.note; res.note.classList.remove('hide', 'good'); res.note.classList.add('good'); await read(res, 1900); } }
    if (out.ok) return out;
  }

  // a miss: say what happened in plain words, then mend it
  sfx.dim();
  if (!res.selfScored && out.tag !== 'felt-bright') {
    res.note.innerHTML = rich(res.why || `Not yet. It's ${answerText(p)}.`);
    res.note.classList.remove('hide');
  }
  if (!doMend) { await read(res, 1600); return out; }
  // the mistake picks a mentor, who names the craft that would have caught it
  p.subject = idea.subject;
  const rec = recommend(out, p);
  if (rec) { out.mentor = rec.who; out.craft = rec.craft; await wait(650); res.page.classList.add('told'); res.page.insertBefore(mentorStrip(rec), res.page.querySelector(':scope > .foot')); sfx.page(); if (res.page.scrollHeight > res.page.clientHeight + 4) res.page.scrollTop = res.page.scrollHeight; }
  await new Promise((r) => { res.go.textContent = rec?.move ? `Mend it with ${rec.first}` : 'Mend it'; res.go.disabled = false; res.go.classList.remove('hide'); res.go.onclick = r; res.go.focus(); setLive(() => r()); });
  out.mended = true;
  out.twinOk = await mend(p, id, me, kicker, rec);
  return out;
}

// A rule named right: the move it makes here is shown, and the player says whether they had it (they said it
// out loud before pressing Enter). One tap. Resolves true when they had it.
// unread: the typed words fit no one rule, so the rule is shown too, and the player says whether they had both.
function hereCheck(res, p, unread = false) {
  const name = IDEAS[p.idea].nameOf(p.target);
  res.note.innerHTML = rich((unread ? `The rule: <b>${name}</b>.` : `Yes: <b>${name}</b>.`) + (p.here ? `<span class="here">Here: ${p.here}</span>` : ''));
  res.note.classList.remove('hide'); res.note.classList.toggle('good', !unread); if (!unread) sfx.line();
  if (!p.here && !unread) return Promise.resolve(true);
  return new Promise((resolve) => {
    const yes = el('button', { class: 'btn small', text: unread ? 'I had it' : 'I had that move', onclick: () => done(true) });
    const no = el('button', { class: 'ghost dark', text: unread ? 'I didn\'t' : 'Not that move', onclick: () => done(false) });
    const row = el('div', { class: 'foot herefoot' }, el('span', { class: 'sp' }), no, yes);
    res.go.classList.add('hide'); res.page.appendChild(row);
    const key = (e) => { if (e.key === 'Enter') { e.preventDefault(); done(true); } };
    res.page.addEventListener('keydown', key, true);
    function done(v) { res.page.removeEventListener('keydown', key, true); row.remove(); resolve(v); }
    setLive((right) => done(right)); setTimeout(() => yes.focus({ preventScroll: true }), 60);
    if (res.page.scrollHeight > res.page.clientHeight + 4) res.page.scrollTop = res.page.scrollHeight;
  });
}

// ---------- what a mentor adds to a mend ----------
function mentorStrip(rec) {
  const f = FACE[rec.who] || [0.5, 0.13], size = 118, zoom = 5.2;   // the face fills the circle
  const im = new Image(); im.src = `../art/${rec.who}.webp`;
  const face = el('div', { class: 'face' });
  const fit = () => { const h = size * zoom, w = h * im.naturalWidth / im.naturalHeight; Object.assign(face.style, { backgroundImage: `url(../art/${rec.who}.webp)`, backgroundSize: `${w}px ${h}px`, backgroundPosition: `${size / 2 - f[0] * w}px ${size / 2 - f[1] * h}px` }); };
  im.complete ? fit() : (im.onload = fit);
  return el('div', { class: 'mentor' }, face, el('div', {}, el('b', { text: rec.name }), el('p', { html: rich(rec.line) }), rec.phrase ? el('span', { class: 'craft', text: rec.phrase }) : null));
}

// Kofi's move: before any numbers, about how big should the answer be?
async function estimate(p, kicker) {
  const v = await one({ part: 'choice', ask: p.ask, sub: p.est.ask, options: p.est.options.map(([html, ok]) => ({ html, ok })), keepOrder: true, one: true, seed: p.seed }, { kicker, button: 'That one' });
  if (v.ok) sfx.line(); else sfx.dim();
  v.note.innerHTML = rich(p.est.why); v.note.classList.remove('hide'); v.note.classList.toggle('good', v.ok);
  await new Promise((r) => { v.go.textContent = 'Go on'; v.go.disabled = false; v.go.onclick = r; v.go.focus(); setLive(() => r()); });
}

// Sola's move: before any numbers, which story is this?
async function whichStory(p, kicker) {
  const opts = [['Joining two amounts', p.kind === 'join'], ['Taking some away', p.kind === 'take'], ['A fraction of a fraction', p.kind === 'of']];
  const v = await one({ part: 'choice', ask: p.ask, sub: 'Which story is this?', options: opts.map(([html, ok]) => ({ html, ok })), keepOrder: true, one: true, seed: p.seed }, { kicker, button: 'That one' });
  if (v.ok) sfx.line(); else sfx.dim();
  v.note.textContent = v.ok ? 'Yes. Now the numbers have a job.' : `Look again: this one is "${opts.find((o) => o[1])[0].toLowerCase()}".`;
  v.note.classList.remove('hide'); v.note.classList.toggle('good', v.ok);
  await read(v, v.ok ? 900 : 2000, !v.ok);
}

// Tomas's move: draw it. Two bars in different size pieces; tap a bar to cut its pieces smaller until both match.
function cutter(p, kicker) {
  return new Promise((resolve) => {
    const pg = newPage('wide');
    const rows = p.pic.rows, L = rows[0].recut, k = [1, 1];
    const sign = (p.ask.match(/[+−]/) || ['+'])[0];
    const status = el('p', { class: 'note', text: 'Tap a bar to cut every piece of it into smaller pieces.' });
    const go = el('button', { class: 'btn', text: 'Now they can be counted', disabled: true, onclick: () => resolve() });
    const holders = rows.map((r, i) => el('button', { class: 'cutbar', 'aria-label': `cut the ${r.d}ths smaller`, onclick: () => { k[i] = r.d * (k[i] + 1) > Math.max(2 * L, 24) ? 1 : k[i] + 1; sfx.pick(); draw(); } }));
    function draw() {
      rows.forEach((r, i) => { holders[i].innerHTML = ''; holders[i].appendChild(bars([{ n: r.n, d: r.d, tone: r.tone, recut: r.d * k[i] }], { recut: true })); });
      const d0 = rows[0].d * k[0], d1 = rows[1].d * k[1], match = d0 === d1;
      go.disabled = !match;
      status.classList.toggle('good', match);
      status.innerHTML = rich(match ? `Same size pieces now: ${`{${rows[0].n * k[0]}/${d0}}`} and ${`{${rows[1].n * k[1]}/${d1}}`}. Pieces of one size can be counted together.` : (k[0] > 1 || k[1] > 1) ? `One bar is in ${ths(d0)} and the other is in ${ths(d1)}. Keep cutting until the pieces are the same size.` : 'Tap a bar to cut every piece of it into smaller pieces.');
      if (match) sfx.line();
    }
    pg.append(el('div', { class: 'kicker' }, el('span', { class: 'dot' }), el('span', { text: kicker })),
      el('p', { class: 'ask', html: rich(p.ask), style: { textAlign: 'center' } }),
      el('p', { class: 'sub', html: rich(`Here is the picture. ${ths(rows[0].d)[0].toUpperCase() + ths(rows[0].d).slice(1)} and ${ths(rows[1].d)} are different sizes of piece, so they can't be counted together yet.`), style: { textAlign: 'center' } }),
      el('div', { class: 'cutrows' }, holders[0], el('div', { class: 'sign', text: sign }), holders[1]), status,
      el('div', { class: 'foot' }, el('span', { class: 'sp' }), go));
    draw();
    setLive(() => { k[0] = L / rows[0].d; k[1] = L / rows[1].d; draw(); go.click(); });
  });
}

// The mend: the anchor story laid beside this very problem, the answer worked in the story's terms with
// the last step left for the kid, then a twin with no help.
async function mend(p, id, me, kicker, rec) {
  const idea = IDEAS[id];
  const R = rng(p.seed + 2);
  const mk = rec?.craftName ? `Mending with ${rec.first} · ${rec.craftName}` : 'Mending';
  if (rec?.move === 'estimate') await estimate(p, mk);
  if (rec?.move === 'story') await whichStory(p, mk);
  if (rec?.move === 'picture') await cutter(p, mk);
  else if (p.story?.pairs) {
    const pg = newPage('wide');
    pg.append(el('div', { class: 'kicker' }, el('span', { class: 'dot' }), el('span', { text: 'Mending' })),
      el('p', { class: 'ask', html: rich(p.ask), style: { textAlign: 'center' } }),
      el('p', { class: 'sub', html: rich(`${p.story.tell} Draw the last ${p.story.pairs.length > 2 ? 'lines' : 'line'}: tap a part of the story, then its match.`), style: { textAlign: 'center' } }));
    await mapping(pg, p.story, Math.max(1, p.story.pairs.length - 2), R);
    await wait(400);
  }
  if (p.last) {
    // the worked steps, then the kid does the last one. Here a second try is allowed, and "Show me" is always there.
    let shown = false;
    for (;;) {
      const lead = el('div', {});
      const pc = p.pic ? picture(p.pic) : null;
      if (pc) lead.appendChild(pc);
      const work = el('div', { class: 'work' });
      (p.work || []).forEach((w, i) => { const s = el('div', { class: 'step', html: rich(w) }); s.style.animationDelay = 0.5 + i * 0.9 + 's'; work.appendChild(s); });
      lead.appendChild(work);
      if (shown) lead.appendChild(el('p', { class: 'note', html: rich(`The answer is ${answerText({ ...p.last, part: p.last.part || 'frac' })}. Type it in.`) }));
      const pr = one({ part: 'frac', ...p.last, seed: p.seed + 3 }, { kicker: mk, button: 'That\'s it', lead, wide: true });
      setTimeout(() => pc?.recut?.(), 700);
      const v = await pr;
      if (v.ok) { sfx.line(); await wait(450); break; }
      sfx.dim(); shown = true; await wait(500);
    }
  } else {
    const pg = newPage();
    pg.append(el('div', { class: 'kicker' }, el('span', { class: 'dot' }), el('span', { text: 'Mending' })), el('div', { class: 'leaf' }, el('p', { class: 'say', html: rich(idea.say) }), el('div', { class: 'storybox' }, el('b', { text: idea.story.name + '. ' }), idea.story.tell)));
    await new Promise((r) => { pg.appendChild(el('div', { class: 'foot' }, el('span', { class: 'sp' }), el('button', { class: 'btn', text: 'Got it', onclick: r }))); setLive(() => r()); });
  }
  // the twin: same structure, new numbers, no help
  let twin = problem(id, Math.max(p.level === 1 ? 2 : p.level, 2) === 2 && p.part !== 'say' ? 3 : p.level, me);
  if (twin.part === 'say') twin = problem(id, 2, me);
  twin.level = 3; delete twin.which;
  const t = await one(twin, { kicker: 'Now one on your own', button: 'Light it' });
  if (t.ok) { sfx.line(); t.note.textContent = 'That\'s the one.'; t.note.classList.add('good'); }
  else { sfx.dim(); t.note.innerHTML = rich(t.why || `Not yet. It's ${answerText(twin)}. It will come back later tonight.`); }
  t.note.classList.remove('hide');
  await read(t, t.ok ? 900 : 2600, !t.ok);
  return t.ok;
}
