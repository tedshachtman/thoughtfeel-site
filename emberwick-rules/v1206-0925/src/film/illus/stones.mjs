// Why river stones are round. A rock breaks off a cliff with sharp corners. Every flood rolls it a little
// farther down the stream, and every bump on the way knocks a corner off. By the beach it is small and round.
// Here one rock in the painting is ours to follow: the kid sends the floods, and the rock keeps a ghost of
// its shape at every place it rested, so the whole trip can be seen at once.

import { glow, GOLD } from '../film.mjs';
import { sfx } from '../../core/audio.mjs';
import { el } from '../../core/stage.mjs';
import { setLive } from '../../core/robot.mjs';
import { log } from '../../core/save.mjs';

// the stream in the painting's own space: the foot of the falls, the rapids, the still pool, the pebble beach
const PATH = [[392, 392], [450, 421], [536, 450], [612, 498], [689, 536], [785, 574], [861, 593], [957, 622], [1053, 651], [1200, 672], [1340, 676], [1470, 664], [1546, 650]];
const CLIFF = [296, 226];                                   // where the rock sits before it breaks off
const STOPS = [0, 3 / 12, 6 / 12, 9 / 12, 1];              // where it rests after the fall and after each flood
const ROUND = [0.1, 0.36, 0.62, 0.84, 1], SIZE = [0.95, 0.82, 0.7, 0.6, 0.52];
const BARS = ['Flood 1. The rock rolls and bumps along the bottom. Corners break off.', 'Flood 2. More bumps. It is rounder now, and smaller.', 'Flood 3. Hardly a corner left.', 'Flood 4. Small and round, a long way from its cliff.'];
// a fresh-broken rock: seven corners, none the same
const V = [[0.15, 1.0], [0.98, 0.74], [1.86, 1.06], [2.8, 0.7], [3.62, 1.0], [4.5, 0.8], [5.42, 0.96]];

function along(pts, u) {
  const n = pts.length - 1, k = Math.max(0, Math.min(n - 1e-6, u * n)), i = Math.floor(k), t = k - i;
  const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(n, i + 2)];
  const c = (a, b, cc, d) => 0.5 * (2 * b + (cc - a) * t + (2 * a - 5 * b + 4 * cc - d) * t * t + (3 * b - a - 3 * cc + d) * t * t * t);
  return [c(p0[0], p1[0], p2[0], p3[0]), c(p0[1], p1[1], p2[1], p3[1])];
}
const wide = (u) => (u < 0.6 ? 12 + 66 * u : 52 + 150 * (u - 0.6));   // half the stream's width at u

// the stone's corners, turned by `rot`, pulled in and evened out as `round` goes from 0 to 1
function corners(R, round, rot) {
  const c = Math.cos(rot), s = Math.sin(rot);
  return V.map(([a, r]) => { const rr = (r + (0.86 - r) * round) * R, x = Math.cos(a) * rr, y = Math.sin(a) * rr; return [x * c - y * s, (x * s + y * c) * 0.84]; });
}
// its outline: sharp where round is 0, a smooth pebble where round is 1
function trace(g, pts, round) {
  const n = pts.length, mid = (i) => { const p = pts[i], q = pts[(i + 1) % n]; return [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; };
  const k = 0.1 + 0.9 * round;
  g.beginPath();
  for (let i = 0; i < n; i++) {
    const p = pts[i], m0 = mid((i + n - 1) % n), m1 = mid(i);
    const a = [p[0] + (m0[0] - p[0]) * k, p[1] + (m0[1] - p[1]) * k], b = [p[0] + (m1[0] - p[0]) * k, p[1] + (m1[1] - p[1]) * k];
    if (i) g.lineTo(a[0], a[1]); else g.moveTo(a[0], a[1]);
    g.quadraticCurveTo(p[0], p[1], b[0], b[1]);
  }
  g.closePath();
}

function stone(g, x, y, R, round, rot, { ghost = false, lit = 1, wet = false } = {}) {
  const pts = corners(R, round, rot), n = pts.length;
  g.save(); g.translate(x, y);
  if (ghost) {
    trace(g, pts, round);
    g.fillStyle = 'rgba(255,217,138,.16)'; g.fill();
    g.strokeStyle = 'rgba(20,18,44,.55)'; g.lineWidth = 6; g.lineJoin = 'round'; g.stroke();
    g.shadowColor = 'rgba(255,190,90,1)'; g.shadowBlur = 12; g.strokeStyle = 'rgba(255,230,168,1)'; g.lineWidth = 3; g.stroke();
    g.restore(); return;
  }
  if (wet) { g.strokeStyle = 'rgba(226,238,255,.55)'; g.lineWidth = 2; g.beginPath(); g.ellipse(0, R * 0.4, R * 1.3, R * 0.22, 0, 0, 6.28); g.stroke(); }
  else { g.fillStyle = 'rgba(6,8,30,.42)'; g.beginPath(); g.ellipse(R * 0.1, R * 0.74, R * 0.95, R * 0.22, 0, 0, 6.28); g.fill(); }
  // the body, in the painting's own stone colors
  trace(g, pts, round);
  const body = g.createLinearGradient(0, -R, 0, R);
  // a worn pebble is paler than a fresh break: its dark faces are gone
  const mix = (a, b) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * round)).join(',')})`;
  body.addColorStop(0, mix([168, 156, 140], [214, 204, 188])); body.addColorStop(0.5, mix([122, 116, 128], [164, 157, 162])); body.addColorStop(1, mix([61, 59, 86], [96, 93, 118]));
  g.fillStyle = body; g.fill();
  g.save(); g.clip();
  // the flat faces a fresh break leaves, lit from above and to the left. They fade as the stone wears round.
  if (round < 0.97) {
    const q = pts.map((p) => [p[0] * 0.42 + R * 0.05, p[1] * 0.42 - R * 0.07]);
    g.globalAlpha = Math.min(1, (1 - round) * 1.15);
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, mx = (pts[i][0] + pts[j][0]) / 2, my = (pts[i][1] + pts[j][1]) / 2, d = Math.hypot(mx, my) || 1, l = (mx / d) * -0.5 + (my / d) * -0.87;
      g.fillStyle = l > 0 ? `rgba(228,214,188,${0.22 + 0.55 * l})` : `rgba(30,30,62,${0.2 + 0.5 * -l})`;
      g.beginPath(); g.moveTo(pts[i][0], pts[i][1]); g.lineTo(pts[j][0], pts[j][1]); g.lineTo(q[j][0], q[j][1]); g.lineTo(q[i][0], q[i][1]); g.closePath(); g.fill();
    }
    g.fillStyle = 'rgba(156,146,140,.4)'; g.beginPath(); q.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(28,26,52,.4)'; g.lineWidth = 1.3; g.stroke();
    g.beginPath(); for (let i = 0; i < n; i++) { g.moveTo(pts[i][0], pts[i][1]); g.lineTo(q[i][0], q[i][1]); } g.stroke();
    g.globalAlpha = 1;
  }
  // brush dabs, the way the painting's own stones are made: ochre lichen and blue shadow
  for (let i = 0; i < 18; i++) { const a = i * 2.399 + rot, d = R * (0.16 + 0.66 * ((i * 0.618) % 1)); g.fillStyle = i % 3 === 0 ? 'rgba(198,176,112,.26)' : i % 3 === 1 ? 'rgba(38,40,78,.24)' : 'rgba(214,204,190,.16)'; g.beginPath(); g.ellipse(Math.cos(a) * d, Math.sin(a) * d * 0.84, R * 0.15, R * 0.08, a * 0.7, 0, 6.28); g.fill(); }
  const hi = g.createRadialGradient(-R * 0.34, -R * 0.44, 0, -R * 0.34, -R * 0.44, R * 1.05);
  hi.addColorStop(0, `rgba(255,236,200,${0.14 + 0.24 * round})`); hi.addColorStop(1, 'rgba(255,236,200,0)'); g.fillStyle = hi; g.fillRect(-R * 1.3, -R * 1.3, R * 2.6, R * 2.6);
  const low = g.createLinearGradient(0, R * 0.05, 0, R * 0.9); low.addColorStop(0, 'rgba(18,18,48,0)'); low.addColorStop(1, 'rgba(18,18,48,.5)'); g.fillStyle = low; g.fillRect(-R * 1.3, 0, R * 2.6, R * 1.3);
  if (wet) { g.fillStyle = 'rgba(22,44,104,.62)'; g.fillRect(-R * 1.4, R * 0.4, R * 2.8, R * 1.4); }
  g.restore();
  // a warm edge so the eye can keep hold of it
  trace(g, pts, round);
  g.strokeStyle = 'rgba(20,18,42,.7)'; g.lineWidth = 6; g.lineJoin = 'round'; g.stroke();
  g.shadowColor = 'rgba(255,190,90,1)'; g.shadowBlur = 10 + 8 * lit; g.strokeStyle = 'rgba(255,232,172,1)'; g.lineWidth = 3; g.stroke(); g.shadowBlur = 0;
  if (wet) { g.strokeStyle = 'rgba(232,242,255,.8)'; g.lineWidth = 2; g.beginPath(); g.ellipse(0, R * 0.4, R * 1.3, R * 0.22, 0, 0.25, Math.PI - 0.25); g.stroke(); }
  g.restore();
}

function make(L) {
  const film = L.film;
  const R = { show: 0, x: CLIFF[0], y: CLIFF[1], u: -1, round: 0, want: 0, size: 1, rot: -0.35, hop: 0, p: 0, move: null, shake: 0 };
  const S = { t: 0, flow: 0, surge: 0, labels: 0, ghosts: [], chips: [], rings: [], sand: [], streaks: [], n: 0, crack: 0 };
  for (let i = 0; i < 44; i++) S.streaks.push({ u: Math.random(), off: (Math.random() - 0.5) * 2, s: Math.random() * 9 });
  const snap = () => S.ghosts.push({ x: R.x, y: R.y - R.hop, round: R.round, size: R.size, rot: R.rot, a: 0 });

  function bump(big = 1) {
    const n = Math.round(5 * big) + 2;
    for (let i = 0; i < n; i++) { const a = -Math.PI * Math.random(); S.chips.push({ x: R.x, y: R.y - 8, vx: Math.cos(a) * (50 + Math.random() * 90), vy: Math.sin(a) * (70 + Math.random() * 90), a: 1, r: Math.random() * 6, s: (3 + Math.random() * 5) * R.size }); }
    S.rings.push({ x: R.x, y: R.y + 14 * R.size, r: 8, a: 0.8 });
    if (R.u >= 0) for (let i = 0; i < 2; i++) S.sand.push({ u: Math.max(0, R.u), off: (Math.random() - 0.5) * 1.4, a: 1, s: Math.random() * 9 });
    if (!L.fast) sfx.tap();
  }

  function update(dt) {
    S.t += dt;
    for (const p of S.streaks) { p.u += (0.11 + 0.22 * S.surge) * (p.u < 0.6 ? 1 : 0.4) * (0.8 + 0.4 * Math.sin(p.s)) * dt; if (p.u > 1) { p.u = 0; p.off = (Math.random() - 0.5) * 2; } }
    const m = R.move;
    if (m) {
      R.u = m.from + (m.to - m.from) * R.p;
      [R.x, R.y] = along(PATH, R.u);
      const b = Math.min(m.hops, Math.floor(R.p * m.hops + 1e-6));
      if (b > m.done) { m.done = b; R.want = m.r0 + (m.r1 - m.r0) * (b / m.hops); m.sizeWant = m.s0 + (m.s1 - m.s0) * (b / m.hops); bump(); }
      R.hop = Math.abs(Math.sin(R.p * m.hops * Math.PI)) * 20 * R.size;
      R.rot = m.rot0 + R.p * m.turns;
      R.size += ((m.sizeWant ?? m.s0) - R.size) * Math.min(1, dt * 7);
    }
    R.round += (R.want - R.round) * Math.min(1, dt * 7);
    for (const c of S.chips) { c.x += c.vx * dt; c.y += c.vy * dt; c.vy += 420 * dt; c.r += dt * 9; c.a -= dt * 1.5; }
    S.chips = S.chips.filter((c) => c.a > 0);
    for (const r of S.rings) { r.r += 70 * dt; r.a -= dt * 1.1; }
    S.rings = S.rings.filter((r) => r.a > 0);
    // what broke off rides on downstream as gravel and sand
    for (const s of S.sand) { s.u += (0.05 + 0.1 * S.surge) * (0.7 + 0.5 * Math.sin(s.s)) * dt; if (s.u > 0.97) s.a -= dt * 0.7; }
    S.sand = S.sand.filter((s) => s.a > 0); if (S.sand.length > 70) S.sand.splice(0, S.sand.length - 70);
    for (const gh of S.ghosts) gh.a = Math.min(1, gh.a + dt * 1.6);
  }

  function draw(g, t, f) {
    const z = f.view().z;
    // the water's own motion: bright streaks, longer and brighter in a flood
    if (S.flow > 0.01) for (const p of S.streaks) {
      const rapid = p.u < 0.6, len = (rapid ? 0.016 : 0.006) * (1 + 0.7 * S.surge), w = wide(p.u);
      const at = (u) => { const [x, y] = along(PATH, u); return f.screen(x + p.off * w * 0.6, y + p.off * w * 0.5, 1); };
      const a = at(p.u - len), m = at(p.u - len / 2), b = at(p.u);
      const fade = Math.min(1, p.u * 9, (1 - p.u) * 6) * S.flow * (rapid ? 1 : 0.4);
      g.strokeStyle = `rgba(226,238,255,${(0.3 + 0.3 * S.surge) * fade})`; g.lineWidth = (1.4 + 1.1 * S.surge) * z; g.lineCap = 'round'; g.beginPath(); g.moveTo(a[0], a[1]); g.quadraticCurveTo(m[0], m[1] - 2 * z, b[0], b[1]); g.stroke();
    }
    for (const r of S.rings) { const [x, y] = f.screen(r.x, r.y, 1); g.strokeStyle = `rgba(232,242,255,${r.a})`; g.lineWidth = 2.2 * z; g.beginPath(); g.ellipse(x, y, r.r * z, r.r * 0.36 * z, 0, 0, 6.28); g.stroke(); }
    for (const gh of S.ghosts) { const [x, y] = f.screen(gh.x, gh.y, 1); g.globalAlpha = gh.a; stone(g, x, y, 52 * gh.size * z, gh.round, gh.rot, { ghost: true }); g.globalAlpha = 1; }
    for (const s of S.sand) { const [x, y] = along(PATH, s.u), w = wide(s.u), [sx, sy] = f.screen(x + s.off * w * 0.5, y + s.off * w * 0.4, 1); glow(g, sx, sy, 9 * z, 0.5 * s.a, '255,214,130'); g.fillStyle = `rgba(250,226,170,${0.9 * s.a})`; g.beginPath(); g.arc(sx, sy, 2.4 * z, 0, 6.28); g.fill(); }
    if (R.show > 0.01) {
      const [x, y] = f.screen(R.x + Math.sin(S.t * 46) * R.shake, R.y - R.hop, 1);
      g.globalAlpha = R.show; glow(g, x, y, Math.max(84, 120 * R.size) * z, 0.34 * R.show, GOLD);
      stone(g, x, y, 52 * R.size * z, R.round, R.rot, { lit: 0.75 + 0.25 * Math.sin(S.t * 3), wet: R.u >= 0 && R.u < 0.96 && R.hop < 5 });
      g.globalAlpha = 1;
    }
    if (S.crack > 0.01) { const [x, y] = f.screen(CLIFF[0], CLIFF[1], 1); glow(g, x, y, 150 * z, 0.7 * S.crack, '255,240,210'); }
    for (const c of S.chips) { const [x, y] = f.screen(c.x, c.y, 1); g.save(); g.translate(x, y); g.rotate(c.r); g.fillStyle = `rgba(214,204,196,${c.a})`; g.beginPath(); g.moveTo(-c.s * z, c.s * 0.5 * z); g.lineTo(c.s * 0.2 * z, -c.s * z); g.lineTo(c.s * z, c.s * 0.6 * z); g.closePath(); g.fill(); g.restore(); }
    if (S.labels > 0.02) {
      const tag = (wx, wy, text) => { const [x, y] = f.screen(wx, wy, 1); g.globalAlpha = S.labels; g.font = `600 ${25 * z}px Fraunces, serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; const w = g.measureText(text).width + 30 * z; g.fillStyle = 'rgba(10,13,38,.84)'; g.beginPath(); g.roundRect(x - w / 2, y - 21 * z, w, 42 * z, 21 * z); g.fill(); g.strokeStyle = 'rgba(255,217,138,.7)'; g.lineWidth = 2; g.stroke(); g.fillStyle = '#ffe7b3'; g.fillText(text, x, y + 1); g.globalAlpha = 1; };
      tag(CLIFF[0] + 150, CLIFF[1] - 92, 'just broke off: sharp'); tag(1392, 584, 'came a long way: round');
    }
  }

  async function flood(k) {
    snap();
    R.move = { from: STOPS[k - 1], to: STOPS[k], hops: 4, done: 0, r0: ROUND[k - 1], r1: ROUND[k], s0: SIZE[k - 1], s1: SIZE[k], rot0: R.rot, turns: 7.5 }; R.p = 0;
    L.tw(S, { surge: 1 }, 0.5);
    await L.tw(R, { p: 1 }, 3.1, 'io');
    R.move = null; R.hop = 0; R.want = ROUND[k]; R.size = SIZE[k]; R.u = STOPS[k]; [R.x, R.y] = along(PATH, R.u);
    if (k === 4 && !L.fast) { sfx.relight?.(); film.sparks.burst(...film.screen(R.x, R.y, 1).slice(0, 2), 36, GOLD); }
    await L.tw(S, { surge: 0 }, 0.8);
  }
  const settle = (k) => { R.show = 1; R.u = STOPS[k]; [R.x, R.y] = along(PATH, R.u); R.round = R.want = ROUND[k]; R.size = SIZE[k]; R.hop = 0; };

  const steps = {
    async flow() { await L.tw(S, { flow: 1 }, 1.4); },
    // one rock on the cliff is ours
    async rock() { await L.tw(R, { show: 1 }, 0.8, 'out'); },
    // frost and rain work at a crack until the rock lets go
    async fall() {
      if (L.fast) { S.ghosts.push({ x: CLIFF[0], y: CLIFF[1], round: 0, size: 1, rot: -0.35, a: 1 }); settle(0); return; }
      await L.tap(CLIFF[0], CLIFF[1], 74, 'Tap the rock to break it off the cliff.');
      sfx.pick();
      await L.tw(R, { shake: 3 }, 0.35); S.crack = 1; L.tw(S, { crack: 0 }, 0.6); R.shake = 0;
      snap(); bump(1.4);
      const [tx, ty] = PATH[0], x0 = R.x, y0 = R.y, o = { k: 0 };
      const fallDone = L.tw(o, { k: 1 }, 1.25, 'in');
      const tick = setInterval(() => { R.x = x0 + (tx - x0) * o.k; R.y = y0 + (ty - y0) * o.k * o.k - Math.sin(o.k * Math.PI) * 26; R.rot = -0.35 + o.k * 4.6; }, 16);
      await fallDone; clearInterval(tick);
      R.u = 0; R.x = tx; R.y = ty; R.want = ROUND[0]; R.size = SIZE[0]; bump(1.6);
      await L.wait(0.7);
    },
    // the kid's turn: every flood rolls it on, and every bump takes a corner
    async floods() {
      if (L.fast) { for (let k = 1; k <= 4; k++) { settle(k - 1); snap(); } S.ghosts.forEach((gh) => { gh.a = 1; }); settle(4); return; }
      L.capHide();
      const chips = L.root().querySelector('.chips'); chips.innerHTML = ''; chips.className = 'chips low';
      await new Promise((res) => {
        const b = el('button', { class: 'chipbtn go', html: '<span>Send a spring flood</span>', onclick: async () => { if (b.disabled) return; b.disabled = true; b.style.animation = 'none'; b.style.transition = 'opacity .3s'; b.style.opacity = S.n >= 3 ? 0 : 0.4; S.n++; sfx.page(); L.bar(BARS[S.n - 1]); await flood(S.n); log('answer', { lesson: L.id, beat: 'stone-flood', n: S.n }); if (S.n >= 4) { setTimeout(res, 1000); return; } b.disabled = false; b.style.opacity = 1; } });
        chips.append(b); L.bar('A stream moves its rocks when it floods. Tap to send a spring flood.');
        const hand = () => { setLive(hand); b.click(); }; setLive(hand);
      });
      setLive(null); chips.className = 'chips hide'; chips.innerHTML = ''; L.bar(null);
    },
    async labels() { await L.tw(S, { labels: 1 }, 0.6); },
  };
  return { update, draw, steps, state: S };
}

export default { make, crop: [150, 0, 640, 900] };
