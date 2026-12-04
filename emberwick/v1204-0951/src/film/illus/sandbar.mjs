// Why a sandbar grows on the inside of a river bend. Moving water carries sand, and fast water carries more.
// On a bend the outside water runs fast and digs at its bank; the inside water runs slow and lets its sand go.
// Here the river in the painting really runs at two speeds: drop a leaf on it and see which side wins.

import { glow, GOLD } from '../film.mjs';
import { sfx } from '../../core/audio.mjs';
import { el } from '../../core/stage.mjs';
import { setLive } from '../../core/robot.mjs';

// the two sides of the river, far to near, in the painting's own space
const OUT = [[1053, 360], [813, 375], [593, 411], [468, 482], [524, 578], [700, 648], [940, 716], [1190, 815], [1420, 930]];
const INN = [[1072, 364], [972, 394], [950, 440], [1030, 506], [1196, 560], [1420, 640], [1640, 760]];
const BAR = [[1029, 436], [1091, 460], [1196, 481], [1340, 496], [1740, 517]];   // the sandbar's river edge
const SPEED = { out: 0.15, inn: 0.046 };                                             // how much of its lane a thing crosses in a second

function along(pts, u) {
  const n = pts.length - 1, k = Math.max(0, Math.min(n - 1e-6, u * n)), i = Math.floor(k), t = k - i;
  const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(n, i + 2)];
  const c = (a, b, cc, d) => 0.5 * (2 * b + (cc - a) * t + (2 * a - 5 * b + 4 * cc - d) * t * t + (3 * b - a - 3 * cc + d) * t * t * t);
  return [c(p0[0], p1[0], p2[0], p3[0]), c(p0[1], p1[1], p2[1], p3[1])];
}
const near = (y) => 0.28 + 0.95 * Math.max(0, Math.min(1, (y - 355) / 520));   // far things are small

function make(L) {
  const film = L.film;
  const S = { t: 0, flow: 0, sand: 0, grains: [], leaves: [], settled: [], years: 0, grow: 0, crumbs: [], labels: 0 };
  const newGrain = (lane, u = 0) => ({ lane, u, off: (Math.random() - 0.5) * 2, s: Math.random() * 9, sand: false });
  for (let i = 0; i < 26; i++) S.grains.push(newGrain('out', Math.random())), S.grains.push(newGrain('inn', Math.random()));

  function update(dt) {
    S.t += dt;
    for (const g of S.grains) {
      const v = SPEED[g.lane] * (0.85 + 0.3 * Math.sin(g.s));
      g.u += v * dt;
      // on the slow side, sand sinks: it drifts to the bar's edge and stays
      if (S.sand > 0.5 && g.lane === 'inn' && g.sand && g.u > 0.3 && g.u < 0.62 && Math.random() < dt * 0.9) {
        const k = Math.random(), i = Math.min(BAR.length - 2, Math.floor(k * (BAR.length - 1))), t = k * (BAR.length - 1) - i;
        S.settled.push({ x0: along(INN, g.u)[0], y0: along(INN, g.u)[1], x: BAR[i][0] + (BAR[i + 1][0] - BAR[i][0]) * t - 6, y: BAR[i][1] + (BAR[i + 1][1] - BAR[i][1]) * t + 5 + Math.random() * (8 + S.grow * 20), k: 0 });
        if (S.settled.length > 150) S.settled.shift();
        g.u = 2;
      }
      if (g.u > 1) Object.assign(g, newGrain(g.lane, 0), { sand: S.sand > 0.5 });
    }
    for (const s of S.settled) s.k = Math.min(1, s.k + dt / 1.6);
    // the outside bank crumbles into the fast water
    if (S.sand > 0.5 && Math.random() < dt * 5) S.crumbs.push({ x: 430 + Math.random() * 130, y: 440 + Math.random() * 40, vy: 10, a: 1 });
    for (const c of S.crumbs) { c.y += c.vy * dt; c.vy += 60 * dt; c.x += 12 * dt; c.a -= dt * 0.9; }
    S.crumbs = S.crumbs.filter((c) => c.a > 0);
    for (const l of S.leaves) { if (!l.hold) l.u += SPEED[l.lane] * dt; l.spin += dt * (l.lane === 'out' ? 2.4 : 0.7); }
    S.leaves = S.leaves.filter((l) => l.u < 1.02);
  }

  function leaf(g, x, y, r, a, hue) {
    g.save(); g.translate(x, y); g.rotate(a); g.scale(1, 0.62);
    g.fillStyle = 'rgba(8,14,40,.35)'; g.beginPath(); g.ellipse(2, 5, r * 1.05, r * 0.5, 0, 0, 6.28); g.fill();
    g.fillStyle = hue; g.beginPath(); g.moveTo(-r, 0); g.quadraticCurveTo(0, -r * 0.95, r, 0); g.quadraticCurveTo(0, r * 0.95, -r, 0); g.fill();
    g.strokeStyle = 'rgba(60,34,10,.6)'; g.lineWidth = Math.max(1, r * 0.09); g.beginPath(); g.moveTo(-r, 0); g.lineTo(r * 1.25, 0); g.stroke();
    g.restore();
  }

  function draw(g, t, f) {
    const z = f.view().z;
    // the bar, wider each year: sand laid along its river edge in bands
    if (S.grow > 0.01) {
      const off = S.grow * 44, T = [0.25, 0.8, 1, 1, 1];
      const inner = BAR.map((p) => f.screen(p[0] + 10, p[1] - 7, 1));
      const edge = (k) => BAR.map((p, i) => f.screen(p[0] - off * 0.55 * T[i] * k, p[1] + off * T[i] * k, 1));
      const outer = edge(1);
      const curve = (pts, first) => { first ? g.moveTo(pts[0][0], pts[0][1]) : g.lineTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length - 1; i++) g.quadraticCurveTo(pts[i][0], pts[i][1], (pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2); g.lineTo(pts[pts.length - 1][0], pts[pts.length - 1][1]); };
      const shape = () => { g.beginPath(); curve(inner, true); curve(outer.slice().reverse(), false); g.closePath(); };
      g.save();
      // wet sand under the water's edge, then the dry sand on top
      g.shadowColor = 'rgba(214,190,150,.55)'; g.shadowBlur = 16 * z;
      const mid = outer[2], top = inner[2], grd = g.createLinearGradient(top[0], top[1], mid[0], mid[1] + 1);
      grd.addColorStop(0, 'rgba(222,178,130,1)'); grd.addColorStop(0.7, 'rgba(214,172,128,1)'); grd.addColorStop(1, 'rgba(176,150,124,1)');
      g.fillStyle = grd; shape(); g.fill(); g.shadowBlur = 0;
      shape(); g.clip();
      // the brush marks sand keeps: soft ridges that follow the edge, and a scatter of grains
      for (let k = 1; k <= 5; k++) { const e = edge(k / 6); g.strokeStyle = `rgba(${k % 2 ? '160,116,80' : '246,214,168'},.3)`; g.lineWidth = (k % 2 ? 2.2 : 3) * z; g.beginPath(); curve(e, true); g.stroke(); }
      for (let i = 0; i < 150; i++) { const a = (i * 0.6180339) % 1, b = (i * 0.7548776) % 1, e = edge(b), q = a * (e.length - 1), n = Math.min(e.length - 2, Math.floor(q)), t = q - n; g.fillStyle = i % 3 ? 'rgba(150,108,74,.42)' : 'rgba(255,236,200,.5)'; g.beginPath(); g.arc(e[n][0] + (e[n + 1][0] - e[n][0]) * t, e[n][1] + (e[n + 1][1] - e[n][1]) * t, (1 + (i % 3) * 0.5) * z, 0, 6.28); g.fill(); }
      g.restore();
      // the waterline: a thin pale lip
      g.strokeStyle = 'rgba(226,236,255,.5)'; g.lineWidth = 1.6 * z; g.lineCap = 'round'; g.beginPath(); curve(outer, true); g.stroke();
    }
    for (const s of S.settled) { const x = s.x0 + (s.x - s.x0) * s.k, y = s.y0 + (s.y - s.y0) * s.k + S.grow * 40 * s.k, [sx, sy] = f.screen(x, y, 1); glow(g, sx, sy, 9 * z, 0.55 + 0.4 * (1 - s.k), '255,226,160'); g.fillStyle = `rgba(240,214,156,${0.7 + 0.3 * s.k})`; g.beginPath(); g.arc(sx, sy, 3 * z, 0, 6.28); g.fill(); }
    for (const c of S.crumbs) { const [x, y] = f.screen(c.x, c.y, 1); g.fillStyle = `rgba(150,104,62,${c.a})`; g.beginPath(); g.arc(x, y, 2.6 * z, 0, 6.28); g.fill(); }
    // the water's own motion: short bright streaks, long where it is fast
    if (S.flow > 0.01) for (const p of S.grains) {
      const [x, y] = along(p.lane === 'out' ? OUT : INN, p.u), [x2, y2] = along(p.lane === 'out' ? OUT : INN, p.u - (p.lane === 'out' ? 0.026 : 0.008));
      const k = near(y), w = (p.lane === 'out' ? 26 : 40) * k, [sx, sy] = f.screen(x + p.off * w, y, 1), [tx, ty] = f.screen(x2 + p.off * w, y2, 1);
      const fade = Math.min(1, p.u * 8, (1 - p.u) * 6) * S.flow;
      if (p.sand && S.sand > 0.01) { glow(g, sx, sy, 13 * k * z, 0.8 * fade * S.sand, '255,214,130'); g.fillStyle = `rgba(255,232,170,${fade * S.sand})`; g.beginPath(); g.arc(sx, sy, 3.4 * k * z + 0.9, 0, 6.28); g.fill(); }
      else { g.strokeStyle = `rgba(214,232,255,${0.5 * fade})`; g.lineWidth = (1.2 + 1.6 * k) * z; g.lineCap = 'round'; g.beginPath(); g.moveTo(tx, ty); g.lineTo(sx, sy); g.stroke(); }
    }
    for (const l of S.leaves) { const [x, y] = along(l.lane === 'out' ? OUT : INN, l.u), k = near(y), [sx, sy] = f.screen(x, y, 1); glow(g, sx, sy, 62 * k * z, 0.34, GOLD); leaf(g, sx, sy, 40 * k * z, l.spin, l.hue); }
    if (S.labels > 0.02) {
      const tag = (wx, wy, text) => { const [x, y] = f.screen(wx, wy, 1); g.globalAlpha = S.labels; g.font = `600 ${25 * z}px Fraunces, serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; const w = g.measureText(text).width + 30 * z; g.fillStyle = 'rgba(10,13,38,.84)'; g.beginPath(); g.roundRect(x - w / 2, y - 21 * z, w, 42 * z, 21 * z); g.fill(); g.strokeStyle = 'rgba(255,217,138,.7)'; g.lineWidth = 2; g.stroke(); g.fillStyle = '#ffe7b3'; g.fillText(text, x, y + 1); g.globalAlpha = 1; };
      tag(388, 372, 'outside: fast'); tag(1280, 428, 'inside: slow');
    }
  }

  const drop = (lane, u = 0.12, hold = false) => S.leaves.push({ lane, u, hold, spin: Math.random() * 6, hue: lane === 'out' ? '#e9862f' : '#d8b13a' });

  const steps = {
    // the river starts to show how it moves
    async flow() { await L.tw(S, { flow: 1 }, 1.4); },
    async labels() { await L.tw(S, { labels: 1 }, 0.6); },
    // the kid's turn: two leaves, one on each side. Which gets to the bottom first?
    async race() {
      if (L.fast) return;
      L.capHide(); L.bar('Drop a leaf on each side of the river. Tap the two rings.');
      let n = 0;
      await new Promise((res) => {
        const START = [0.3, 0.42], spots = [along(OUT, START[0]), along(INN, START[1])]; S.leaves = [];
        const rings = spots.map((sp, i) => { const [x, y] = film.screen(sp[0], sp[1], 1); const b = el('button', { class: 'ring', 'aria-label': i ? 'the inside of the bend' : 'the outside of the bend', style: { left: x - 46 + 'px', top: y - 46 + 'px', width: '92px', height: '92px' }, onclick: () => { b.remove(); sfx.tap(); n++; drop(i ? 'inn' : 'out', START[i], true); if (n === 2) { L.bar('Both leaves are in. Watch them go.'); setTimeout(() => { sfx.page?.(); S.leaves.forEach((l) => { l.hold = false; }); }, 700); setTimeout(res, 6200); } } }); L.root().append(b); return b; });
        setLive(() => rings.forEach((r) => r.isConnected && r.click()));
      });
      L.bar(null);
    },
    // sand rides the fast side and sinks on the slow side
    async sand() { S.grains.forEach((p, i) => { if (i % 4 < 2) p.sand = true; }); await L.tw(S, { sand: 1 }, 1.2); },
    // years go by at a tap: the bar grows
    async years() {
      if (L.fast) { S.grow = 1; return; }
      L.capHide();
      const chips = L.root().querySelector('.chips'); chips.innerHTML = ''; chips.className = 'chips low';
      await new Promise((res) => {
        let y = 0;
        const b = el('button', { class: 'chipbtn go', html: '<span>Let a year go by</span>', onclick: async () => { if (b.disabled) return; b.disabled = true; y++; sfx.page(); L.bar(`${y} ${y === 1 ? 'year' : 'years'} of slow water dropping sand.`); await L.tw(S, { grow: y / 3 }, 1.3, 'out'); if (y >= 3) { setTimeout(res, 900); return; } b.disabled = false; } });
        chips.append(b); L.bar('Sand keeps coming, year after year. Tap to let a year go by.');
        const hand = () => { setLive(hand); b.click(); }; setLive(hand);
      });
      setLive(null); chips.className = 'chips hide'; chips.innerHTML = ''; L.bar(null);
    },
  };
  return { update, draw, steps, state: S };
}

export default { make, crop: [800, 0, 640, 900] };
