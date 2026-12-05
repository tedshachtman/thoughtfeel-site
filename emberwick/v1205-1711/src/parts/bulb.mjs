// "What should I be doing?" The light bulb (Ted, 12/4; LEARNING-DESIGN.md section 29).
//
// On every screen one bulb sits in one place. When the moment has something a good learner would be doing in
// their head, it lights and says "What should I be doing?". Opening it names the strategy for right now, says
// what to do with THIS line, gives the strategy's steps, and keeps count of how often the kid has met and used
// each one. A strategy can also be learned by itself from here, for as long as that takes; the lesson waits.
//
//   setTip(tip)                    a script's TIP line (see readTip)
//   setTip(tip, { engine: true })  a tip the engine adds by itself (a hint story arrived, a page is closing);
//                                  it sits over the script's tip until it is cleared with setTip(null, { engine: true })
//
// A use is never a tick box. It is counted when the kid does the move and then passes its test: the line is
// covered and they type back what it said.
import { el, layer, push, pop } from '../core/stage.mjs';
import { sfx } from '../core/audio.mjs';
import { state, save, log } from '../core/save.mjs';
import { rich } from '../content/kit.mjs';
import { fillIn, words, lineIn, tiles, unheard } from './make.mjs';
import { STRATS, LEARN, KEEP, KEEPDO, FILMED, FILM, keepLine, fracTerms } from '../content/strategies.mjs';
import { PEOPLE } from '../content/people.mjs';

let host = null, btn = null, shade = null, card = null, base = null, over = null, lastKey = '', isOpen = false, chosen = null, token = 0, backText = 'Back to the story', onClose = null;
const ICON = '<svg viewBox="0 0 48 48" width="46" height="46" aria-hidden="true"><path d="M24 5c-8 0-14 6-14 13.500c0 5 2.600 8.400 5.400 11.200 1.600 1.600 2.600 3.400 2.600 5.300h12c0-1.900 1-3.700 2.600-5.300C35.400 26.900 38 23.500 38 18.500 38 11 32 5 24 5z" fill="#ffd98a" stroke="#7a4a10" stroke-width="2.400" stroke-linejoin="round"/><path d="M18.500 39h11M20 43h8" stroke="#7a4a10" stroke-width="2.800" stroke-linecap="round"/><path d="M20 26l4-7 4 7" fill="none" stroke="#7a4a10" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round"/></svg>';

const rec = (id) => { const S = state(); S.strat ||= {}; return (S.strat[id] ||= { seen: 0, opened: 0, used: 0, learned: 0, row: 0, best: 0, level: 1 }); };
const times = (n) => (n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`);
function counts(id) {
  const r = rec(id);
  if (!r.opened && !r.used) return r.seen > 1 ? `Offered ${times(r.seen)}. You haven't opened it yet.` : 'New to you.';
  return `You've opened this one ${times(r.opened)}` + (r.used ? ` and used it ${times(r.used)}.` : '. You haven\'t used it yet.') + (r.best > 1 ? ` Best run: ${r.best} in a row.` : '');
}

function mount() {
  if (host && host.isConnected) return;
  host = layer('tips');
  btn = el('button', { class: 'bulb hide', type: 'button', 'aria-label': 'What should I be doing?', onclick: () => { sfx.page(); show(); } },
    el('span', { class: 'ic', html: ICON }), el('span', { class: 'lab', text: 'What should I be doing?' }));
  host.appendChild(btn);
}

// TIP | what is going on right now      - picture: what to do with it     - say: ...     - check: The tank: [3]/[4]
export function readTip(b, sub = (t) => t) {
  const tip = { text: sub(b.text), ways: [], check: null, line: null };
  for (const x of b.opts || []) {
    const m = x.text.match(/^(\w+):\s*(.*)$/); if (!m) continue;
    if (STRATS[m[1]]) tip.ways.push({ id: m[1], now: sub(m[2]) });
    else if (m[1] === 'check') tip.check = sub(m[2]);
    else if (m[1] === 'line') tip.line = m[2].trim().split(/\s+/).map((f) => { const [n, d] = f.split('/').map(Number); return { n, d }; });
  }
  return tip;
}

export function setTip(tip, { engine = false, quiet = false } = {}) {
  if (filming) return;      // a strategy's own film is playing: the bulb is the thing being taught, so it stays put
  mount();
  if (engine) over = tip; else base = tip;
  const t = over || base;
  btn.classList.toggle('hide', !t || isOpen);
  if (!t) { lastKey = ''; return; }
  const key = t.text + '|' + t.ways.map((w) => w.id).join();
  if (key === lastKey) return;
  lastKey = key;
  if (quiet) return;
  for (const w of t.ways) rec(w.id).seen++;
  save();
  btn.classList.remove('new'); void btn.offsetWidth; btn.classList.add('new');      // the words unfold beside the bulb for a few seconds
}
export const bulbOpen = () => isOpen;
// a strategy's own lesson, opened by name (the strategies shelf, and tests)
export function bulbLearn(id, { back = 'Back', done = null } = {}) {
  if (!LEARN[id] || isOpen) return; mount(); backText = back; onClose = done;
  isOpen = true; token++; document.documentElement.classList.add('bulb-open');
  btn.classList.add('hide');
  if (!willFilm(id)) openCard(STRATS[id].name);
  learn(id, null);
}
function openCard(label) { shade = el('div', { class: 'bulbshade' }); card = el('div', { class: 'bulbcard', role: 'dialog', 'aria-label': label }); host.append(shade, card); }
// Each strategy's lesson is a painted film (content/lessons/craft-<id>.txt), played over whatever is running and
// then folded away again, so the kid lands back on the step they left. The card steps in LEARN are the fallback.
const willFilm = (id) => FILMED.includes(id) && !(KEEP.includes(id) && rec(id).learned);
let filming = false;
async function playFilm(id) {
  shade?.remove(); card?.remove(); shade = card = null; isOpen = false; filming = true;
  document.documentElement.classList.remove('bulb-open'); btn?.classList.add('hide');
  const { lesson } = await import('../film/lesson.mjs');
  const ok = await new Promise((res) => { push(() => lesson(FILM[id]?.lesson || 'craft-' + id, { plain: true, nested: true, from: FILM[id]?.part || null, only: !!FILM[id]?.part, onDone: () => res(true), onLeave: () => res(false) })).then((up) => { if (!up) res(null); }); });
  if (ok !== null) await pop();
  filming = false; isOpen = true; document.documentElement.classList.add('bulb-open'); btn?.classList.add('hide');
  return ok;
}
export function bulbOff() { base = over = null; lastKey = ''; hide(); btn?.classList.add('hide'); }

// ---------- the card ----------
function show() {
  const tip = over || base; if (!tip || isOpen) return;
  isOpen = true; token++; document.documentElement.classList.add('bulb-open');
  shade = el('div', { class: 'bulbshade' }); card = el('div', { class: 'bulbcard', role: 'dialog', 'aria-label': 'What should I be doing?' });
  host.append(shade, card); btn.classList.add('hide');
  log('tip', { open: 1, ways: tip.ways.map((w) => w.id).join(' ') });
  viewTip(tip);
}
function hide() {
  if (!isOpen) return;
  isOpen = false; token++; document.documentElement.classList.remove('bulb-open');
  shade?.remove(); card?.remove(); shade = card = null;
  btn?.classList.toggle('hide', !(over || base));
  const f = onClose; onClose = null; backText = 'Back to the story'; f?.();
}
const kick = (t) => el('div', { class: 'bkick', text: t });
const B = (text, on, cls = 'btn small') => el('button', { class: cls, type: 'button', text, onclick: () => { sfx.tap(); on(); } });
const foot = (...b) => el('div', { class: 'bfoot' }, ...b);
function sheet(cover, ...kids) { if (!card) return; shade.classList.toggle('cover', !!cover); card.innerHTML = ''; card.append(...kids.flat().filter(Boolean)); card.scrollTop = 0; }

function viewTip(tip) {
  if (tip.ways.length === 1) return viewWay(tip, tip.ways[0]);
  sheet(false, kick('What should I be doing?'), el('div', { class: 'bnow', html: rich(tip.text) }),
    tip.ways.length ? el('div', { class: 'bsub', text: 'Ways to do it. Pick one:' }) : null,
    el('div', { class: 'bways' }, tip.ways.map((w) => { const S = STRATS[w.id], r = rec(w.id); return el('button', { class: 'bway', type: 'button', onclick: () => { sfx.pick(); viewWay(tip, w); } },
      el('b', { text: S.name }), el('span', { text: S.tag }), el('i', { text: r.used ? `used ${times(r.used)}` : r.opened ? `opened ${times(r.opened)}` : 'new' })); })),
    foot(B(backText, hide, 'ghost dark')));
}

function viewWay(tip, w, fresh = false) {
  const S = STRATS[w.id], r = rec(w.id);
  if (!fresh) { r.opened++; save(); log('tip', { way: w.id }); } chosen = w.id;
  const many = tip.ways.length > 1;
  // a picture can be made right here: the tip's own numbers, on a line the kid cuts
  let pic = null, picNote = null;
  if (w.id === 'picture' && tip.line) {
    const lw = lineIn(tip.line, { cut: true }); picNote = el('div', { class: 'bnote' });
    const go = el('button', { class: 'btn small', type: 'button', text: 'That\'s my picture', disabled: true, onclick: () => {
      const v = lw.get(); if (!v) return; sfx.tap();
      if (lw.ok(v)) { lw.lock(); lw.mark(true); go.remove(); picNote.textContent = 'That\'s the picture. Look at where the marks sit against each other. Keep it.'; picNote.className = 'bnote good'; }
      else { picNote.textContent = 'Not yet. Cut the line into as many jumps as the bottom number, then count jumps to the top number.'; picNote.className = 'bnote'; }
    } });
    lw.onchange = () => { go.disabled = !lw.get(); };
    pic = el('div', { class: 'bpic' }, lw.el, el('div', { class: 'bfoot in' }, picNote, go));
  }
  // the lesson is a small painted film with the person who teaches this strategy: shown as a ticket to it
  const F = FILM[w.id], ticket = F && willFilm(w.id) ? el('button', { class: 'bticket', type: 'button', onclick: () => { sfx.tap(); learn(w.id, tip); } },
    el('span', { class: 'tpic', style: { backgroundImage: `url(../art/${F.place}.webp)` } }, el('img', { class: F.who === 'pim' ? 'small' : '', src: `../art/${F.img}.webp`, alt: '' })),
    el('span', { class: 'ttext' }, el('b', { text: r.learned ? 'See the lesson again' : 'Teach me how' }), el('i', { text: `A short lesson with ${PEOPLE[F.who]?.name}. Then you use it right here.` })), el('span', { class: 'tgo', text: '▸' })) : null;
  const lesson = ticket ? null : LEARN[w.id] ? B(!r.learned ? 'Teach me how' : KEEP.includes(w.id) ? 'Practice it' : 'The lesson again', () => learn(w.id, tip), r.learned || fresh ? 'ghost dark' : 'btn small') : null;
  const act = tip.check ? B('I did it. Test me', () => test(tip, w), r.learned || !lesson ? 'btn small' : 'ghost dark') : pic ? null : B('Do it here', () => doHere(tip, w), r.learned || !lesson ? 'btn small' : 'ghost dark');
  sheet(false, kick(fresh ? 'Now use it where you are' : 'What should I be doing?'), el('h2', { class: 'bname', text: S.name }), el('div', { class: 'bcount', text: counts(w.id) }),
    el('div', { class: 'bbox' }, el('b', { text: 'Right now' }), el('div', { html: rich(w.now || tip.text) })), pic,
    el('div', { class: 'bhow' }, el('b', { text: 'How to do it' }), el('ol', {}, S.how.map((h) => el('li', { html: rich(h) })))),
    el('div', { class: 'bwhy', html: '<b>Why it works.</b> ' + rich(S.why) }), ticket,
    foot(many ? B('Other ways', () => viewTip(tip), 'ghost dark') : null, B(backText, hide, 'ghost dark'), el('span', { class: 'sp' }), act, lesson));
}

// the move, done on this moment: said or typed in the kid's own words. This is what counts as a use when there is nothing to cover.
async function doHere(tip, w) {
  const my = token, S = STRATS[w.id], ww = words({ min: 12 });
  const r = await made({ head: S.name, lead: `<span class="bline">${tip.text}</span>`, ask: w.now || S.how[0], widget: ww, button: 'I did it' });
  if (!alive(my)) return;
  const k = rec(w.id); k.used++; save(); log('tip', { way: w.id, here: 1, said: String(r.resp).slice(0, 200) }); sfx.relight?.();
  sheet(false, kick(S.name), el('div', { class: 'bask', html: `That is the move, done. You have used <b>${S.name}</b> ${times(k.used)}.` }),
    el('div', { class: 'bbox' }, el('b', { text: 'What you said' }), el('div', { text: String(r.resp) })),
    foot(el('span', { class: 'sp' }), B(backText, hide)));
}

// an answer made on the bulb's card. Resolves { resp, ok } when the kid presses the button.
function made({ head, lead = null, ask, widget, button = 'Check', cover = false, note = null, story = null, holdMs = 0, pic = null }) {
  const my = token;
  return new Promise((res) => {
    let done = false; const t0 = performance.now();
    const go = el('button', { class: 'btn small', type: 'button', text: button, disabled: true, onclick: submit });
    const ready = () => { go.disabled = done || (widget && !widget.get()) || performance.now() - t0 < holdMs; };
    if (widget) widget.onchange = ready;
    if (holdMs) setTimeout(ready, holdMs + 40);
    const enter = (e) => { if (e.key === 'Enter' && !e.shiftKey && isOpen && my === token) { e.preventDefault(); e.stopPropagation(); submit(); } };
    document.addEventListener('keydown', enter, true);
    function submit() {
      if (done || go.disabled || my !== token) return;
      const resp = widget ? widget.get() : true; if (!resp) return;
      done = true; document.removeEventListener('keydown', enter, true); widget?.lock(); sfx.tap();
      res({ resp, ok: widget ? widget.ok(resp) : true });
    }
    sheet(cover, kick(head), lead ? el('div', { class: 'blead', html: rich(lead) }) : null, el('div', { class: 'bask', html: rich(ask) }), pic,
      story ? el('div', { class: 'mstory', html: '<b>The same story, in another place</b>' + rich(story) }) : null,
      note ? el('div', { class: 'bnote', html: rich(note) }) : null, widget?.el,
      foot(B(backText, () => { document.removeEventListener('keydown', enter, true); widget?.dispose?.(); hide(); }, 'ghost dark'), el('span', { class: 'sp' }), go));
    ready(); setTimeout(() => widget?.focus?.(), 80);
  });
}
const alive = (my) => isOpen && my === token;
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
const wordsWidget = (needs, min) => { const w = words({ min: min || 6 }); if (needs) w.ok = (t) => unheard(t, needs).length === 0; return w; };

// the tip's own test: the line is covered, and the kid types back what it said
async function test(tip, w) {
  const my = token, S = STRATS[w.id], fw = fillIn(tip.check);
  const r = await made({ head: 'Test it', ask: 'The words are covered now. What did they say?', widget: fw, cover: true });
  if (!alive(my)) return;
  fw.mark(r.ok); fw.dispose(); log('tip', { way: w.id, test: r.ok ? 1 : 0 });
  if (r.ok) { const k = rec(w.id); k.used++; save(); sfx.relight?.(); }
  await pause(500); if (!alive(my)) return;
  sheet(r.ok, kick(S.name), el('div', { class: 'bask', html: r.ok ? `It held. You have used <b>${S.name}</b> ${times(rec(w.id).used)}.` : 'It slipped. That happens, and it is what the move is for.' }),
    r.ok ? null : el('div', { class: 'bbox' }, el('b', { text: 'What it said' }), el('div', { html: rich(tip.text) })),
    foot(r.ok ? null : B('Do the move again', () => viewWay(tip, w), 'ghost dark'), LEARN[w.id] ? B(rec(w.id).learned ? 'Practice it' : 'Teach me how', () => learn(w.id, tip), 'ghost dark') : null, el('span', { class: 'sp' }), B(backText, hide)));
}

// one step of a strategy's own lesson, asked until it is right: a hint story after a miss, a plainer line after two
async function askStep(head, st, mk, lead = null) {
  const my = token;
  for (let tries = 0; ; tries++) {
    const w = mk();
    const r = await made({ head, lead, ask: st.ask, widget: w, cover: !!st.cover, pic: st.show && !st.tell ? lineIn(frs(st.show), { ticks: st.ticks || 0, shown: true }).el : null, story: tries === 1 ? st.hint : null, note: tries >= 2 ? st.walk : null, button: st.button || 'Check' });
    if (!alive(my)) return false;
    w.mark(r.ok); w.dispose?.();
    if (r.ok) { sfx.line?.(); await pause(650); return alive(my); }
    sfx.dim?.(); await pause(450); if (!alive(my)) return false;
  }
}
const frs = (list) => list.map((f) => { const [n, d] = f.split('/').map(Number); return { n, d }; });

async function learn(id, tip) {
  const my = token, S = STRATS[id], r = rec(id), steps = LEARN[id];
  log('tip', { learn: id });
  let filmed = null;
  if (willFilm(id)) {
    filmed = await playFilm(id);
    if (filmed) { r.learned = 1; save(); }
    const w0 = tip?.ways.find((x) => x.id === id);
    if (filmed === false || (filmed && !KEEP.includes(id))) { if (w0) { openCard(S.name); viewWay(tip, w0, !!filmed); } else hide(); return; }
    if (filmed) openCard(S.name);
    else if (!card) openCard(S.name);
  }
  if (!filmed && (!r.learned || !KEEP.includes(id))) {
    for (let i = 0; i < steps.length; i++) {
      const st = steps[i], head = `${S.name} · ${i + 1} of ${steps.length}`;
      if (st.tell) {
        const pic = st.show ? lineIn(frs(st.show), { ticks: st.ticks || 0, shown: true }) : null;
        await new Promise((res) => sheet(false, kick(head), el('div', { class: 'btell', html: rich(st.tell) }), pic?.el, foot(B(backText, hide, 'ghost dark'), el('span', { class: 'sp' }), B('Next', res))));
      } else if (st.fill) { if (!await askStep(head, st, () => fillIn(st.fill))) return; }
      else if (st.line) { if (!await askStep(head, st, () => lineIn(frs(st.line), { ticks: st.ticks || 0, cut: !!st.cut }))) return; }
      else if ('words' in st) { if (!await askStep(head, { ...st, button: 'I said it' }, () => wordsWidget(st.words, st.min))) return; }
      else if (st.tiles) { if (!await askStep(head, st, () => tiles(st.tiles, st.bank || [], i + 3))) return; }
      if (!alive(my)) return;
    }
    r.learned = 1; save();
  }
  if (KEEP.includes(id)) return rounds(id, tip);
  // the other strategies are used where the kid is: back to this moment's card, with the move to do on it
  const w = tip?.ways.find((x) => x.id === id);
  if (w) viewWay(tip, w, true); else hide();
}

// Practice: a line hands over two or three amounts, the kid does the move, the line goes away, something else
// gets in the way, and then the amounts are asked for. As many rounds as the kid wants.
async function rounds(id, tip) {
  const my = token, S = STRATS[id], r = rec(id), D = KEEPDO[id];
  for (;;) {
    const L = keepLine((Math.random() * 2 ** 31) | 0, r.level || 1), head = `${S.name} · practice`;
    const lead = `<span class="bline">${L.line}</span>`;
    if (id === 'picture') { if (!await askStep(head, { ask: D.ask, hint: 'Two rulers on one table, one in inches and one in centimeters. Each is read with its own marks.', walk: 'For each fraction: cut the line into as many jumps as its bottom number, count jumps to its top number, and tap there.', button: 'That\'s my picture' }, () => lineIn(L.parts, { cut: true }), lead)) return; }
    else if (id === 'bubble') { await made({ head, lead, ask: D.ask, widget: null, button: 'I have them', holdMs: 5000 }); if (!alive(my)) return; }
    else {
      const needs = L.parts.map((p) => fracTerms(p.n, p.d));
      for (let k = 0; k < 3; k++) {
        const w = wordsWidget(needs, id === 'story' ? 16 : 6);
        const rr = await made({ head, lead, ask: D.ask, widget: w, button: 'I said it', note: k ? 'I didn\'t hear every number in that. Say each one.' : null });
        if (!alive(my)) return; if (rr.ok) break;
      }
    }
    for (const q of L.busy) { if (!await askStep(head, { ask: 'The line is gone. First, something else: Kofi wants this added up.', hint: null, walk: null }, () => fillIn(q))) return; }
    const fw = fillIn(L.recall);
    const res = await made({ head, ask: 'Now. What did the line say?', widget: fw, cover: true });
    if (!alive(my)) return;
    fw.mark(res.ok); fw.dispose(); log('tip', { way: id, round: res.ok ? 1 : 0, level: r.level || 1 });
    let up = '';
    if (res.ok) { r.used++; r.row = (r.row || 0) + 1; r.best = Math.max(r.best || 0, r.row); sfx.relight?.(); if (r.row % 3 === 0 && (r.level || 1) < 3) { r.level = (r.level || 1) + 1; up = r.level === 2 ? ' The next lines hand you three numbers.' : ' The next lines put two things in the way.'; } }
    else r.row = 0;
    save(); await pause(550); if (!alive(my)) return;
    const more = await new Promise((resolve) => sheet(false, kick(head),
      el('div', { class: 'bask', html: res.ok ? `It held. ${r.row} in a row.${r.best > r.row ? ` Your best is ${r.best}.` : ''}${up}` : 'It slipped.' }),
      res.ok ? null : el('div', { class: 'bbox' }, el('b', { text: 'What it said' }), el('div', { html: rich(L.line) })), res.ok ? null : el('div', { class: 'bnote', text: D.slip }),
      el('div', { class: 'bcount', text: counts(id) }),
      foot(B(backText, () => { resolve(false); hide(); }, 'ghost dark'), tip ? B('Other ways', () => { resolve(false); viewTip(tip); }, 'ghost dark') : null, el('span', { class: 'sp' }), B('One more', () => resolve(true)))));
    if (!more || !alive(my)) return;
  }
}
