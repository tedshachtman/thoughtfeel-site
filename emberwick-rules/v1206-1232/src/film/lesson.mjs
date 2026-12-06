// The lesson player. It reads a script (see script.mjs) and plays it as a film the kid keeps steering:
// no stretch runs longer than a few lines before something on screen needs their hand, and what they do
// decides what happens next. The seven parts of a lesson are in LEARNING-DESIGN.md, section 8.

import { W, H, go, load, el, image } from '../core/stage.mjs';
import { Film, Sprite, HandLantern, Dim, Moths, GOLD, AMBER } from './film.mjs';
import { parse, artOf } from './script.mjs';
import { PEOPLE } from '../content/people.mjs';
import { IDEAS } from '../content/index.mjs';
import { state, save, log, param, now } from '../core/save.mjs';
import { sfx, ambient } from '../core/audio.mjs';
import { rich, plain, rng } from '../content/kit.mjs';
import { setLive } from '../core/robot.mjs';
import { isAuto } from '../core/prefs.mjs';
import { gear, settingsOpen } from '../core/settings.mjs';
import { ask, close as closeAsk } from '../parts/ask.mjs';
import { speakLine, loadVoices, hushVoice } from './voice.mjs';
import { ILLUS } from './illus/index.mjs';
import { tend, keepGuess, guessBefore } from '../mind/nights.mjs';
import { explain, typeIt, matchIt, predict, sayIt, buildIt, lineIt, modelIt, playIt, think } from './coach.mjs';
import { work, closeWork } from '../parts/work.mjs';
import * as reading from './reading.mjs';
import { MOVES } from '../content/articles.mjs';
import * as ways from './ways.mjs';
import { setTip, readTip, bulbOpen, bulbOff } from '../parts/bulb.mjs';

// where the two pages of the open field book sit in the painting
export const PAGE_L = { x: 262, y: 66, w: 500, h: 716 }, PAGE_R = { x: 832, y: 56, w: 520, h: 740 };

// text: a script given as a string (a stop on a trail) in place of a file. plain: nothing is marked as a finished lesson.
// from: start at that PART (everything before it is run through fast). only: and stop when the next PART begins.
export function lesson(id, { onDone, onLeave, text: given = null, plain = false, vars = null, nested = false, from = null, only = false } = {}) {
  const film = new Film();
  const L = { id, film, vars: { ...(vars || {}) }, actors: {}, fast: false, S: state(), dead: false, illus: null, book: null, nested };
  let root, cap, capWho, capWords, chips, lbar, panel, bookLeft, lawEl, pips, script, nextBtn, skip = null;

  // ---------- small tools the beats share ----------
  L.tw = (obj, to, dur, e) => film.tw(obj, to, L.fast ? 0 : dur, e);
  L.wait = (s) => (L.fast ? Promise.resolve() : film.wait(s));
  L.sub = (t) => String(t).replace(/\[\[(\w+)\]\]/g, (_, k) => L.vars[k] ?? '');

  function setPose(who, pose) {
    const s = L.actors[who], P = PEOPLE[who]?.poses?.[pose];
    if (!s || !P) return;
    film.pose(s, P.img); if (P.ax != null) s.ax = P.ax; if (s.baseH) s.h = s.baseH * (P.k || 1);
    if (P.light && s.lights[0]) { s.lights[0].dx = P.light[0]; s.lights[0].dy = P.light[1]; }
    s.poseName = pose;
  }

  L.pose = setPose;
  const capHide = () => { cap.classList.add('hide'); root.classList.remove('capup'); };
  // Next: the one way a line goes on. It sits in one place, quiet while the words are still arriving and bright once
  // the whole line is there. Space, Enter and the right arrow press it too.
  const nextShow = (ready) => { nextBtn.classList.remove('hide'); nextBtn.classList.toggle('ready', !!ready); };
  const nextHide = () => { nextBtn.classList.add('hide'); nextBtn.classList.remove('ready'); };
  // one spoken line: the words fade in where they sit, in time with the voice, the speaker moves, and then the line
  // WAITS for Next (Ted, 12/4: a kid who reads slowly must never lose a line). With "Play by itself" on in settings
  // it goes on by itself, a little slower than it used to. A question that choices follow (keep) needs no Next.
  L.say = async (who, text, { pose, keep = false } = {}) => {
    if (L.dead) return;
    text = L.sub(text);
    if (pose) setPose(who, pose);
    const person = PEOPLE[who] || { name: '' };
    capWho.textContent = person.name || ''; capWho.classList.toggle('hide', !person.name);
    cap.classList.remove('hide'); cap.classList.toggle('narr', who === 'narrator'); root.classList.add('capup');
    const words = text.split(' ');
    // The whole line is laid out at once, so nothing moves. Each word then fades in where it already sits.
    capWords.innerHTML = words.map((w) => `<span class="w">${rich(w)}</span>`).join(' ');
    const spans = [...capWords.children];
    const showAll = () => spans.forEach((n) => n.classList.add('on'));
    if (L.fast) { showAll(); return; }
    const auto = isAuto(), press = !auto && !keep;
    const s = L.actors[who]; if (s) s.talking = 1;
    const clip = speakLine(L.id, who, text);
    const dur = clip?.seconds ? clip.seconds + 0.35 : 0.9 + words.length * 0.36;
    let k = 0, whole = null;
    const step = Math.max(0.05, (dur - 0.6) / words.length * 0.8);
    const typer = setInterval(() => { spans[k]?.classList.add('on'); k++; if (k % 3 === 0 && !clip) sfx.talk(k + who.length); if (k >= words.length) { clearInterval(typer); whole?.(); } }, step * 1000);
    await new Promise((res) => {
      let over = false;
      const end = () => { if (over) return; over = true; skip = null; clearInterval(typer); showAll(); nextHide(); res(); };
      whole = () => { if (press && !over) nextShow(true); };
      const fill = () => { k = words.length; clearInterval(typer); showAll(); whole(); if (s && !clip) s.talking = 0; };
      // soft: a tap on the picture. It can finish the words, but only Next (or a key) moves the story on.
      skip = (soft) => { if (k < words.length) fill(); else if (!(soft && press)) { hushVoice(); end(); } };
      setLive(() => { hushVoice(); end(); });
      if (press) { nextShow(false); film.wait(dur).then(() => { if (!over && s) s.talking = 0; }); }
      else film.wait(auto && !keep ? dur * 1.25 + 0.7 : dur).then(end);
    });
    if (s) s.talking = 0;
    if (!keep) await L.wait(0.12);
  };
  // a card of words (a title, a law): it stays until Next, or for `secs` when the story plays by itself
  L.hold = async (secs, arrive = 1.1) => {
    if (isAuto()) return L.wait(secs);
    await new Promise((res) => {
      let over = false, up = false;
      const end = () => { if (over) return; over = true; skip = null; nextHide(); res(); };
      skip = (soft) => { if (!up) { up = true; nextShow(true); } else if (!soft) end(); };
      setLive(end);
      nextShow(false); film.wait(Math.min(secs, arrive)).then(() => { if (!over) { up = true; nextShow(true); } });
    });
  };

  // choices appear in the scene as chips. Resolves with the index picked.
  L.choose = (options, { right = -1 } = {}) => new Promise((res) => {
    if (L.fast) { res(right >= 0 ? right : 0); return; }
    film.tw(film, { bars: 0 }, 0.4);
    chips.innerHTML = ''; chips.classList.remove('hide'); const big = Object.keys(L.actors).filter((k) => !PEOPLE[k].small);
    // the side column sits at 760 to 1330. If a person's head is in there, the choices go in a row under the faces instead.
    const under = big.some((k) => { const a = L.actors[k], [hx] = film.screen(a.x, a.y - a.h * 0.8, 1); return hx > 700 && hx < 1390; });
    chips.classList.toggle('side', (big.length > 0 && !L.illus && !under) || !!L.illus?.sideChips); chips.classList.toggle('onpage', film.bg === 'book-open'); chips.classList.toggle('far', !!L.illus?.farChips);
    // a row of choices sits just above the speaker's name, however tall the line under it is
    chips.style.bottom = chips.classList.contains('side') || chips.classList.contains('onpage') || cap.classList.contains('hide') ? '' : Math.max(218, cap.offsetHeight - 56) + 'px';
    const btns = options.map((o, i) => el('button', { class: 'chipbtn', style: { animationDelay: 0.08 * i + 's' }, html: `<i>${i + 1}</i><span>${rich(L.sub(o))}</span>`, onclick: () => pick(i) }));
    btns.forEach((b) => chips.appendChild(b));
    let done = false;
    function pick(i) { if (done) return; done = true; sfx.pick(); btns.forEach((b, k) => b.classList.add(k === i ? 'picked' : 'gone')); L.keys = null; setTimeout(() => { chips.classList.add('hide'); chips.style.bottom = ''; res(i); }, 420); }
    L.keys = (e) => { const k = '1234'.indexOf(e.key); if (k >= 0 && btns[k]) pick(k); };
    setLive((ok) => pick(ok && right >= 0 ? right : right >= 0 ? (right + 1) % options.length : 0));
    setTimeout(() => btns[0]?.focus({ preventScroll: true }), 300);
  });

  // one button, in the scene
  L.button = (label) => new Promise((res) => {
    if (L.fast) { res(); return; }
    film.tw(film, { bars: 0 }, 0.4);
    chips.innerHTML = ''; chips.classList.remove('hide');
    const b = el('button', { class: 'chipbtn go', html: `<span>${label}</span>`, onclick: () => { sfx.tap(); chips.classList.add('hide'); res(); } });
    chips.appendChild(b); setLive(() => b.click()); setTimeout(() => b.focus({ preventScroll: true }), 200);
  });

  // A glowing ring on something in the painting: tap it. Rings follow the camera, so a ring made while the
  // camera is still moving ends up where the thing is.
  const tracked = [];
  function ringAt(spot, r, attrs) {
    const n = el('button', { class: 'ring', ...attrs });
    const t = { n, spot, r }; tracked.push(t); placeRing(t); root.appendChild(n);
    return n;
  }
  function placeRing(t) {
    let sx, sy, z = 1;
    if (t.spot === 'hand') { const p = film.hand.pos(film.t); sx = p.x; sy = p.ringY + 150; }
    else [sx, sy, z] = film.screen(t.spot[0], t.spot[1], 1);
    const r = t.r * z;
    t.n.style.left = sx - r + 'px'; t.n.style.top = sy - r + 'px'; t.n.style.width = t.n.style.height = r * 2 + 'px';
  }
  // the robot may only tap what a kid could see: a target outside the frame is a bug, so say so loudly
  const seen = (n) => { const x = parseFloat(n.style.left) + parseFloat(n.style.width) / 2, y = parseFloat(n.style.top) + parseFloat(n.style.height) / 2; if (x < 30 || x > W - 30 || y < 30 || y > H - 30) console.error(`lesson ${id}: a tap target is outside the frame at ${Math.round(x)}, ${Math.round(y)}`); };
  const dropRing = (n) => { const i = tracked.findIndex((t) => t.n === n); if (i >= 0) tracked.splice(i, 1); n.remove(); };
  L.tap = (x, y, r = 70, hint = '') => new Promise((res) => {
    if (L.fast) { res(); return; }
    film.tw(film, { bars: 0 }, 0.4);
    const ring = ringAt(x === 'hand' ? 'hand' : [x, y], r, { 'aria-label': hint || 'tap here', onclick: () => { sfx.tap(); dropRing(ring); if (hint) lbarSet(null); res(); } });
    if (hint) { lbarSet(hint); capHide(); }
    setLive(() => { seen(ring); ring.click(); });
  });
  L.ringAt = ringAt; L.dropRing = dropRing;
  L.rings = (spots, { r = 60 } = {}) => new Promise((res) => {
    const rings = spots.map((sp, i) => ringAt(sp, r, { onclick: () => { sfx.tap(); res({ i, clear: () => rings.forEach(dropRing), ring: rings[i] }); } }));
    L.ringEls = rings;
  });

  function lbarSet(text) { if (!text) { lbar.classList.add('hide'); return; } lbar.innerHTML = rich(L.sub(text)); lbar.classList.remove('hide'); lbar.classList.remove('pulse'); void lbar.offsetWidth; lbar.classList.add('pulse'); }
  L.bar = lbarSet;
  L.panel = (...kids) => { panel.className = 'fpanel'; panel.innerHTML = ''; panel.append(...kids.flat().filter(Boolean)); return panel; };
  L.panelOff = () => { panel.className = 'fpanel hide'; panel.innerHTML = ''; };
  L.capHide = capHide;
  L.root = () => root;

  function clearStage() {
    L.illus?.leave?.();
    film.sprites = []; film.lights = []; film.custom = null; film.dim = null; film.moths = new Moths(0);
    L.actors = {}; L.illus = null; L.book = null;
    bookLeft.classList.add('hide'); L.panelOff(); lbarSet(null); chips.classList.add('hide');
    root.querySelectorAll('.ring').forEach((n) => n.remove()); tracked.length = 0;
  }
  L.clearStage = clearStage;

  // ---------- the open field book ----------
  function place(node, r) { const [x, y, z] = film.screen(r.x, r.y, 1); Object.assign(node.style, { left: x + 'px', top: y + 'px', width: r.w * z + 'px', height: r.h * z + 'px' }); }
  L.spread = (idea, { lines = idea.page.lines.length, glow = 0 } = {}) => {
    L.book = { idea, glow };
    place(bookLeft, PAGE_L); bookLeft.classList.remove('hide'); bookLeft.className = 'bookleft';
    bookLeft.innerHTML = '';
    bookLeft.append(el('h3', { text: idea.page.title }), ...idea.page.lines.map((t, i) => el('p', { class: 'ln' + (i < lines ? '' : ' unseen'), html: rich(t) })));
    film.custom = bookArt(idea);
  };
  // The picture on the right-hand page, painted into the paper: soft edges, a little of the page showing through.
  const painted = new Map();
  function pagePicture(idea) {
    const art = idea.art || idea.page.art, key = art + '|' + (idea.crop || idea.id); if (painted.has(key)) return painted.get(key);
    const im = image(art); if (!im) return null;
    const c = idea.crop || ILLUS[idea.page?.illus]?.crop || [960, 0, 640, 900];
    const w = PAGE_R.w, h = PAGE_R.h, cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    const g = cv.getContext('2d');
    // cover the page with the crop, keeping its shape
    const k = Math.max(w / c[2], h / c[3]) * (im.width / 1600), sw = w / k, sh = h / k;
    const sx = c[0] / 1600 * im.width + (c[2] / 1600 * im.width - sw) / 2, sy = c[1] / 900 * im.height + (c[3] / 900 * im.height - sh) / 2;
    g.drawImage(im, sx, sy, sw, sh, 0, 0, w, h);
    // a brushed edge: keep the middle, let the border fall away unevenly
    const m = document.createElement('canvas'); m.width = w; m.height = h; const mg = m.getContext('2d');
    mg.filter = 'blur(16px)'; mg.fillStyle = '#000'; mg.beginPath(); mg.roundRect(46, 44, w - 92, h - 88, 40); mg.fill();
    mg.filter = 'blur(7px)'; const R = rng(key.length * 977 + 5);
    for (let i = 0; i < 90; i++) { const t = R.next() * 2 * (w + h - 184); let x, y; if (t < w - 92) { x = 46 + t; y = 44; } else if (t < w - 92 + h - 88) { x = w - 46; y = 44 + t - (w - 92); } else if (t < 2 * (w - 92) + h - 88) { x = 46 + t - (w - 92) - (h - 88); y = h - 44; } else { x = 46; y = 44 + t - 2 * (w - 92) - (h - 88); } mg.beginPath(); mg.ellipse(x, y, 10 + R.next() * 26, 8 + R.next() * 18, R.next() * 3, 0, 6.28); mg.fill(); }
    g.globalCompositeOperation = 'destination-in'; g.drawImage(m, 0, 0); g.globalCompositeOperation = 'source-over';
    painted.set(key, cv); return cv;
  }
  function bookArt(idea) {
    return {
      over(g, t) {
        if (film.bg !== 'book-open' || film.bgMix < 1) return;
        const pic = pagePicture(idea); if (!pic) return;
        const [x, y, z] = film.screen(PAGE_R.x, PAGE_R.y, 1), w = PAGE_R.w * z, h = PAGE_R.h * z;
        g.globalAlpha = 0.94; g.drawImage(pic, x, y, w, h); g.globalAlpha = 1;
        L.book?.draw?.(g, t, { x, y, w, h, z });
        if (L.book?.glow > 0.01) { const [lx, ly] = film.screen(PAGE_L.x + PAGE_L.w / 2, PAGE_L.y + PAGE_L.h / 2, 1); g.globalCompositeOperation = 'lighter'; const a = L.book.glow * (0.8 + 0.2 * Math.sin(t * 2.2)); const gg = g.createRadialGradient(lx, ly, 20, lx, ly, 460 * z); gg.addColorStop(0, `rgba(255,214,130,${0.42 * a})`); gg.addColorStop(1, 'rgba(255,214,130,0)'); g.fillStyle = gg; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over'; }
      },
    };
  }
  // the open book as a place the reading coach can write on (film/reading.mjs)
  L.openBook = async ({ dark = 0.12, closed = false } = {}) => {
    const want = closed ? 'book-closed' : 'book-open';
    if (film.bg === 'book-open' || film.bg === 'book-closed') { if (film.bg !== want) { film.setBg(want, 0.3); if (!L.fast) sfx.page(); await L.wait(0.45); } }
    else await B.SHOT({ pos: [want, 'still'], a: { dark, fade: 0.5, cam: [800, 450, 1], hand: 0.8, handx: 1506 } });
    if (closed) { bookLeft.classList.add('hide'); film.custom = null; }
  };
  L.leftPage = (nodes, cls = '') => { place(bookLeft, PAGE_L); bookLeft.className = 'bookleft ' + cls; bookLeft.innerHTML = ''; bookLeft.append(...[nodes].flat().filter(Boolean)); return bookLeft; };
  L.rightArt = (art, crop) => { const keep = L.book?.draw; L.book = { idea: L.book?.idea, glow: 0, draw: keep }; film.custom = art ? bookArt({ art, crop, id: art }) : null; };
  L.pageRect = () => PAGE_R;

  // ---------- the beats ----------
  const B = {
    async SHOT(b) {
      if (film.bg && !L.fast) await L.tw(film, { black: 1 }, b.a.out ?? 0.35, 'in');
      clearStage(); capHide();
      film.setBg(b.pos[0]);
      film.dark = b.a.dark ?? 0; film.bars = b.a.bars ?? 0; film.warm = 0; film.handheld = b.pos.includes('still') ? 0 : 1;
      const c = b.a.cam || [800, 450, 1]; Object.assign(film.cam, { x: c[0], y: c[1], zoom: c[2] || 1 });
      film.finishAll();
      const hd = film.hand; if (hd.up > 0.05 || hd.rest) { hd.x = b.a.handx ?? 1432; hd.up = b.a.hand ?? 1; hd.rest = 0; }
      L.tw(film, { black: 0 }, b.a.fade ?? 0.8, 'out');
      await L.wait(b.a.hold ?? 0.25);
    },
    async CAM(b) { const c = b.a.to; const p = L.tw(film.cam, { x: c[0], y: c[1], zoom: c[2] ?? film.cam.zoom }, b.a.in ?? 2, b.a.e || 'io'); if (!b.pos.includes('nowait')) await p; },
    async WAIT(b) { await L.wait(Number(b.pos[0]) || 1); },
    async BARS(b) { L.tw(film, { bars: Number(b.pos[0]) || 0 }, 0.5); },
    async DARK(b) { const p = L.tw(film, { dark: Number(b.pos[0]) || 0 }, b.a.in ?? 1.2); if (!b.pos.includes('nowait')) await p; },
    async WARM(b) { L.tw(film, { warm: Number(b.pos[0]) || 0 }, b.a.in ?? 1.2); },
    async FOG(b) { const r = b.a.region || [1000, 1760, 300, 900]; film.dim = new Dim({ x0: r[0], x1: r[1], y0: r[2], y1: r[3] }, b.a.n ?? 12); film.dim.amount = b.a.amount ?? 0.8; },
    async MOTHS(b) { film.moths = new Moths(Number(b.pos[0]) || 0); },
    async AMB(b) { ambient?.(b.pos[0] === 'off' ? 0 : Number(b.pos[0]) || 0.5); },
    async SFX(b) { if (!L.fast) sfx[b.pos[0]]?.(); },
    async LIGHT(b) {
      let l = film.lights.find((x) => x.id === b.pos[0]);
      if (!l) { if (!b.a.at) return; l = { id: b.pos[0], x: b.a.at[0], y: b.a.at[1], r: b.a.r ?? 260, power: 0, seed: film.lights.length * 1.7, core: b.a.core ?? 0.45, color: b.a.color === 'moon' ? '160,180,255' : AMBER, veilOnly: b.pos.includes('veil') }; film.lights.push(l); }
      const p = L.tw(l, { power: b.a.power ?? 1 }, b.a.in ?? 1, 'out');
      if (b.pos.includes('wait')) await p;
    },
    async PROP(b) {
      const s = film.add({ name: b.pos[0], img: b.a.img, x: b.a.at[0], y: b.a.at[1], h: b.a.h ?? 300, p: b.a.p ?? 1, z: b.a.z ?? b.a.at[1], idle: b.a.idle || 'none', over: b.pos.includes('over'), alpha: b.a.alpha ?? 1, ax: b.a.ax ?? 0.5, ay: b.a.ay ?? 1, flip: b.pos.includes('flip'), rot: b.a.rot ?? 0 });
      if (b.a.fade) { const a = s.alpha; s.alpha = 0; L.tw(s, { alpha: a }, b.a.fade); }
    },
    // MOVE is two beats with one name: a sprite moved across the scene, or (MOVE gist, MOVE why...) a reading move
    async MOVE(b) {
      if (MOVES[b.pos[0]] && !film.find(b.pos[0]) && !L.actors[b.pos[0]]) { L.vars.ok = await reading.move(L, b.pos[0], { part: b.a.part != null ? b.a.part - 1 : null, stage: b.a.stage ?? null, who: b.a.who, teach: b.pos.includes('teach') }); return; }
      const s = film.find(b.pos[0]) || L.actors[b.pos[0]]; if (!s) return;
      const to = {}; if (b.a.to) { to.x = b.a.to[0]; to.y = b.a.to[1]; } for (const k of ['h', 'alpha', 'rot']) if (b.a[k] != null) to[k] = b.a[k];
      const p = L.tw(s, to, b.a.in ?? 1, b.a.e || 'io'); if (!b.pos.includes('nowait')) await p;
    },
    async REMOVE(b) { const s = film.find(b.pos[0]); if (s) { await L.tw(s, { alpha: 0 }, b.a.in ?? 0.4); film.remove(s); } },
    async ENTER(b) {
      const who = b.pos[0], P = PEOPLE[who], poses = P.poses || { base: { img: P.art } }, pose = b.a.pose || 'base', p0 = poses[pose] || poses.base;
      const at = b.a.at || [420, 868];
      const s = film.add({ name: who, img: p0.img, x: at[0], y: at[1], h: b.a.h ?? (P.small ? 170 : 560), ax: p0.ax ?? 0.5, z: b.a.z ?? at[1], idle: P.idle || 'breathe', over: b.pos.includes('over'), flip: b.pos.includes('flip') });
      if (p0.light) s.lights.push({ dx: p0.light[0], dy: p0.light[1], r: 0.95, power: 1, core: 0.5 });
      if (P.small) s.lights.push({ dx: 0, dy: -0.5, r: 1.5, power: 0.5, core: 0, color: '200,190,255' });
      L.actors[who] = s; s.poseName = pose; s.baseH = s.h; s.h = s.baseH * (p0.k || 1);
      const from = b.a.from || 'fade';
      if (L.fast) return;
      if (from === 'left' || from === 'right') { const x = s.x; s.x = from === 'left' ? -260 : 1860; s.talking = 0.9; await L.tw(s, { x }, b.a.in ?? 2.2, 'out'); s.talking = 0; }
      else if (from === 'fly') { const x = s.x, y = s.y; s.x = b.a.start?.[0] ?? 1700; s.y = b.a.start?.[1] ?? 100; await Promise.all([L.tw(s, { x }, b.a.in ?? 1.6, 'out'), L.tw(s, { y }, b.a.in ?? 1.6, 'back')]); }
      else { s.alpha = 0; await L.tw(s, { alpha: 1 }, b.a.in ?? 0.6); }
    },
    async EXIT(b) { const s = L.actors[b.pos[0]]; if (!s) return; if (b.a.to === 'left' || b.a.to === 'right') { s.talking = 0.9; await L.tw(s, { x: b.a.to === 'left' ? -300 : 1900 }, b.a.in ?? 2, 'in'); } else await L.tw(s, { alpha: 0 }, 0.5); film.remove(s); delete L.actors[b.pos[0]]; },
    async POSE(b) { setPose(b.pos[0], b.pos[1]); await L.wait(b.a.hold ?? 0.3); },
    async ORBIT(b) {
      const s = L.actors[b.pos[0]]; if (!s) return;
      if (b.pos.includes('off')) { s.orbit = null; if (b.a.at) await L.tw(s, { x: b.a.at[0], y: b.a.at[1] }, b.a.in ?? 0.9, 'io'); return; }
      s.orbit = { hand: b.pos.includes('hand'), cx: b.a.at?.[0] ?? 800, cy: b.a.at?.[1] ?? 450, r: b.a.r ?? 150, w: b.a.w ?? 2.1, k: 0 };
    },
    async SAY(b) { await L.say(b.pos[0], b.text, { pose: b.a.pose }); },
    async NARR(b) { await L.say('narrator', b.text); },
    async HUSH() { capHide(); },
    async TITLE(b) { if (L.fast) return; lawEl.className = 'filmtitle'; lawEl.textContent = b.text; await L.hold(b.a.hold ?? 3.4); lawEl.classList.add('out'); await L.wait(0.9); lawEl.className = 'hide'; },
    async LAW(b) {
      if (L.fast) return; capHide();
      lawEl.className = 'lawtext'; lawEl.innerHTML = '';
      b.text.split(' ').forEach((w, i) => lawEl.appendChild(el('span', { text: w, style: { animationDelay: 0.16 * i + 's' } })));
      speakLine(L.id, 'narrator', b.text); sfx.bell?.();
      await L.hold(b.a.hold ?? 3.6, 0.16 * b.text.split(' ').length + 0.7); lawEl.classList.add('out'); await L.wait(0.8); lawEl.className = 'hide';
    },
    async HAND(b) {
      const h = film.hand;
      if (b.a.x != null) h.x = b.a.x;
      if (b.a.up != null) { const p = L.tw(h, { up: b.a.up }, b.a.in ?? 1.1, 'back'); if (b.pos.includes('wait')) await p; }
      if (b.a.power != null) { if (b.a.power > h.power && !L.fast) { sfx.relight?.(); film.sparks.burst(h.x, h.pos(film.t).ringY + 150, 22, GOLD); h.flare = 0.6; } await L.tw(h, { power: b.a.power }, b.a.in ?? 0.9, 'out'); }
      if (b.pos.includes('flare') && !L.fast) { h.flare = 1; film.sparks.burst(h.x, h.pos(film.t).ringY + 150, 60, GOLD); sfx.owned?.(); }
    },
    async BAR(b) { lbarSet(b.pos[0] === 'off' ? null : b.text); },
    async PAUSE() {},
    async PART(b) { const i = L.parts.findIndex((p) => p.name === b.pos[0]); pips.forEach((n, k) => { n.classList.toggle('on', k <= i); n.classList.toggle('now', k === i); }); L.part = b.pos[0]; log('lesson', { id, part: b.pos[0] }); if (only && L.started && from !== b.pos[0]) { L.dead = true; if (onDone) onDone(L.vars); return; } if ((nested ? from : from || param('at')) === b.pos[0]) { L.fast = false; L.started = true; film.finishAll(); } },
    async TAP(b) { const hand = b.pos.includes('hand'); await L.tap(hand ? 'hand' : b.a.at[0], hand ? 0 : b.a.at[1], b.a.r ?? 70, b.text); if (hand) film.hand.vel += 0.5; },
    async BUTTON(b) { await L.button(b.text); },
    async GUESS(b) {
      if (b.text) await L.say(b.pos[0] || L.mentor, b.text, { keep: true, pose: b.a.pose });
      const i = await L.choose(b.opts.map((o) => o.text));
      L.vars[b.a.key || 'guess'] = b.opts[i].text; log('guess', { lesson: id, key: b.a.key, pick: i }); keepGuess(id, b.a.key, b.opts[i].text);
      if (b.opts[i].reply) await L.say(b.pos[0] || L.mentor, b.opts[i].reply);
    },
    // one try, then the truth either way
    async QUIZ(b) {
      const who = b.pos[0] || L.mentor, right = b.opts.findIndex((o) => o.right);
      if (b.text) await L.say(who, b.text, { keep: true, pose: b.a.pose });
      const i = await L.choose(b.opts.map((o) => o.text), { right });
      const ok = i === right; L.vars.ok = ok; log('answer', { lesson: id, beat: b.line, ok: ok ? 1 : 0, pick: i });
      if (!L.fast) (ok ? sfx.line : sfx.dim)?.();
      const reply = b.opts[i].reply || (ok ? null : b.opts[right].reply);
      if (reply) await L.say(who, reply, { pose: ok ? b.a.yes : b.a.no });
      if (!ok && b.opts[i].block) await run(script.blocks[b.opts[i].block]);
    },
    async CHOOSE(b) {
      if (b.text) await L.say(b.pos[0] || L.mentor, b.text, { keep: true, pose: b.a.pose });
      const i = await L.choose(b.opts.map((o) => o.text));
      L.vars[b.a.key || 'choice'] = b.opts[i].text; log('choice', { lesson: id, beat: b.line, pick: i });
      if (b.opts[i].reply) await L.say(b.pos[0] || L.mentor, b.opts[i].reply);
      if (b.opts[i].block) await run(script.blocks[b.opts[i].block]);
      if (b.pos.includes('each')) for (const [k, o] of b.opts.entries()) if (k !== i && o.block) await run(script.blocks[o.block]);
    },
    // ----- answers the kid makes (film/coach.mjs): typed, spoken or built, judged whole, hinted by analogy -----
    async EXPLAIN(b) { await explain(L, b); },
    async THINK(b) { await think(L, b); },
    async TYPE(b) { await typeIt(L, b); },
    async MATCH(b) { await matchIt(L, b); },
    async BUILD(b) { await buildIt(L, b); },
    async LINE(b) { await lineIt(L, b); },
    // the causal model (film/illus/model.mjs): MODEL is an answer made on the lamp board; PLAY is free and never marked
    async MODEL(b) { await modelIt(L, b); },
    async PLAY(b) { await playIt(L, b); },
    async PREDICT(b) { const t = await predict(L, b); if (t != null && !b.pos.includes('nokeep')) keepGuess(id, b.a.key, L.vars[b.a.key || 'guess']); },
    async RUN(b) { await run(script.blocks[b.pos[0]]); },
    async IF(b) { if (L.vars[b.pos[0]] ? !b.pos.includes('not') : b.pos.includes('not')) await run(script.blocks[b.a.run]); },

    // ----- the field book -----
    async BOOK(b) {
      const idea = IDEAS[b.a.idea];
      await B.SHOT({ pos: ['book-open', 'still'], a: { dark: b.a.dark ?? 0.12, fade: 0.5, cam: [800, 450, 1], hand: 0.8, handx: 1506 } });
      L.spread(idea, { lines: b.pos.includes('blank') ? 0 : idea.page.lines.length });
      if (!L.fast) sfx.page();
      // the reading coach, before the first line (once the reading chapter has been started): film/reading.mjs
      if (!L.fast && reading.coached(idea)) { await reading.pageCoach(L, 'before', idea); await L.openBook({}); L.spread(idea, { lines: b.pos.includes('blank') ? 0 : idea.page.lines.length }); }
    },
    // dive into the right-hand page: the picture becomes the world
    async ENTERPAGE(b) {
      const idea = L.book.idea, mod = ILLUS[idea.page.illus];
      if (!L.fast) { bookLeft.classList.add('hide'); await Promise.all([L.tw(film.cam, { x: PAGE_R.x + PAGE_R.w / 2, y: PAGE_R.y + PAGE_R.h / 2, zoom: 2.3 }, 0.9, 'in'), L.tw(film, { black: 1 }, 0.9, 'in')]); }
      film.hand.rest = film.hand.up; film.hand.up = 0;
      clearStage(); film.setBg(idea.page.art); Object.assign(film.cam, { x: 800, y: 450, zoom: 1 }); film.handheld = 1; film.dark = b.a.dark ?? 0.18;
      L.book = { idea };
      L.illus = mod.make(L); film.custom = L.illus;
      L.tw(film, { black: 0 }, 0.7, 'out'); await L.wait(0.3);
    },
    async LEAVEPAGE(b) { const idea = L.book.idea; await L.tw(film, { black: 1 }, 0.4, 'in'); clearStage(); film.setBg('book-open'); film.handheld = 0; Object.assign(film.cam, { x: 800, y: 450, zoom: 1 }); film.dark = 0.12; L.spread(idea); if (film.hand.rest) { film.hand.x = 1506; L.tw(film.hand, { up: 0.8 }, 0.9, 'back'); film.hand.rest = 0; } L.tw(film, { black: 0 }, 0.5, 'out'); await L.wait(0.3);
      if (!L.fast && reading.coached(idea)) { await reading.pageCoach(L, 'move', idea); L.spread(idea); } },
    async READ(b) { const idea = L.book.idea, i = Number(b.pos[0]) - 1; await L.say(b.a.who || L.mentor, idea.page.lines[i], { pose: b.a.pose }); },
    async DO(b) { await L.illus?.steps?.[b.pos[0]]?.(b); },
    // a living illustration that is not a page of the book: ILLUS jars, ILLUS off
    async ILLUS(b) { if (b.pos[0] === 'off') { L.illus?.leave?.(); L.illus = null; film.custom = null; return; } L.illus = ILLUS[b.pos[0]].make(L, b.a); L.illus.sideChips = ILLUS[b.pos[0]].chips === 'side'; film.custom = L.illus; },
    async SET(b) { for (const k in b.a) L.vars[k] = b.a[k]; },
    // RECALL hook: what the kid guessed under that key in an earlier lesson, as [[hook]]; `had` + key says whether there was one
    async RECALL(b) { const k = b.pos[0], g = guessBefore(k, id); if (g) { L.vars[k] = g; L.vars['had' + k] = 1; } },

    // reading it again: the page glows, the lantern doesn't
    async REREAD(b) {
      if (L.fast) return;
      const lines = [...bookLeft.querySelectorAll('.ln')]; let n = 0;
      lbarSet('Read it again. Tap each line as you read it.');
      await new Promise((res) => {
        lines.forEach((ln) => { ln.classList.add('tappable'); ln.tabIndex = 0; ln.onclick = () => { if (ln.classList.contains('read')) return; ln.classList.add('read'); n++; sfx.pick(); film.tw(L.book, { glow: n / lines.length }, 0.6); if (n === lines.length) setTimeout(res, 900); }; });
        setLive(() => lines.forEach((ln) => ln.click()));
      });
      lines.forEach((ln) => { ln.classList.remove('tappable'); ln.onclick = null; });
      lbarSet(null);
    },

    // Close the book and say it. The kid says or types what the page said, and the page checks it against its
    // key ideas. Nothing is ticked by hand (Ted, 12/4). What was missed is read again, then said with the book shut.
    async SAYIT(b) {
      const idea = IDEAS[b.a.idea] || L.book?.idea, h = film.hand;
      const bar = (t) => { if (b.pos.includes('bar')) lbarSet(t); };
      if (L.fast) { h.power = 1; return; }
      capHide();
      if (reading.coached(idea)) { if (film.bg !== 'book-open' && film.bg !== 'book-closed') { await L.openBook({}); L.spread(idea); } await reading.pageCoach(L, 'after', idea); lbarSet(null); return; }
      if (film.bg !== 'book-open' && film.bg !== 'book-closed') { await B.SHOT({ pos: ['book-closed', 'still'], a: { dark: 0.12, fade: 0.5, cam: [800, 450, 1], hand: 0.8, handx: 1506 } }); }
      let got = idea.points.map(() => false);
      await sayIt(L, idea, {
        bar, who: L.mentor,
        async closeBook(round) {
          if (film.bg === 'book-closed') return;
          if (round) { L.spread(idea); bookLeft.querySelectorAll('.ln').forEach((ln, i) => { if (!got[i]) ln.classList.add('missed'); }); }
          bar(round ? 'Read the marked part. Then close the book.' : 'Close the book.'); await L.button('Close the book');
          bookLeft.classList.add('hide'); film.custom = null; film.setBg('book-closed', 0.3); sfx.page(); await L.wait(0.5);
        },
        async openBook() { film.setBg('book-open', 0.3); sfx.page(); await L.wait(0.45); L.book = { idea, glow: 0 }; film.custom = bookArt(idea); },
        async showPoints(g) {
          got = g.slice();
          place(bookLeft, PAGE_L); bookLeft.className = 'bookleft ticks'; bookLeft.innerHTML = '';
          bookLeft.append(el('h3', { text: 'What the page heard you say' }), ...idea.points.map((t, i) => el('div', { class: 'point heard' + (g[i] ? ' sel' : ' missed') }, el('i', { text: g[i] ? '✓' : '' }), el('span', { html: rich(t) }))));
          await L.wait(0.9);
        },
      });
      lbarSet(null);
    },

    // ----- reading on your own: articles and the reading coach (film/reading.mjs; LEARNING-DESIGN.md section 31) -----
    //   ARTICLE art.cave [front]     open the book on an article (front: its title, headings and bold words)
    //   PART... SECTION 2 [mark=why|stop] [words] [wait]   show a part; the kid reads it and presses "I read it"
    //   MOVE gist [stage=0] part=2  one move of the routine, done on that part
    //   WHATDO why part=3            only the question "What do you do here?" and its explanation
    //   ROUTINE art.light [stage=1] [stops=2] [nobefore] [noafter]   the whole routine on an article, coached by the schedule
    //   AFTER art.cave               close the book, answer the saved questions, open and fix
    //   COACH before|move|after idea=page.stones     the same coach on a short page of the field book
    //   WAYS key=ut                  the four ways of thinking about your best friend (Build a concept bubble)
    async ARTICLE(b) { await reading.open(L, b.pos[0], { front: b.pos.includes('front'), quiet: b.pos.includes('quiet') }); },
    async SECTION(b) { await reading.section(L, Number(b.pos[0]) - 1, { mark: b.a.mark, words: b.pos.includes('words'), wait: !b.pos.includes('nowait'), front: b.pos.includes('front') }); },
    async WHATDO(b) { L.vars.ok = await reading.whatDo(L, b.a.who || L.mentor, b.pos[0], b.text || null, { part: b.a.part != null ? b.a.part - 1 : null }); },
    async ROUTINE(b) { await reading.routine(L, b.pos[0], { stage: b.a.stage ?? null, stops: b.a.stops ?? 1, before: !b.pos.includes('nobefore'), after: !b.pos.includes('noafter'), who: b.a.who }); },
    async AFTER(b) { await reading.after(L, b.pos[0] || null, { who: b.a.who, tell: b.pos.includes('tell'), all: b.pos.includes('all'), plain: b.pos.includes('plain') }); },
    //   DRILL art.cave art.light n=5   "What do you do here?" on places in those articles, mixed, nothing named first
    async DRILL(b) { await reading.drill(L, b.pos, { n: b.a.n ?? 5, who: b.a.who }); },
    async COACH(b) { await reading.pageCoach(L, b.pos[0], IDEAS[b.a.idea] || L.book?.idea, { who: b.a.who }); },
    async WAYS(b) { await ways.fourWays(L, b); },
    async COLORQ(b) { await ways.colorQ(L, b); },
    async BACKWARD(b) { await ways.backward(L, b); },
    async TAUGHT(b) { reading.taught(b.pos); },

    // put sentence pieces in order to build an explanation
    async ORDER(b) {
      const who = b.pos[0] || L.mentor, right = b.opts.map((o) => o.text);
      if (b.text) await L.say(who, b.text, { keep: true, pose: b.a.pose });
      if (L.fast) return;
      const R = rng(b.line * 7 + 3); let order;
      do { order = R.shuffle(right.map((_, i) => i)); } while (order.every((v, i) => v === i));
      for (;;) {
        const picked = [];
        const ok = await new Promise((res) => {
          const slots = el('ol', { class: 'slots' }), pool = el('div', { class: 'pool' });
          const go2 = el('button', { class: 'btn small', text: 'That\'s my answer', disabled: true, onclick: () => res(picked.every((v, i) => v === i)) });
          const draw = () => {
            slots.innerHTML = ''; pool.innerHTML = '';
            right.forEach((_, i) => slots.appendChild(picked[i] != null ? el('li', {}, el('button', { class: 'card in', html: rich(right[picked[i]]), onclick: () => { picked.splice(i, 1); sfx.tap(); draw(); } })) : el('li', { class: 'empty' })));
            order.filter((v) => !picked.includes(v)).forEach((v) => pool.appendChild(el('button', { class: 'card', html: rich(right[v]), onclick: () => { picked.push(v); sfx.pick(); draw(); } })));
            go2.disabled = picked.length < right.length;
          };
          draw();
          L.panel(el('div', { class: 'order' }, el('p', { text: 'Tap the pieces in the order you would say them.' }), slots, pool, el('div', { class: 'row' }, go2)));
          setLive((okk) => { picked.length = 0; (okk ? right.map((_, i) => i) : order).forEach((v) => picked.push(v)); draw(); go2.click(); });
        });
        log('order', { lesson: id, beat: b.line, ok: ok ? 1 : 0 });
        L.panelOff();
        if (ok) { sfx.line?.(); break; }
        sfx.dim?.();
        const first = picked.findIndex((v, i) => v !== i);
        await L.say(who, b.a.hint ? String(b.a.hint).replace(/_/g, ' ') : first === 0 ? 'Hmm. Start with what goes wrong.' : 'The start is right. Look at what comes next.', { keep: true });
      }
    },

    // Out of the game. The story stops, and a plain card says what the craft is in the real world and what
    // scientists found when they tested it. The kid guesses the result before they see it.
    //   - say: a line          - ask: the question to guess        - bar: label = number   (* marks the true winner)
    //   - then: said after the bars are shown                      - game: the last line, tying it back to Emberwick
    async SCIENCE(b) {
      if (L.fast) return;
      capHide(); hushVoice();
      const rows = { say: [], bar: [], then: [], ask: null, game: null, unit: String(b.a.unit || '').replace(/_/g, ' ') };
      for (const o of b.opts || []) { const m = o.text.match(/^(\w+):\s*(.*)$/); if (!m) continue; const [, k, v] = m; if (k === 'bar') { const mm = v.match(/^(.*?)\s*=\s*([\d.]+)(?:\s*:\s*(.*))?$/); rows.bar.push({ label: mm[1], n: Number(mm[2]), show: mm[3], win: o.right }); } else if (k === 'ask' || k === 'game') rows[k] = v; else rows[k]?.push(v); }
      await L.tw(film, { black: 0.72 }, 0.6); sfx.page();
      const card = el('div', { class: 'science' });
      const body = el('div', { class: 'body' });
      card.append(el('div', { class: 'stamp', text: 'Out of the game · this part is real' }), el('h3', { text: b.text }), body);
      root.appendChild(card);
      const next = (label) => new Promise((res) => { const btn = el('button', { class: 'sbtn', text: label, onclick: () => { btn.remove(); sfx.tap(); res(); } }); card.appendChild(btn); setLive(() => btn.click()); setTimeout(() => btn.focus({ preventScroll: true }), 60); });
      for (const t of rows.say) body.appendChild(el('p', { html: rich(L.sub(t)) }));
      const max = Math.max(...rows.bar.map((r) => r.n), 1);
      if (rows.ask && rows.bar.length) {
        body.appendChild(el('p', { class: 'q', html: rich(rows.ask) }));
        const chart = el('div', { class: 'chart' });
        const picks = rows.bar.map((r, i) => { const fill = el('i'); const val = el('b', { text: '' }); const row = el('button', { class: 'brow', onclick: () => choose(i) }, el('span', { class: 'lab', text: r.label }), el('span', { class: 'track' }, fill), val); row.fill = fill; row.val = val; return row; });
        chart.append(...picks); body.appendChild(chart);
        let chose;
        const pick = new Promise((res) => { chose = res; });
        function choose(i) { picks.forEach((p, k) => { p.disabled = true; p.classList.toggle('mine', k === i); }); sfx.pick(); chose(i); }
        setLive((ok) => choose(Math.max(0, rows.bar.findIndex((r) => !!r.win === !!ok))));
        const i = await pick;
        log('guess', { lesson: id, key: 'science', pick: i, ok: rows.bar[i].win ? 1 : 0 });
        await L.wait(0.35);
        picks.forEach((p, k) => { const r = rows.bar[k]; p.classList.add('shown'); if (r.win) p.classList.add('win'); p.fill.style.width = (r.n / max) * 100 + '%'; p.val.textContent = r.show ?? `${r.n}${rows.unit ? ' ' + rows.unit : ''}`; });
        (rows.bar[i].win ? sfx.line : sfx.dim)?.();
        await L.wait(1.3);
      }
      for (const t of rows.then) body.appendChild(el('p', { html: rich(L.sub(t)) }));
      if (rows.game) body.appendChild(el('p', { class: 'game', html: rich(rows.game) }));
      await next('Back to Emberwick');
      card.classList.add('out'); await L.wait(0.3); card.remove();
      await L.tw(film, { black: 0 }, 0.6);
    },

    async ASK(b) {
      capHide();
      const idea = b.a.idea;
      if (L.fast) { L.vars.ok = L.vars.lit = true; return; }
      if (idea === 'frac.sub-unlike' || idea === 'frac.add-unlike') {
        const res = await work(L.S, { kicker: b.text || PEOPLE[L.mentor].name, op: idea === 'frac.add-unlike' ? '+' : '−', faded: b.a.faded || 0, why: !!b.a.why, mixed: !!b.a.mixed, hard: b.a.hard ?? 1 });
        closeWork(); L.vars.ok = res.ok; L.vars.lit = res.lit;
        if (res.lit && b.a.gain) { const h = film.hand; sfx.relight?.(); film.sparks.burst(h.x, h.pos(film.t).ringY + 150, 22, GOLD); h.flare = 0.5; L.tw(h, { power: Math.min(1, h.power + b.a.gain) }, 0.8, 'out'); }
        log('answer', { lesson: id, idea, ok: res.ok ? 1 : 0, lit: res.lit ? 1 : 0, how: res.how, part: 'work' });
        return;
      }
      const res = await ask(idea, b.a.level ?? 2, L.S, { kicker: b.text || PEOPLE[L.mentor].name, mend: !b.pos.includes('nomend') });
      closeAsk(); L.vars.ok = res.ok; L.vars.lit = res.ok || !!res.twinOk;
      if (L.vars.lit && b.a.gain) { const h = film.hand; sfx.relight?.(); film.sparks.burst(h.x, h.pos(film.t).ringY + 150, 22, GOLD); h.flare = 0.5; L.tw(h, { power: Math.min(1, h.power + b.a.gain) }, 0.8, 'out'); }
      log('answer', { lesson: id, idea, lv: res.level, ok: res.ok ? 1 : 0, tag: res.ok ? '' : res.tag, ms: Math.round(res.ms), part: res.part, twin: res.twinOk });
    },

    // a problem out on a trail: asked at the kid's edge and graded like any light brought back (mind/play.mjs)
    async VENTURE(b) {
      capHide();
      if (L.fast) { L.vars.ok = L.vars.lit = true; return; }
      const { relight } = await import('../mind/play.mjs');
      const out = await relight(b.a.idea, { kicker: b.text || undefined, floor: b.a.floor });
      closeAsk(); L.vars.ok = out.res.ok; L.vars.lit = out.res.ok || !!out.res.twinOk; L.vars.owned = !!out.moved.owned;
    },
    // a sheet of paper over the scene: PAPER kicker=Words_here sign=Who | Title, then one "- line" for each paragraph
    async PAPER(b) {
      capHide();
      if (L.fast) return;
      const { paper } = await import('../parts/paper.mjs');
      const words = (v) => (v == null ? null : String(v).replace(/_/g, ' '));
      await paper(root, { kicker: words(b.a.kicker) || '', title: b.text || null, lines: (b.opts || []).map((o) => o.text), sign: words(b.a.sign), button: words(b.a.button) || 'Keep it' });
    },
    // TIP | what a good learner would be doing right now   - picture: ...   - say: ...   - check: a fill-in   (TIP off clears it)
    async TIP(b) { if (nested) return; if (b.pos[0] === 'off') setTip(null); else setTip(readTip(b, L.sub), { quiet: L.fast }); },
    async KINDLE(b) {
      if (onDone) { if (!plain) finish(); L.dead = true; return onDone(L.vars); }
      finish();
      const { house } = await import('../scenes/house.mjs');
      go(() => house({ placing: b.pos.slice(), lesson: id }));
      L.dead = true;
    },
    async DONE() { if (!plain) finish(); L.dead = true; onDone ? onDone(L.vars) : (await import('../scenes/town.mjs').then((m) => go(() => m.town()))); },
  };
  L.B = B;

  function finish() {
    const S = L.S; S.seen[`lesson:${id}`] = { done: true, t: now() };
    const craft = script.meta.craft; if (craft) { S.crafts[craft] = S.crafts[craft] || { step: 1, used: {}, own: 0 }; }
    log('lesson', { id, done: 1 }); tend(); save();
  }

  async function run(list) {
    if (!list) return;
    for (const b of list) {
      if (L.dead) return;
      if ((b.a.if && !L.vars[b.a.if]) || (b.a.unless && L.vars[b.a.unless])) continue;   // any beat can wait on something the kid did
      const fn = B[b.key];
      if (!fn) { console.warn(`lesson ${id}, line ${b.line}: no beat called ${b.key}`); continue; }
      try { await fn(b); } catch (e) { console.error(`lesson ${id}, line ${b.line} (${b.key})`, e); }
    }
  }

  return {
    async enter(r) {
      root = r; root.classList.add('film');
      const text = given ?? await fetch(`src/content/lessons/${id}.txt`, { cache: 'no-store' }).then((x) => x.text());
      script = parse(text); L.script = script; L.mentor = script.meta.mentor || 'wren';
      L.parts = [...script.beats, ...Object.values(script.blocks).flat()].filter((b) => b.key === 'PART').sort((x, y) => x.line - y.line).map((b) => ({ name: b.pos[0], label: b.text }));
      await Promise.all([load([...artOf(script, PEOPLE), 'lantern', 'mitten', 'book-open', 'book-closed']), given ? null : loadVoices(id)]);
      await load((script.meta.ideas || '').split(/\s+/).map((i) => IDEAS[i]?.page?.art).filter(Boolean));
      film.hand = new HandLantern();
      pips = L.parts.map((p) => el('i', { title: p.label }));
      cap = el('div', { class: 'cap hide' }, capWho = el('div', { class: 'who' }), capWords = el('div', { class: 'words' }));
      chips = el('div', { class: 'chips hide' }); lbar = el('div', { class: 'lbar hide' }); panel = el('div', { class: 'fpanel hide' }); bookLeft = el('div', { class: 'bookleft hide' }); lawEl = el('div', { class: 'hide' });
      const catcher = el('div', { class: 'catch', onclick: () => skip?.(true) });
      nextBtn = el('button', { class: 'fnext hide', 'aria-label': 'Next', html: '<span>Next</span><i>▸</i>', onclick: (e) => { e.stopPropagation(); sfx.tap(); skip?.(); } });
      root.append(catcher, bookLeft, lawEl, cap, nextBtn, chips, panel, lbar, el('div', { class: 'pips' }, pips), gear('infilm'),
        el('button', { class: 'ghost leave', text: 'Leave', onclick: async () => { L.dead = true; hushVoice(); if (onLeave) return onLeave(L.vars); const m = await import('../scenes/town.mjs'); go(() => m.town()); } }));
      L.fast = nested ? !!from : !!(from || param('at'));      // ?at= skips ahead in the page's own lesson, never in one opened over it
      run(script.beats).then(() => { if (!L.dead) B.DONE(); });
    },
    leave() { L.dead = true; hushVoice(); if (nested) return; closeAsk(); closeWork(); bulbOff(); },
    key(e) { if (e.target.tagName === 'TEXTAREA' || e.target.tagName === 'INPUT') return; if (settingsOpen() || bulbOpen()) return; if (L.keys) L.keys(e); if ((e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowRight') && e.target.tagName !== 'BUTTON') { e.preventDefault(); skip?.(); } },
    update(dt) {
      film.update(dt);
      for (const s of film.sprites) if (s.orbit) {
        const o = s.orbit; o.k = Math.min(1, o.k + dt * 0.8);
        let cx = o.cx, cy = o.cy;
        if (o.hand) { const p = film.hand.pos(film.t); [cx, cy] = film.world(p.x, p.ringY + 150); }
        const a = film.t * o.w + s.seed, tx = cx + Math.cos(a) * o.r, ty = cy + Math.sin(a) * o.r * 0.5;
        s.x += (tx - s.x) * Math.min(1, dt * 4) * o.k; s.y += (ty - s.y) * Math.min(1, dt * 4) * o.k; s.flip = Math.sin(a) > 0; s.over = true;
      }
      L.illus?.update?.(dt);
      for (const t of tracked) placeRing(t);
    },
    draw(g, t) { film.draw(g, t); },
  };
}

export { Sprite };
