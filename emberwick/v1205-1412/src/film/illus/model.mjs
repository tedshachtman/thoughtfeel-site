// The causal model (Ted, 12/5): causal reasoning taught on one object a kid can point at and play with.
// It is a two-layer net. Kids never hear that name, never compute it, and never see a number on it.
//
//   a row of lamps below   the makers: things you can notice (properties), pieces of evidence, or possible causes
//   a row of lamps above   what they make light up: what the thing could be, an answer, or what happened
//   threads between        light a lamp below and its light climbs every thread tied to it
//   a thread's thickness   its weight: a thick thread carries more light (a cause that happens a lot)
//
// Forwards: light what you notice and see what lights up. Backwards: a lamp above is already lit (blue: it
// happened, nobody knows how yet); find what below would light it. It turns gold when something below explains it.
//
//   DO model m at=795,397 w=710 h=398 tgap=400 full=3      then, under it:
//     - low: whiskers / a purr / soft fur                    the lamps below, left to right
//     - top: a cat = whiskers, a purr*2, soft fur            a lamp above and the lamps tied to it (*2, *3: a thicker thread)
//     - img: a cat = st-cat                                  a painted medallion in place of that lamp
//   DO lows m | whiskers / a purr       DO tops m | a cat       DO ties m | a cat        (no names: all of them)
//   DO light m | whiskers / a purr      DO out m | all          DO held m | The floor is wet.     DO unheld m
//   DO weight m w=3 | the duck took it > Marta's pie is gone.
//   DO tally m | the duck took it = 12 / a crow took it = 1      marks counted out under a lamp
//   DO band m | properties: things you can notice               a name for the row below      DO band m off
//
// A kid's hands (film/coach.mjs): PLAY (free, nothing marked) and MODEL (an answer made on the board, judged whole).
import { image, el } from '../../core/stage.mjs';
import { glow, flick, AMBER, GOLD, MOON } from '../film.mjs';
import { sfx } from '../../core/audio.mjs';

const SERIF = 'Fraunces, Georgia, serif';
const INK = '62,42,24';
export const keyOf = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
export const names = (s) => String(s || '').split(/\s+\/\s+/).map((x) => x.trim()).filter(Boolean);

// the lantern with its light out, made once (a canvas filter would do it, but phones don't all have one)
let darkLm = null;
function darkLantern(lm) {
  if (darkLm) return darkLm;
  const c = document.createElement('canvas'); c.width = lm.width; c.height = lm.height;
  const g = c.getContext('2d'); g.drawImage(lm, 0, 0);
  g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(10,14,44,.7)'; g.fillRect(0, 0, c.width, c.height);
  darkLm = c; return c;
}

export function modelKit({ L, film, add, by, wrap, measure }) {
  const fast = () => L.fast;
  const lowTop = (o) => o.h / 2 - o.lh, topBot = (o) => -o.h / 2 + o.th;
  const ends = (o, k) => { const a = o.lows[k.a], b = o.tops[k.b]; return [a.lx, lowTop(o) + 12, b.tx + (a.lx - b.tx) * 0.06, topBot(o) + 2]; };
  const along = (o, k, u) => { const [ax, ay, bx, by2] = ends(o, k), mx = ax + (bx - ax) * 0.42, my = (ay + by2) / 2 + 26; return [(1 - u) * (1 - u) * ax + 2 * (1 - u) * u * mx + u * u * bx, (1 - u) * (1 - u) * ay + 2 * (1 - u) * u * my + u * u * by2]; };
  const fedNow = (o, i) => o.links.reduce((s, k) => s + (k.b === i && o.lows[k.a].on ? k.w : 0), 0);
  const fedSeen = (o, i) => o.links.reduce((s, k) => s + (k.b === i ? k.wv * Math.max(0, (k.front - 0.9) * 10) : 0), 0);
  const world = (o, x, y) => [o.x + x * o.s, o.y + y * o.s];
  const sparkAt = (o, x, y, n = 14) => { if (fast()) return; const [sx, sy] = film.screen(...world(o, x, y), 1); film.sparks.burst(sx, sy, n, GOLD); };
  const pick = (list, text) => (text && keyOf(text) !== 'all' ? names(text).map((n) => list.find((x) => x.key === keyOf(n))).filter(Boolean) : list.slice());

  // ---------------------------------------------------------------- one frame of its life
  function update(o, dt) {
    for (const n of o.lows) {
      n.lit += ((n.on ? 1 : 0) - n.lit) * Math.min(1, dt * 9);
      if (n.tallyN < n.tally) { const was = Math.floor(n.tallyN); n.tallyN = Math.min(n.tally, n.tallyN + dt * 7); if (Math.floor(n.tallyN) > was && !fast()) sfx.tap?.(); }
    }
    for (const k of o.links) {
      k.wv += (k.w - k.wv) * Math.min(1, dt * 8);
      const on = o.lows[k.a].on && k.p > 0.98, was = k.front;
      k.front = on ? Math.min(1, k.front + dt * 1.7) : Math.max(0, k.front - dt * 5);
      if (was < 1 && k.front >= 1) { const tp = o.tops[k.b]; tp.pulse = 1; sparkAt(o, tp.tx, topBot(o) - o.th * 0.45, 8 + 5 * k.w); if (!fast()) sfx.pick?.(); }
    }
    o.tops.forEach((tp, i) => {
      const fed = fedSeen(o, i);
      tp.glow += (fed / o.full - tp.glow) * Math.min(1, dt * 6);
      tp.heldK += ((tp.held ? 1 : 0) - tp.heldK) * Math.min(1, dt * 4);
      tp.ex += ((tp.held && fed > 0.4 ? 1 : 0) - tp.ex) * Math.min(1, dt * 5);
      tp.pulse = Math.max(0, tp.pulse - dt * 2.2);
    });
    o.tapK += ((o.tap ? 1 : 0) - o.tapK) * Math.min(1, dt * 5);
    if (o.band) o.band.k += ((o.band.on ? 1 : 0) - o.band.k) * Math.min(1, dt * 4);
  }

  // ---------------------------------------------------------------- drawing
  // y is the top of the lamp; k is how bright (0 is out, 1 is full, a little over 1 is very bright)
  function lamp(g, lm, x, y, h, k, t, seed, cold = 0) {
    const w = h * lm.width / lm.height, kk = Math.min(1, Math.max(0, k)), big = Math.min(1.5, Math.max(0, k)), f = flick(t, seed, kk < 0.5 ? 0.3 : 0.1);
    g.save(); g.translate(x, y); g.rotate(Math.sin(t * 0.9 + seed) * 0.016);
    if (cold > 0.02) { glow(g, 0, h * 0.58, h * 1.5, 0.5 * cold * f, MOON); glow(g, 0, h * 0.58, h * 0.55, 0.85 * cold * f, '214,226,255'); }
    if (k > 0.02) { glow(g, 0, h * 0.58, h * (0.9 + 1.5 * big), 0.52 * kk * f, AMBER); glow(g, 0, h * 0.58, h * (0.42 + 0.5 * big), 0.85 * kk * f, GOLD); }
    g.drawImage(darkLantern(lm), -w / 2, 0, w, h);
    const lit = Math.max(kk, 0.3 * cold);
    if (lit > 0.01) { const a = g.globalAlpha; g.globalAlpha = a * lit; g.drawImage(lm, -w / 2, 0, w, h); g.globalAlpha = a; }
    if (cold > 0.02) glow(g, 0, h * 0.6, h * 0.36, 0.8 * cold * f, '200,216,255');
    g.restore();
  }
  // a painted medallion in place of a lamp above: the picture wakes up as light reaches it
  function medal(g, tp, x, y, r, k, t, cold) {
    const im = image(tp.img), kk = Math.min(1, Math.max(0, k)), big = Math.min(1.5, Math.max(0, k)), f = flick(t, tp.seed, 0.1);
    if (cold > 0.02) glow(g, x, y, r * 2.6, 0.5 * cold * f, MOON);
    if (k > 0.02) { glow(g, x, y, r * (2 + 1.7 * big), 0.5 * kk * f, AMBER); glow(g, x, y, r * (1.3 + 0.5 * big), 0.5 * kk * f, GOLD); }
    g.save(); g.beginPath(); g.arc(x, y, r, 0, 6.28); g.clip();
    if (im) { const s = Math.max(2 * r / im.width, 2 * r / im.height) * (tp.zoom || 1.5), w = im.width * s, h = im.height * s; g.drawImage(im, x - w * (tp.cx ?? 0.5), y - h * (tp.cy ?? 0.5), w, h); }
    g.fillStyle = `rgba(8,10,34,${0.66 * (1 - kk) * (1 - 0.5 * cold)})`; g.fillRect(x - r, y - r, 2 * r, 2 * r);
    if (kk > 0.02) { g.globalCompositeOperation = 'lighter'; g.fillStyle = `rgba(255,190,100,${0.12 * kk})`; g.fillRect(x - r, y - r, 2 * r, 2 * r); g.globalCompositeOperation = 'source-over'; }
    g.restore();
    g.lineWidth = 7; g.strokeStyle = '#3a2812'; g.beginPath(); g.arc(x, y, r + 2, 0, 6.28); g.stroke();
    g.lineWidth = 4; g.strokeStyle = kk > 0.05 ? `rgba(255,${Math.round(206 + 30 * kk)},${Math.round(130 + 40 * kk)},1)` : cold > 0.3 ? 'rgba(190,206,255,.95)' : '#b8862e';
    if (kk > 0.05) { g.shadowColor = `rgba(255,200,110,${kk})`; g.shadowBlur = 22; }
    g.beginPath(); g.arc(x, y, r + 2, 0, 6.28); g.stroke(); g.shadowColor = 'transparent';
    // the ring it hangs by
    g.strokeStyle = '#b8862e'; g.lineWidth = 3; g.beginPath(); g.arc(x, y - r - 9, 6, 0, 6.28); g.stroke();
  }
  function label(g, lines, x, y, fs, a, { up = false, italic = false, color = '255,244,214' } = {}) {
    g.font = `${italic ? 'italic ' : ''}600 ${fs}px ${SERIF}`; g.textAlign = 'center'; g.textBaseline = 'top';
    const lh = fs * 1.14, y0 = up ? y - lines.length * lh : y;
    lines.forEach((s, j) => {
      g.lineJoin = 'round'; g.lineWidth = fs * 0.2; g.strokeStyle = `rgba(6,8,30,${0.8 * Math.min(1, a + 0.3)})`; g.strokeText(s, x, y0 + j * lh);
      g.fillStyle = `rgba(${color},${a})`; g.fillText(s, x, y0 + j * lh);
    });
  }
  function tally(g, x, y, n) {
    const whole = Math.floor(n), per = 7, grp = 5, gw = 4 * per + 13, groups = Math.ceil(whole / grp), total = groups * gw - 13;
    g.strokeStyle = 'rgba(246,241,226,.95)'; g.lineWidth = 3; g.lineCap = 'round';
    for (let i = 0; i < whole; i++) {
      const gi = Math.floor(i / grp), j = i % grp, x0 = x - total / 2 + gi * gw;
      g.beginPath();
      if (j < 4) { g.moveTo(x0 + j * per, y); g.lineTo(x0 + j * per - 1.5, y + 20); } else { g.moveTo(x0 - 5, y + 16); g.lineTo(x0 + 3 * per + 5, y + 4); }
      g.stroke();
    }
  }

  function draw(g, o, t) {
    const lm = image('lantern'); if (!lm) return;
    const yL = lowTop(o), yT = -o.h / 2;
    // the name of the row below
    if (o.band && o.band.k > 0.01) {
      const b = o.band, a = g.globalAlpha, x0 = o.lows[0].lx - o.gap * 0.5, x1 = o.lows[o.lows.length - 1].lx + o.gap * 0.5;
      g.globalAlpha = a * b.k;
      g.fillStyle = 'rgba(255,214,130,.07)'; g.strokeStyle = 'rgba(255,222,150,.7)'; g.lineWidth = 2.5; g.setLineDash([9, 8]);
      const rows = Math.max(...o.lows.map((n) => n.lines.length)), bh = o.lh + 26 + rows * o.lfs * 1.14;
      g.beginPath(); g.roundRect(x0, yL - 12, x1 - x0, bh, 20); g.fill(); g.stroke(); g.setLineDash([]);
      if (b.text) label(g, [b.text], (x0 + x1) / 2, yL - 12 + bh + 7, 25, 1, { italic: true, color: '255,226,150' });
      g.globalAlpha = a;
    }
    // threads, under the lamps
    for (const k of o.links) {
      if (k.p < 0.01) continue;
      const wide = 3 + 3.4 * (k.wv - 1), N = 22, upto = (f) => { g.beginPath(); for (let i = 0; i <= N; i++) { const [x, y] = along(o, k, i / N * f); i ? g.lineTo(x, y) : g.moveTo(x, y); } };
      g.lineCap = 'round';
      upto(k.p); g.strokeStyle = 'rgba(8,10,30,.7)'; g.lineWidth = wide + 3.5; g.stroke();
      upto(k.p); g.strokeStyle = `rgba(206,176,122,${0.62 + 0.1 * k.wv})`; g.lineWidth = wide; g.stroke();
      if (k.front > 0.01) {
        upto(k.front); g.shadowColor = 'rgba(255,200,110,.95)'; g.shadowBlur = 12 + 3 * k.wv; g.strokeStyle = 'rgba(255,228,160,.98)'; g.lineWidth = wide + 0.8; g.stroke(); g.shadowColor = 'transparent';
        if (k.front < 1) { const [x, y] = along(o, k, k.front); glow(g, x, y, 16 + 7 * k.wv, 1, GOLD); }
        else { const n = Math.round(k.wv) + 1; for (let i = 0; i < n; i++) { const [x, y] = along(o, k, (t * 0.55 + i / n + k.seed) % 1); glow(g, x, y, 9 + 5.5 * k.wv, 0.95, GOLD); } }
      }
      // a thread a kid can thicken has a brass bead on it
      if (o.tapK > 0.02 && o.tap === 'threads' && k.tappable) { const [x, y] = along(o, k, 0.5), pr = 15 + 2 * Math.sin(t * 3 + k.seed * 9); g.globalAlpha *= o.tapK; g.fillStyle = '#b8862e'; g.beginPath(); g.arc(x, y, 12, 0, 6.28); g.fill(); g.fillStyle = 'rgba(255,240,190,.9)'; g.beginPath(); g.arc(x - 3, y - 3, 4, 0, 6.28); g.fill(); g.strokeStyle = 'rgba(255,228,160,.75)'; g.lineWidth = 2.5; g.beginPath(); g.arc(x, y, pr + 8, 0, 6.28); g.stroke(); g.globalAlpha /= o.tapK; }
    }
    // the lamps above
    o.tops.forEach((tp, i) => {
      if (tp.k < 0.01) return;
      const a = g.globalAlpha, cold = tp.heldK * (1 - tp.ex), k = Math.max(tp.glow, tp.ex * 1.0), sc = (0.6 + 0.4 * Math.min(1, tp.k)) * (1 + 0.07 * tp.pulse + 0.04 * Math.min(1.4, k));
      g.save(); g.globalAlpha = a * Math.min(1, tp.k * 1.4); g.translate(tp.tx, yT + o.th / 2 - (1 - Math.min(1, tp.k)) * 46); g.scale(sc, sc);
      if (tp.img) medal(g, tp, 0, 0, o.th / 2, k, t, cold); else lamp(g, lm, 0, -o.th / 2, o.th, k, t, tp.seed, cold);
      g.restore();
      g.globalAlpha = a * Math.min(1, tp.k * 1.4);
      label(g, tp.lines, tp.tx, yT - (tp.img ? 16 : 8), o.tfs, 0.62 + 0.38 * Math.min(1, k + cold), { up: true, italic: !!tp.img, color: cold > 0.5 ? '222,230,255' : '255,244,214' });
      g.globalAlpha = a;
    });
    // the lamps below
    o.lows.forEach((n) => {
      if (n.k < 0.01) return;
      const a = g.globalAlpha, kk = Math.min(1, n.k), cx = n.lx, cy = yL + o.lh / 2;
      g.globalAlpha = a * Math.min(1, n.k * 1.4);
      if (o.tapK > 0.02 && o.tap === 'lamps') { g.strokeStyle = `rgba(255,228,160,${(0.3 + 0.22 * Math.sin(t * 3 + n.seed * 7)) * o.tapK})`; g.lineWidth = 3; g.beginPath(); g.arc(cx, cy + 4, o.lh * 0.62, 0, 6.28); g.stroke(); }
      g.save(); g.translate(cx, yL - (1 - kk) * 40 + o.lh / 2); g.scale(0.6 + 0.4 * kk, 0.6 + 0.4 * kk);
      lamp(g, lm, 0, -o.lh / 2, o.lh, n.lit, t, n.seed);
      g.restore();
      label(g, n.lines, cx, yL + o.lh + 8, o.lfs, 0.8 + 0.2 * n.lit);
      if (n.tallyN >= 1) tally(g, cx, yL + o.lh + 12 + n.lines.length * o.lfs * 1.14, n.tallyN);
      g.globalAlpha = a;
    });
  }
  // the night lifts around whatever is lit
  function lights(o, f, out) {
    const yL = lowTop(o) + o.lh * 0.58, yT = -o.h / 2 + o.th * 0.55;
    for (const n of o.lows) if (n.lit > 0.05 && n.k > 0.5) { const [x, y, z] = f.screen(...world(o, n.lx, yL), 1); out.push({ x, y, r: 230 * z, power: 0.75 * n.lit * o.a, color: AMBER, core: 0, veilOnly: true }); }
    for (const tp of o.tops) { const k = Math.max(Math.min(1.3, tp.glow), tp.heldK * 0.7); if (k > 0.05 && tp.k > 0.5) { const [x, y, z] = f.screen(...world(o, tp.tx, yT), 1); out.push({ x, y, r: (220 + 150 * k) * z, power: Math.min(1, 0.4 + 0.6 * k) * o.a, color: tp.heldK * (1 - tp.ex) > 0.5 ? MOON : AMBER, core: 0, veilOnly: true }); } }
  }

  // ---------------------------------------------------------------- the steps a script takes
  const need = (b) => { const o = by[b.pos[1]]; if (!o || o.kind !== 'model') { console.warn(`model: nothing called ${b.pos[1]} (line ${b.line})`); return null; } return o; };
  const steps = {
    async model(b) {
      const p = b.a.at || [795, 397], w = b.a.w ?? 710, lfs = b.a.fs ?? 24, tfs = b.a.tfs ?? 27;
      const o = add({ id: b.pos[1], kind: 'model', x: p[0], y: p[1], w, h: b.a.h ?? 398, lh: b.a.lh ?? 96, th: b.a.th ?? 112, full: b.a.full ?? 3, lfs, tfs, lows: [], tops: [], links: [], tap: null, tapK: 0, band: null, gap: 0 });
      const rows = { low: [], top: [], img: {} };
      for (const x of b.opts || []) { const m = x.text.match(/^(\w+):\s*(.*)$/); if (!m) continue; if (m[1] === 'low') rows.low.push(...names(m[2])); else if (m[1] === 'top') rows.top.push(m[2]); else if (m[1] === 'img') { const i = m[2].lastIndexOf(' = '); rows.img[keyOf(m[2].slice(0, i))] = m[2].slice(i + 3).trim().split(/\s+/); } }
      const nL = rows.low.length, gap = nL > 1 ? Math.min(b.a.gap ?? 999, w / (nL - 1)) : 0; o.gap = gap || 220;
      const show = b.pos.includes('now') ? 1 : 0;
      rows.low.forEach((name, i) => o.lows.push({ key: keyOf(name), label: name, lines: wrap(name, `600 ${lfs}px ${SERIF}`, Math.max(120, o.gap - 14)), lx: (i - (nL - 1) / 2) * gap, k: show, on: false, lit: 0, seed: i * 1.7 + 0.3, tally: 0, tallyN: 0 }));
      const tops = rows.top.map((line) => { const i = line.indexOf(' = '); return i < 0 ? [line.trim(), []] : [line.slice(0, i).trim(), line.slice(i + 3).split(',').map((s) => s.trim()).filter(Boolean)]; });
      const nT = tops.length, tgap = nT > 1 ? (b.a.tgap ?? Math.min(400, w / (nT - 1))) : 0;
      tops.forEach(([name, from], i) => {
        const im = rows.img[keyOf(name)];
        o.tops.push({ key: keyOf(name), label: name, lines: wrap(name, `${im ? 'italic ' : ''}600 ${tfs}px ${SERIF}`, Math.max(150, (tgap || 420) - 24)), img: im?.[0], cx: im?.[1] != null ? Number(im[1]) : undefined, cy: im?.[2] != null ? Number(im[2]) : undefined, zoom: im?.[3] != null ? Number(im[3]) : undefined, tx: (i - (nT - 1) / 2) * tgap, k: show, glow: 0, held: false, heldK: 0, ex: 0, pulse: 0, seed: i * 2.3 + 5 });
        for (const f of from) { const m = f.match(/^(.*?)\s*\*\s*(\d)$/), a = o.lows.findIndex((n) => n.key === keyOf(m ? m[1] : f)); if (a < 0) { console.warn(`model: no lamp below called "${f}" (line ${b.line})`); continue; } o.links.push({ a, b: i, w: m ? Number(m[2]) : 1, wv: m ? Number(m[2]) : 1, p: show, front: 0, seed: (a * 0.37 + i * 0.61) % 1, tappable: false }); }
      });
      for (const tp of o.tops) if (tp.img && !image(tp.img)) console.warn(`model: no picture ${tp.img}`);
    },
    async lows(b) { const o = need(b); if (!o) return; for (const n of pick(o.lows, b.text)) { if (!fast()) sfx.pick?.(); L.tw(n, { k: 1 }, 0.45, 'back'); await L.wait(b.a.gap ?? 0.2); } await L.wait(0.3); },
    async tops(b) { const o = need(b); if (!o) return; for (const tp of pick(o.tops, b.text)) { if (!fast()) sfx.kindle?.(); L.tw(tp, { k: 1 }, 0.6, 'back'); await L.wait(b.a.gap ?? 0.35); } await L.wait(0.3); },
    // DO ties m | a cat   the threads into that lamp above (or out of a lamp below); no name: every thread
    async ties(b) {
      const o = need(b); if (!o) return;
      const ks = b.text && keyOf(b.text) !== 'all' ? names(b.text).flatMap((n) => o.links.filter((k) => o.tops[k.b].key === keyOf(n) || o.lows[k.a].key === keyOf(n))) : o.links;
      for (const k of ks) { if (k.p > 0.5) continue; if (!fast()) sfx.chirp?.(); L.tw(k, { p: 1 }, b.a.in ?? 0.55, 'io'); await L.wait(b.a.gap ?? 0.12); }
      await L.wait(0.5);
    },
    async light(b) {
      const o = need(b); if (!o) return;
      for (const n of pick(o.lows, b.text)) { n.on = true; if (fast()) continue; sfx.relight?.(); sparkAt(o, n.lx, lowTop(o) + o.lh * 0.55, 12); await L.wait(b.a.gap ?? 0.4); }
      if (fast()) for (const k of o.links) if (o.lows[k.a].on) k.front = 1;
      if (!b.pos.includes('nowait')) await L.wait(0.85);
    },
    async out(b) { const o = need(b); if (!o) return; for (const n of pick(o.lows, b.text)) n.on = false; if (!fast()) sfx.dim?.(); await L.wait(0.4); },
    async held(b) { const o = need(b); if (!o) return; for (const tp of pick(o.tops, b.text)) { tp.held = true; if (!fast()) sfx.bell?.(); await L.wait(b.a.gap ?? 0.5); } },
    async unheld(b) { const o = need(b); if (!o) return; for (const tp of pick(o.tops, b.text)) tp.held = false; await L.wait(0.3); },
    async weight(b) {
      const o = need(b); if (!o) return; const [lo, hi] = b.text.split(/\s+>\s+/).map(keyOf);
      for (const k of o.links) if (o.lows[k.a].key === lo && (!hi || o.tops[k.b].key === hi)) k.w = b.a.w ?? 2;
      if (!fast()) sfx.tap?.(); await L.wait(0.5);
    },
    async tally(b) {
      const o = need(b); if (!o) return; let most = 0;
      for (const part of names(b.text)) { const i = part.lastIndexOf(' = '), n = o.lows.find((x) => x.key === keyOf(part.slice(0, i))); if (!n) continue; n.tally = Number(part.slice(i + 3)); most = Math.max(most, n.tally); if (fast()) n.tallyN = n.tally; }
      if (!b.pos.includes('nowait')) await L.wait(most / 7 + 0.3);
    },
    async band(b) { const o = need(b); if (!o) return; if (b.pos.includes('off')) { if (o.band) o.band.on = false; return; } o.band = { text: b.text || '', k: o.band?.k || 0, on: true }; if (!fast()) sfx.line?.(); await L.wait(0.5); },
  };

  // ---------------------------------------------------------------- a kid's hands on it
  // what counts as right (one or more of these, all must hold):
  //   lit: a / b            exactly these lamps below are lit            has: a / b    not: c
  //   bright: a dragon      that lamp above gets the most light (and at least `min`, 2 if not said)
  //   dark: a cat           that lamp above gets none
  //   explain: all          every lamp above that is held gets some      count: 1      this many lamps lit below
  //   order: a > b > c      the threads from these lamps, thickest first, each thinner than the last
  //   good: / bad:          what the playtest robot does (lamps to light, or thread weights in order)
  function judge(o, spec) {
    const lit = new Set(o.lows.filter((n) => n.on).map((n) => n.key)), set = (s) => names(s).map(keyOf), top = (s) => o.tops.findIndex((tp) => tp.key === keyOf(s));
    if (spec.lit) { const want = set(spec.lit); if (want.length !== lit.size || !want.every((k) => lit.has(k))) return false; }
    if (spec.has && !set(spec.has).every((k) => lit.has(k))) return false;
    if (spec.not && set(spec.not).some((k) => lit.has(k))) return false;
    if (spec.count != null && lit.size !== Number(spec.count)) return false;
    if (spec.bright) { const i = top(spec.bright), f = fedNow(o, i); if (f < Number(spec.min ?? 2) || o.tops.some((_, j) => j !== i && fedNow(o, j) >= f)) return false; }
    if (spec.dark && names(spec.dark).some((s) => fedNow(o, top(s)) > 0)) return false;
    if (spec.explain && o.tops.some((tp, i) => tp.held && fedNow(o, i) <= 0)) return false;
    if (spec.order) { const ws = spec.order.split(/\s+>\s+/).map((s) => o.links.find((k) => o.lows[k.a].key === keyOf(s))?.w ?? 0); if (!ws.every((w, i) => i === 0 || w < ws[i - 1])) return false; }
    return true;
  }
  function widget(id, spec = {}, mode = 'lamps') {
    const o = by[id], w = { onchange: null }, rings = [];
    let locked = false, touched = 0;
    const changed = () => { touched++; w.onchange?.(); };
    if (o) {
      o.tap = mode;
      if (mode === 'threads') for (const k of o.links) {
        k.tappable = true; const [x, y] = along(o, k, 0.5);
        rings.push(L.ringAt(world(o, x, y), 40 * o.s, { class: 'ring lamptap', 'aria-label': `the thread from ${o.lows[k.a].label}. Tap to make it thicker.`, onclick: () => { if (locked) return; k.w = k.w % 3 + 1; sfx.pick?.(); changed(); } }));
      } else for (const n of o.lows) {
        if (n.k < 0.5) continue;
        rings.push(L.ringAt(world(o, n.lx, lowTop(o) + o.lh / 2 + 12), Math.min(o.lh * 0.7, (o.gap || 200) * 0.5) * o.s, { class: 'ring lamptap', 'aria-label': `the lamp for: ${n.label}`, onclick: () => { if (locked) return; n.on = !n.on; if (n.on) { sfx.relight?.(); sparkAt(o, n.lx, lowTop(o) + o.lh * 0.55, 10); } else sfx.dim?.(); changed(); } }));
      }
    }
    const how = mode === 'threads' ? '<b>Tap a thread</b> to make it thicker. A fourth tap makes it thin again.' : '<b>Tap a lamp below</b> to light it. Tap it again to put it out.';
    Object.assign(w, {
      el: el('div', { class: 'mhow', html: how }),
      get: () => (o && touched >= (spec.taps || 1) ? { lit: o.lows.filter((n) => n.on).map((n) => n.key), w: o.links.map((k) => k.w) } : null),
      ok: () => !!o && judge(o, spec),
      focus() {}, lock() { locked = true; if (o) o.tap = null; },
      mark(ok) { if (!o) return; if (ok) { o.tops.forEach((tp, i) => { if (fedNow(o, i) > 0) { tp.pulse = 1; sparkAt(o, tp.tx, -o.h / 2 + o.th * 0.5, 26); } }); } else { o.shake = 0.5; L.tw(o, { shake: 0 }, 0.5, 'out'); } },
      // the playtest robot's hands
      fill(right) {
        if (!o) return;
        if (mode === 'threads') { const ws = String((right ? spec.good : spec.bad) || (right ? '3 2 1' : '1 1 1')).trim().split(/\s+/).map(Number); o.links.forEach((k, i) => { k.w = ws[i] || 1; }); }
        else if (spec.taps && !spec.good) o.lows.forEach((n, i) => { n.on = i % 2 === 0; });
        else { const want = names((right ? spec.good || spec.lit : spec.bad) || '').map(keyOf); o.lows.forEach((n) => { n.on = want.includes(n.key); }); }
        touched = Math.max(touched + 1, spec.taps || 1); w.onchange?.();
      },
      dispose() { rings.forEach((r) => L.dropRing(r)); if (o) { o.tap = null; for (const k of o.links) k.tappable = false; } },
    });
    return w;
  }

  return { update, draw, lights, steps, widget };
}
