// Two part-full jars of lamp oil and one empty tank, on Marta's table. Adding fractions with different
// denominators, as something you can pour: a half jar is marked in halves and a third jar in thirds, so their
// pieces can't be counted together. Give every jar the same marks and they can. The oil is real here: a jar
// that tips spills what is above its lip, and the tank fills by that much.

import { glow, flick, AMBER, GOLD } from '../film.mjs';
import { sfx } from '../../core/audio.mjs';
import { el } from '../../core/stage.mjs';
import { setLive } from '../../core/robot.mjs';
import { log } from '../../core/save.mjs';
import { ths, th } from '../../content/kit.mjs';
import { card, closeCard, fillIn, sawMiss, sawHit } from '../../parts/make.mjs';

const BASE = 572, JW = 168, JH = 336, WI = JW - 22, FLOOR = 14, HC = 264;   // HC: how tall one whole jar of oil stands
const LIP = FLOOR + HC + 34;                                               // the lip is a little above the full line

// the part of a polygon at or below a level line (screen y grows downward), and its area
function below(poly, Y) {
  const out = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length], ia = a[1] >= Y, ib = b[1] >= Y;
    if (ia) out.push(a);
    if (ia !== ib) { const k = (Y - a[1]) / (b[1] - a[1]); out.push([a[0] + (b[0] - a[0]) * k, Y]); }
  }
  return out;
}
const area = (p) => { let s = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; } return Math.abs(s) / 2; };

function make(L, opts = {}) {
  const film = L.film, SUB = opts.mode === 'sub';   // sub: the tank starts part full and one crossing's worth is poured off (taking away)
  const jar = (id, x, f, own, o = {}) => ({ id, x, f, own, show: 0, marks: own, markMix: 1, was: 0, tilt: 0, dx: 0, dy: 0, tag: 1, fit: null, fitMix: 0, tank: false, stream: 0, ...o });
  const A = jar('a', 430, 1 / 2, 2), B = jar('b', 672, 1 / 3, 3), T = SUB ? jar('t', 580, 3 / 4, 4, { tank: true }) : jar('t', 1050, 0, 0, { tank: true, tag: 0 });
  // taking away: a measure with a gold band at one crossing's worth. It starts empty.
  const C = jar('c', SUB ? 1006 : 940, 0, 3, { goal: 1 / 3 });
  const S = { t: 0, jars: SUB ? [T, C] : [A, B, T], notes: [], big: 0, bigText: null, flag: null, flagMix: 0, drops: [], half: 0 };

  // ---------- where a jar is ----------
  // local: origin at the middle of the base, y up is negative. The jar turns about its right lip.
  const pivot = (j) => [j.x + WI / 2 + j.dx, BASE - LIP + j.dy];
  const toWorld = (j, lx, ly) => { const [px, py] = pivot(j), c = Math.cos(j.tilt), s = Math.sin(j.tilt), x = lx - WI / 2, y = ly + LIP; return [px + x * c - y * s, py + x * s + y * c]; };
  const inner = (j) => [[-WI / 2, -FLOOR], [WI / 2, -FLOOR], [WI / 2, -LIP], [-WI / 2, -LIP]].map(([x, y]) => toWorld(j, x, y));
  // the level line that holds a given amount of oil in a jar as it stands or tips
  function levelFor(j, amount) {
    const poly = inner(j), ys = poly.map((p) => p[1]); let lo = Math.min(...ys), hi = Math.max(...ys);
    for (let i = 0; i < 22; i++) { const mid = (lo + hi) / 2; if (area(below(poly, mid)) > amount) lo = mid; else hi = mid; }
    return (lo + hi) / 2;
  }
  const full = WI * HC;

  function update(dt) {
    S.t += dt;
    for (const j of S.jars) {
      if (j.markMix < 1) j.markMix = Math.min(1, j.markMix + dt / 0.5);
      j.fitMix += ((j.fit != null ? 1 : 0) - j.fitMix) * Math.min(1, dt * 6);
      j.stream = Math.max(0, j.stream - dt * 3);
      if (j.tilt > 0.02 && j.f > 0 && j.into) {
        // what the tipped jar can still hold below its lip; the rest runs out into the tank
        const lipY = pivot(j)[1], can = area(below(inner(j), lipY)) / full;
        if (j.f > can + 1e-5) {
          let spill = Math.min(j.f - can, dt * 0.55); if (j.into.goal != null) spill = Math.min(spill, Math.max(0, j.into.goal - j.into.f));
          j.f -= spill; j.into.f += spill; if (spill > 0) j.stream = 1;
          if (Math.random() < 0.3) S.drops.push({ x: j.into.x + (Math.random() - 0.5) * 40, y: BASE - FLOOR - j.into.f * HC, v: -60 - Math.random() * 60, a: 1 });
        }
        if (j.f < 0.004 && j.into.goal == null) { j.into.f += j.f; j.f = 0; }
      }
    }
    for (const d of S.drops) { d.y += d.v * dt; d.v += 420 * dt; d.a -= dt * 2.2; }
    S.drops = S.drops.filter((d) => d.a > 0);
    for (const n of S.notes) n.age += dt;
  }

  // ---------- drawing ----------
  function frac(g, x, y, n, d, size, color) {
    g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 ${size}px Atkinson, sans-serif`;
    g.fillText(String(n), x, y - size * 0.56); g.fillText(String(d), x, y + size * 0.62);
    g.fillRect(x - size * 0.5, y - size * 0.045, size, size * 0.09);
  }
  function tagOf(g, j, sx, sy, z) {
    if (j.tag < 0.02) return;
    const w = 92 * z, h = 78 * z, x = sx - w / 2, y = sy + 26 * z;
    g.save(); g.globalAlpha = j.tag * j.show;
    g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.roundRect(x + 3, y + 5, w, h, 12 * z); g.fill();
    const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, '#f8eed6'); gr.addColorStop(1, '#ecdcb6'); g.fillStyle = gr;
    g.beginPath(); g.roundRect(x, y, w, h, 12 * z); g.fill(); g.strokeStyle = '#c9a868'; g.lineWidth = 2; g.stroke();
    const m = j.marks, whole = j.label;
    if (j.old) frac(g, sx, y + h / 2, j.old[0], j.old[1], 30 * z, '#2a2140');   // its old name, until the kid has read the new one off the glass
    else if (whole) { g.fillStyle = '#2a2140'; g.font = `700 ${40 * z}px Atkinson, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(whole, sx, y + h / 2 + 2); }
    else { const n = Math.round((j.goal != null && j.f < 0.002 ? j.goal : j.f) * m * 1000) / 1000; const fits = Math.abs(n - Math.round(n)) < 0.01; if (fits) frac(g, sx, y + h / 2, Math.round(n), m, 30 * z, '#2a2140'); else { g.fillStyle = '#8a5a3a'; g.font = `700 ${40 * z}px Atkinson, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('?', sx, y + h / 2 + 2); } }
    g.restore();
  }

  function drawJar(g, t, f, lights, j) {
    if (j.show < 0.01) return;
    const z = f.view().z, P = (lx, ly) => { const w = toWorld(j, lx, ly); return f.screen(w[0], w[1], 1); };
    const [bx, by] = f.screen(j.x, BASE, 1);
    // shadow on the table (stays where the jar stood, fainter as it lifts)
    g.fillStyle = `rgba(8,6,20,${0.42 * j.show * (1 - Math.min(1, -j.dy / 200))})`; g.beginPath(); g.ellipse(bx + 8 * z, by + 2 * z, (JW / 2 + 16) * z, 17 * z, 0, 0, 6.28); g.fill();
    g.save(); g.globalAlpha = j.show;
    const body = () => { g.beginPath(); const pts = [[-JW / 2, -LIP - 8], [JW / 2, -LIP - 8], [JW / 2, -22], [JW / 2 - 22, 0], [-JW / 2 + 22, 0], [-JW / 2, -22]].map(([x, y]) => P(x, y)); g.moveTo(pts[0][0], pts[0][1]); g.lineTo(pts[1][0], pts[1][1]); g.lineTo(pts[2][0], pts[2][1]); g.quadraticCurveTo(...P(JW / 2, 0).slice(0, 2), pts[3][0], pts[3][1]); g.lineTo(pts[4][0], pts[4][1]); g.quadraticCurveTo(...P(-JW / 2, 0).slice(0, 2), pts[5][0], pts[5][1]); g.closePath(); };
    // the glass, from behind
    body(); g.fillStyle = 'rgba(150,185,235,.10)'; g.fill();
    // the oil: whatever of the inside lies below the level line, wherever the jar is leaning
    if (j.f > 0.002) {
      const Y = levelFor(j, j.f * full), wet = below(inner(j), Y).map((p) => f.screen(p[0], p[1], 1));
      if (wet.length > 2) {
        const ys = wet.map((p) => p[1]), top = Math.min(...ys), bot = Math.max(...ys), k = flick(t, j.x * 0.01, 0.06);
        const gr = g.createLinearGradient(0, top, 0, bot); gr.addColorStop(0, `rgba(255,${Math.round(196 * k)},86,.96)`); gr.addColorStop(0.5, 'rgba(246,150,36,.95)'); gr.addColorStop(1, 'rgba(196,96,14,.96)');
        g.save(); body(); g.clip();
        g.fillStyle = gr; g.beginPath(); wet.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); g.fill();
        // the surface: a bright skin of light
        const xs = wet.filter((p) => Math.abs(p[1] - top) < 1.5).map((p) => p[0]);
        if (xs.length >= 2) { const x0 = Math.min(...xs), x1 = Math.max(...xs); g.fillStyle = 'rgba(255,236,170,.9)'; g.beginPath(); g.ellipse((x0 + x1) / 2, top + 2 * z, (x1 - x0) / 2, Math.max(2, 7 * z * Math.cos(j.tilt)), 0, 0, 6.28); g.fill(); }
        g.restore();
        // it glows, and lights the table
        const cx = wet.reduce((s, p) => s + p[0], 0) / wet.length, cy = (top + bot) / 2, pw = Math.min(1, 0.35 + j.f * 1.4) * j.show;
        lights.push({ x: cx, y: cy, r: (190 + 260 * j.f) * z, power: pw * 0.9, color: AMBER, core: 0 });
        g.globalCompositeOperation = 'lighter'; glow(g, cx, cy, (70 + 110 * j.f) * z, 0.34 * pw * k, '255,170,60'); g.globalCompositeOperation = 'source-over';
      }
    }
    // marks etched on the glass
    const drawMarks = (n, a, gold) => {
      if (!n || a < 0.02) return;
      for (let k = 1; k <= n; k++) {
        const ly = -FLOOR - (k / n) * HC, last = k === n, w = last ? 0.92 : 0.6;
        const p0 = P(-JW / 2 + 3, ly), p1 = P(-JW / 2 + JW * w, ly), mid = P(-JW / 2 + JW * w * 0.5, ly + 7);
        g.strokeStyle = gold ? `rgba(255,224,150,${0.95 * a})` : `rgba(226,238,255,${0.8 * a})`; g.lineWidth = (last ? 3.4 : 2.6) * z; g.lineCap = 'round';
        g.beginPath(); g.moveTo(p0[0], p0[1]); g.quadraticCurveTo(mid[0], mid[1], p1[0], p1[1]); g.stroke();
      }
    };
    if (j.markMix < 1) drawMarks(j.was, 1 - j.markMix, j.wasGold);
    drawMarks(j.marks, j.markMix, j.gold);
    // does the oil sit on a mark? a gold tick if it does, a restless line if it's between two
    // the measure's band: one crossing's worth
    if (j.goal != null) { const ly = -FLOOR - j.goal * HC, p0 = P(-JW / 2 - 6, ly), p1 = P(JW / 2 + 6, ly); g.strokeStyle = 'rgba(255,214,120,.95)'; g.lineWidth = 6 * z; g.lineCap = 'round'; g.beginPath(); g.moveTo(p0[0], p0[1]); g.lineTo(p1[0], p1[1]); g.stroke(); g.strokeStyle = 'rgba(140,90,28,.9)'; g.lineWidth = 1.5 * z; g.beginPath(); g.moveTo(p0[0], p0[1] + 4 * z); g.lineTo(p1[0], p1[1] + 4 * z); g.stroke(); }
    if (j.fitMix > 0.02 && j.tilt < 0.02 && (j.f > 0 || j.goal != null)) {
      const ly = -FLOOR - (j.goal != null && j.f < 0.002 ? j.goal : j.f) * HC, p0 = P(-JW / 2 - 16, ly), p1 = P(JW / 2 + 16, ly);
      if (j.fit) { g.strokeStyle = `rgba(255,226,140,${j.fitMix})`; g.lineWidth = 5 * z; g.beginPath(); g.moveTo(p0[0], p0[1]); g.lineTo(p1[0], p1[1]); g.stroke(); g.globalCompositeOperation = 'lighter'; glow(g, (p0[0] + p1[0]) / 2, p0[1], 120 * z, 0.5 * j.fitMix, GOLD); g.globalCompositeOperation = 'source-over'; }
      else { const wob = Math.sin(t * 9) * 2.5 * z; g.strokeStyle = `rgba(255,128,108,${0.95 * j.fitMix})`; g.lineWidth = 4 * z; g.setLineDash([10 * z, 8 * z]); g.beginPath(); g.moveTo(p0[0], p0[1] + wob); g.lineTo(p1[0], p1[1] + wob); g.stroke(); g.setLineDash([]); }
    }
    // the glass, in front: edge, shine, lip
    body(); g.strokeStyle = 'rgba(214,232,255,.82)'; g.lineWidth = 3.2 * z; g.stroke();
    const shine = (x0, x1, a) => { const a0 = P(x0, -LIP + 22), a1 = P(x1, -LIP + 22), b1 = P(x1, -40), b0 = P(x0, -40); g.fillStyle = `rgba(255,255,255,${a})`; g.beginPath(); g.moveTo(a0[0], a0[1]); g.lineTo(a1[0], a1[1]); g.lineTo(b1[0], b1[1]); g.lineTo(b0[0], b0[1]); g.closePath(); g.fill(); };
    shine(-JW / 2 + 12, -JW / 2 + 26, 0.2); shine(JW / 2 - 20, JW / 2 - 13, 0.11);
    const l0 = P(-JW / 2 - 5, -LIP - 8), l1 = P(JW / 2 + 5, -LIP - 8);
    g.strokeStyle = j.tank ? '#e0a94a' : 'rgba(226,240,255,.95)'; g.lineWidth = (j.tank ? 13 : 7) * z; g.lineCap = 'round'; g.beginPath(); g.moveTo(l0[0], l0[1]); g.lineTo(l1[0], l1[1]); g.stroke();
    if (j.tank) {
      // a lamp's tank: a brass collar, a brass foot, and the wick tube standing in it
      g.strokeStyle = '#8a5a1c'; g.lineWidth = 3 * z; g.beginPath(); g.moveTo(l0[0], l0[1] + 7 * z); g.lineTo(l1[0], l1[1] + 7 * z); g.stroke();
      const f0 = P(-JW / 2 + 14, 4), f1 = P(JW / 2 - 14, 4); g.strokeStyle = '#c98f36'; g.lineWidth = 12 * z; g.beginPath(); g.moveTo(f0[0], f0[1]); g.lineTo(f1[0], f1[1]); g.stroke();
    }
    g.restore();
    // the stream from a tipped jar's lip down to the oil in the tank
    if (j.stream > 0.02 && j.into) {
      const [px, py] = f.screen(...pivot(j), 1), [tx, ty] = f.screen(j.into.x - 26, BASE - FLOOR - j.into.f * HC, 1);
      g.strokeStyle = `rgba(255,186,74,${0.92 * j.stream})`; g.lineCap = 'round'; g.lineWidth = (6 + 4 * Math.sin(t * 30) * 0.2) * z;
      g.beginPath(); g.moveTo(px, py); g.quadraticCurveTo(px + 26 * z, py + 30 * z, tx, ty); g.stroke();
      g.strokeStyle = `rgba(255,240,190,${0.7 * j.stream})`; g.lineWidth = 2 * z; g.beginPath(); g.moveTo(px, py); g.quadraticCurveTo(px + 26 * z, py + 30 * z, tx, ty); g.stroke();
    }
    if (j.tilt < 0.02) tagOf(g, j, bx, by, z);
  }

  function draw(g, t, f, lights) {
    // nearest last: the jars in a row, then one that is being carried
    for (const j of S.jars.slice().sort((a, b) => (a.dy ? 1 : 0) - (b.dy ? 1 : 0))) drawJar(g, t, f, lights, j);
    for (const d of S.drops) { const [x, y] = f.screen(d.x, d.y, 1); glow(g, x, y, 9, d.a * 0.9, '255,200,110'); }
    // the mark the kid chose on the tank
    if (S.flag != null && S.flagMix > 0.02) { const [x, y, z] = f.screen(T.x + JW / 2 + 12, BASE - FLOOR - (S.flag / T.marks) * HC, 1); g.globalAlpha = S.flagMix; g.fillStyle = '#ffe7b3'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 22 * z, y - 13 * z); g.lineTo(x + 104 * z, y - 13 * z); g.lineTo(x + 104 * z, y + 13 * z); g.lineTo(x + 22 * z, y + 13 * z); g.closePath(); g.fill(); g.fillStyle = '#3a2206'; g.font = `600 ${17 * z}px Fraunces, serif`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText('my mark', x + 28 * z, y + 1); g.globalAlpha = 1; }
    // half a tank, drawn across the glass, to hold the answer against
    if (S.half > 0.02) { const [x0, y, z] = f.screen(T.x - JW / 2 - 34, BASE - FLOOR - HC / 2, 1), [x1] = f.screen(T.x + JW / 2 + 34, 0, 1); g.globalAlpha = S.half; g.strokeStyle = '#eaf2ff'; g.lineWidth = 3.5 * z; g.setLineDash([12 * z, 9 * z]); g.beginPath(); g.moveTo(x0, y); g.lineTo(x1, y); g.stroke(); g.setLineDash([]); g.globalAlpha = 1; }
    // Kofi's counting, and what the oil says back
    for (const n of S.notes) {
      const a = Math.min(1, n.age / 0.25) * (n.out ? Math.max(0, 1 - (n.age - n.out) / 0.4) : 1); if (a <= 0) continue;
      const [x, y, z] = f.screen(n.x, n.y - Math.min(1, n.age / 0.4) * 10, 1);
      g.globalAlpha = a; g.font = `600 ${(n.size || 30) * z}px Fraunces, serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
      const w = g.measureText(n.text).width + 34 * z, h = (n.size || 30) * 1.6 * z;
      g.fillStyle = n.bad ? 'rgba(92,24,20,.88)' : n.good ? 'rgba(20,60,44,.88)' : 'rgba(10,13,38,.86)'; g.beginPath(); g.roundRect(x - w / 2, y - h / 2, w, h, h / 2); g.fill();
      g.strokeStyle = n.bad ? 'rgba(255,150,130,.8)' : n.good ? 'rgba(160,240,200,.8)' : 'rgba(255,217,138,.7)'; g.lineWidth = 2; g.stroke();
      g.fillStyle = n.bad ? '#ffd9d0' : n.good ? '#dcffee' : '#ffe7b3'; g.fillText(n.text, x, y + 1); g.globalAlpha = 1;
    }
    if (S.big > 0.02 && S.bigText) { const [x, y, z] = f.screen(SUB ? 1262 : 551, SUB ? 330 : 150, 1); g.globalAlpha = S.big; g.fillStyle = 'rgba(10,13,38,.86)'; g.beginPath(); g.roundRect(x - 120 * z, y - 74 * z, 240 * z, 148 * z, 26 * z); g.fill(); g.strokeStyle = 'rgba(255,217,138,.7)'; g.lineWidth = 2.5; g.stroke(); frac(g, x - 30 * z, y, S.bigText[0], S.bigText[1], 50 * z, '#ffe7b3'); g.font = `600 ${74 * z}px Fraunces, serif`; g.fillStyle = '#ffb199'; g.fillText('?', x + 62 * z, y + 4 * z); g.globalAlpha = 1; }
  }

  // ---------- what the script can ask for ----------
  const note = (x, y, text, o = {}) => { const n = { x, y, text, age: 0, ...o }; S.notes.push(n); return n; };
  const clearNotes = () => { for (const n of S.notes) if (!n.out) n.out = n.age; setTimeout(() => { S.notes = S.notes.filter((n) => !n.out || n.age - n.out < 0.5); }, 600); };
  function setMarks(j, n, gold) { j.was = j.marks; j.wasGold = j.gold; j.marks = n; j.gold = gold; j.markMix = 0; }
  const topOf = (j) => BASE - FLOOR - j.f * HC;

  async function pour(j, into) {
    j.into = into; j.fit = null;
    const dx = into.x - 58 - (j.x + WI / 2);
    await Promise.all([L.tw(j, { dy: -112, dx }, 0.9, 'io'), L.tw(j, { tag: 0 }, 0.3)]);
    if (!L.fast) sfx.page?.();
    await L.tw(j, { tilt: 2.02 }, 2.3, 'soft');
    await L.wait(0.25);
    if (j.f > 0) { into.f += j.f; j.f = 0; }
    into.f = Math.round(into.f * 6000) / 6000;
    await L.tw(j, { tilt: 0 }, 0.6, 'io');
    await L.tw(j, { dy: 0, dx: 0 }, 0.8, 'io');
    j.into = null;
  }

  const steps = {
    // the two jars are set on the table
    async show() { await L.tw(A, { show: 1 }, 0.6, 'out'); if (!L.fast) sfx.tap(); await L.tw(B, { show: 1 }, 0.6, 'out'); if (!L.fast) sfx.tap(); },
    // Kofi's way: one piece and one piece, out of two marks and three marks
    async count() {
      if (L.fast) { S.bigText = [2, 5]; S.big = 1; return; }
      note(A.x, topOf(A) + 66, '1 piece'); sfx.pick(); await L.wait(0.9);
      note(B.x, topOf(B) + 44, '1 piece'); sfx.pick(); await L.wait(1.1);
      note(A.x, BASE - LIP - 44, '2 parts'); sfx.pick(); await L.wait(0.8);
      note(B.x, BASE - LIP - 44, '3 parts'); sfx.pick(); await L.wait(1.1);
      S.bigText = [2, 5]; await L.tw(S, { big: 1 }, 0.5, 'back');
    },
    async uncount() { clearNotes(); await L.tw(S, { big: 0 }, 0.4); },
    // the lamp's tank comes to the table, empty
    async tank() { T.label = null; await L.tw(T, { show: 1 }, 0.7, 'out'); },
    // The kid's turn: give every jar the same marks. A size only works if both oils sit on a mark.
    async marks() {
      const give = (n) => { for (const j of S.jars) setMarks(j, n, n === 6); for (const j of [A, B]) { const v = j.f * n; j.fit = Math.abs(v - Math.round(v)) < 0.01; } };
      if (L.fast) { give(6); A.fit = B.fit = null; return; }
      const names = { 2: 'Halves', 3: 'Thirds', 4: 'Fourths', 5: 'Fifths', 6: 'Sixths' };
      const chips = L.root().querySelector('.chips'); chips.innerHTML = ''; chips.className = 'chips low';
      L.capHide(); L.bar('Your turn. Pick a size of mark for both jars. It works when both oils sit on a mark.');
      let tries = 0;
      await new Promise((res) => {
        const btns = Object.entries(names).map(([n, label]) => el('button', { class: 'chipbtn go', html: `<span>${label}</span>`, onclick: async () => {
          n = +n; tries++; sfx.pick(); clearNotes(); give(n);
          btns.forEach((b) => b.classList.remove('picked')); btns[n - 2].classList.add('picked');
          await L.wait(0.55);
          for (const j of [A, B]) { const v = Math.round(j.f * n); note(j.x, BASE - LIP - 44, j.fit ? `${v} ${v === 1 ? th(n) : ths(n)}` : 'between marks', { good: j.fit, bad: !j.fit }); }
          log('answer', { lesson: L.id, beat: 'jar-marks', ok: n === 6 ? 1 : 0, pick: n });
          if (n === 6) { sfx.line?.(); L.bar('Sixths fit both jars: {3/6} and {2/6}.'); setTimeout(res, 1500); return; }
          sfx.dim?.();
          const why = { 2: 'Halves fit the first jar. The other jar\'s oil sits between marks.', 3: 'Thirds fit the second jar. The first jar\'s oil sits between marks.', 4: 'Fourths fit the first jar: 2 fourths. The other jar\'s oil sits between marks.', 5: 'Fifths fit neither jar. Both oils sit between marks.' }[n];
          L.bar(tries >= 2 ? `${why} Try sixths: 2 goes into 6, and 3 goes into 6.` : `${why} Try another size.`);
        } }));
        chips.append(...btns);
        const hand = (ok) => { setLive(hand); if (!ok && tries === 0) btns[2].click(); else btns[4].click(); };
        setLive(hand);
      });
      setLive(null);
      chips.className = 'chips hide'; chips.innerHTML = '';
      L.vars.marktries = tries;
    },
    // Run it in your head: where will the oil come to in the tank? Tap a mark, then pour and see.
    async predict() {
      A.fit = B.fit = null; clearNotes();
      if (L.fast) { A.f = B.f = 0; T.f = 5 / 6; L.vars.ok = true; return; }
      L.capHide(); L.bar('Run it in your head. {3/6} and {2/6} go into the tank. Tap the mark the oil will reach.');
      const spots = [1, 2, 3, 4, 5, 6].map((k) => [T.x, BASE - FLOOR - (k / 6) * HC]);
      const pick = L.rings(spots, { r: 20 });
      setLive((ok) => L.ringEls[ok ? 4 : 1].click());
      const { i, clear } = await pick; clear(); L.bar(null);
      S.flag = i + 1; L.tw(S, { flagMix: 1 }, 0.3);
      L.vars.ok = i === 4; log('answer', { lesson: L.id, beat: 'jar-predict', ok: i === 4 ? 1 : 0, pick: i + 1 });
      await L.wait(0.5);
      await pour(A, T); await pour(B, T);
      T.fit = true; if (L.vars.ok) sfx.relight?.(); else sfx.line?.();
      film.sparks.burst(...film.screen(T.x, BASE - FLOOR - T.f * HC, 1).slice(0, 2), L.vars.ok ? 40 : 14, GOLD);
      T.tag = 0; await L.tw(T, { tag: 1 }, 0.5);
      await L.wait(0.6);
    },
    async clear() { clearNotes(); T.fit = null; await L.tw(S, { flagMix: 0 }, 0.3); },
  };
  // ---------- taking away (episode two): three fourths of a tank, and one crossing burns a third ----------
  const sub = {
    // the tank is set on the table, then the measure with its band
    async show() { await L.tw(T, { show: 1 }, 0.6, 'out'); if (!L.fast) sfx.tap(); await L.wait(0.3); await L.tw(C, { show: 1 }, 0.6, 'out'); if (!L.fast) sfx.tap(); if (!L.fast) note(C.x, BASE - LIP - 44, 'one crossing burns this much'); },
    // Kofi's new way: take the tops apart and the bottoms apart
    async count() {
      clearNotes();
      if (L.fast) { S.bigText = [2, 1]; S.big = 1; return; }
      await L.wait(0.5);
      note(T.x, BASE - LIP - 44, '3 take away 1 is 2'); sfx.pick(); await L.wait(1.3);
      note(C.x, BASE - LIP - 44, '4 take away 3 is 1'); sfx.pick(); await L.wait(1.3);
      S.bigText = [2, 1]; await L.tw(S, { big: 1 }, 0.5, 'back');
    },
    async uncount() { clearNotes(); await L.tw(S, { big: 0 }, 0.4); },
    // The kid's turn: one size of mark for the tank and the measure. It works when the oil and the band both sit on a mark.
    async marks() {
      const fits = (j, n) => { const v = (j === C ? C.goal : j.f) * n; return Math.abs(v - Math.round(v)) < 0.01; };
      const give = (n) => { for (const j of S.jars) { setMarks(j, n, n === 12); j.fit = fits(j, n); } };
      T.old = [3, 4]; C.old = [1, 3];
      if (L.fast) { give(12); T.fit = C.fit = null; return; }
      // The kid types a number of marks and the glass answers: the oil and the band land on a mark, or between two.
      // Any number is a fair thing to try. After two that don't fit, the mentor tells the same story somewhere else.
      L.capHide();
      let tries = 0;
      for (;;) {
        const w = fillIn('[12] marks on each glass', () => true);
        const r = await card(L, { ask: tries ? 'Try another number of marks.' : 'Your turn. How many marks should each glass have, so the oil and the gold band both sit on a mark?', widget: w, button: 'Mark them', place: 'low' });
        closeCard(L, w);
        const n = r.resp[0];
        if (n < 2 || n > 24) { sawMiss(r.ms); L.bar('The glass has room for 2 to 24 marks. Try a number in there.'); continue; }
        tries++; sfx.pick(); clearNotes(); give(n);
        await L.wait(0.55);
        for (const j of [T, C]) note(j.x, BASE - LIP - 44, j.fit ? 'on a mark' : 'between marks', { good: j.fit, bad: !j.fit });
        const ok = T.fit && C.fit;
        log('answer', { lesson: L.id, beat: 'tank-marks', ok: ok ? 1 : 0, pick: n });
        if (ok) {
          sfx.line?.(); sawHit();
          if (n !== 12) { L.bar(`${n} marks fit both. Twelve fit both too, and that is fewer marks to count.`); await L.wait(2.6); clearNotes(); give(12); await L.wait(0.6); for (const j of [T, C]) note(j.x, BASE - LIP - 44, 'on a mark', { good: true }); }
          L.bar('Twelfths fit both glasses.'); await L.wait(1.7); break;
        }
        sfx.dim?.(); sawMiss(r.ms);
        L.bar(`${T.fit ? 'The oil in the tank sits on a mark.' : 'The oil in the tank sits between marks.'} ${C.fit ? 'The gold band sits on a mark.' : 'The gold band sits between marks.'}`);
        await L.wait(1.2);
        if (tries === 2) { await L.say(L.mentor, 'Here is the same story, in another place. You have a box of eggs. You want to set them out in rows of 4 with none left over. Then in rows of 3 with none left over.'); await L.say(L.mentor, 'How many eggs are in a box that can do both? That many marks will fit both glasses.'); L.capHide(); }
      }
      L.bar(null);
      L.vars.marktries = tries; L.vars.ok = tries === 1;
    },
    // the kid has read the new names off the glass: the tags under the glasses change to them
    async named() { T.old = C.old = null; if (!L.fast) { sfx.pick(); await L.wait(0.5); } },
    // Run it in your head: 9 twelfths, and 4 twelfths are poured off. How many twelfths stay? Then pour and see.
    async predict() {
      T.fit = C.fit = null; T.old = C.old = null; clearNotes();
      if (L.fast) { T.f = 5 / 12; C.f = 1 / 3; L.vars.ok = true; return; }
      L.capHide();
      const w = fillIn('[5] twelfths will stay in the tank', () => true);
      const r = await card(L, { ask: 'Run it in your head. {9/12} in the tank. Pour off {4/12}. How many twelfths stay?', widget: w, button: 'Pour it', place: 'low' });
      closeCard(L, w);
      const pick = r.resp[0];
      L.vars.ok = pick === 5; log('answer', { lesson: L.id, beat: 'tank-predict', ok: pick === 5 ? 1 : 0, pick });
      note(T.x - 24, BASE - 58, `you said ${pick} twelfths`);
      await L.wait(0.7);
      // pour off one crossing's worth: the tank tips until the oil in the measure reaches the band
      T.into = C;
      const dx = C.x - 58 - (T.x + WI / 2);
      await Promise.all([L.tw(T, { dy: -112, dx }, 0.9, 'io'), L.tw(T, { tag: 0 }, 0.3)]);
      if (!L.fast) sfx.page?.();
      for (let k = 0; k < 60 && C.f < C.goal - 0.0005; k++) { await L.tw(T, { tilt: Math.min(2.0, T.tilt + 0.07) }, 0.16, 'io'); await L.wait(0.05); }
      await L.wait(0.3);
      C.f = C.goal; T.f = Math.round((3 / 4 - 1 / 3) * 12000) / 12000;
      await L.tw(T, { tilt: 0 }, 0.6, 'io');
      await L.tw(T, { dy: 0, dx: 0 }, 0.8, 'io');
      T.into = null; clearNotes();
      T.fit = true; C.fit = true; if (L.vars.ok) sfx.relight?.(); else sfx.line?.();
      film.sparks.burst(...film.screen(T.x, BASE - FLOOR - T.f * HC, 1).slice(0, 2), L.vars.ok ? 40 : 14, GOLD);
      await L.tw(T, { tag: 1 }, 0.5);
      await L.wait(0.6);
    },
    // half a tank, as a line across the glass: is what stayed above it or below it?
    async half() { T.fit = C.fit = null; if (!L.fast) { sfx.pick(); note(T.x - JW / 2 - 110, BASE - FLOOR - HC / 2, 'half a tank'); } await L.tw(S, { half: 1 }, 0.5); },
    async clear() { clearNotes(); T.fit = C.fit = null; await L.tw(S, { half: 0 }, 0.3); },
  };
  return { update, draw, steps: SUB ? sub : steps, state: S, farChips: SUB };
}

export default { make, chips: 'side' };
