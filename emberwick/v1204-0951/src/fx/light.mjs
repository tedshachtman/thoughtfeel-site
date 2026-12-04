// Light and the Dim. Light is the game's reward and its information, so it gets real care:
// soft additive glows that breathe, a fog that drifts, moths that find whatever is lit.

import { W, H, image } from '../core/stage.mjs';

// a cheap smooth flicker: 0.8..1, different for every seed
export function flick(t, seed = 0, depth = 0.2) {
  const a = Math.sin(t * 2.1 + seed * 12.9898) * 0.5 + Math.sin(t * 5.3 + seed * 78.233) * 0.3 + Math.sin(t * 11.7 + seed * 37.719) * 0.2;
  return 1 - depth * (0.5 + 0.5 * a);
}

const glowCache = new Map();
function glowSprite(color) {
  let c = glowCache.get(color);
  if (c) return c;
  c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  grd.addColorStop(0, `rgba(${color},1)`);
  grd.addColorStop(0.18, `rgba(${color},.55)`);
  grd.addColorStop(0.45, `rgba(${color},.18)`);
  grd.addColorStop(1, `rgba(${color},0)`);
  g.fillStyle = grd;
  g.fillRect(0, 0, 256, 256);
  glowCache.set(color, c);
  return c;
}

export const AMBER = '255,186,96', GOLD = '255,222,150', EMBER = '255,96,48', MOON = '160,180,255';

export function glow(g, x, y, r, a = 1, color = AMBER) {
  if (a <= 0.003 || r <= 0) return;
  const prev = g.globalCompositeOperation, pa = g.globalAlpha;
  g.globalCompositeOperation = 'lighter';
  g.globalAlpha = Math.min(1, a);
  g.drawImage(glowSprite(color), x - r, y - r, r * 2, r * 2);
  g.globalCompositeOperation = prev; g.globalAlpha = pa;
}

// ---------- the Dim ----------
function cloud(seed) {
  const c = document.createElement('canvas');
  c.width = 640; c.height = 320;
  const g = c.getContext('2d');
  let s = seed * 9301 + 49297;
  const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  for (let i = 0; i < 26; i++) {
    const x = 90 + rnd() * 460, y = 90 + rnd() * 140, r = 50 + rnd() * 90;
    const grd = g.createRadialGradient(x, y, 0, x, y, r);
    grd.addColorStop(0, 'rgba(150,166,224,.13)');
    grd.addColorStop(1, 'rgba(150,166,224,0)');
    g.fillStyle = grd;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  return c;
}

export class Dim {
  // region: where the fog lives {x0, x1, y0, y1}; amount 0..1
  constructor(region, count = 14) {
    this.region = region; this.amount = 1; this.shown = 1;
    this.sprites = [cloud(1), cloud(2), cloud(3), cloud(4)];
    this.puffs = Array.from({ length: count }, (_, i) => ({
      s: i % 4, u: Math.random(), v: Math.random(), k: 0.8 + Math.random() * 1.6, sp: 4 + Math.random() * 10, ph: Math.random() * 6.28,
    }));
  }
  draw(g, t, dt = 0.016) {
    this.shown += (this.amount - this.shown) * Math.min(1, dt * 0.8);
    const { x0, x1, y0, y1 } = this.region, a = this.shown;
    if (a < 0.01) return;
    const prev = g.globalAlpha;
    for (const p of this.puffs) {
      const w = 640 * p.k, h = 320 * p.k;
      const span = x1 - x0 + w;
      const x = x0 - w / 2 + ((p.u * span + t * p.sp) % span);
      const y = y0 + p.v * (y1 - y0) + Math.sin(t * 0.2 + p.ph) * 14 - h / 2;
      // thicker toward the far edge of its region
      const edge = Math.min(1, Math.max(0, (x + w / 2 - x0) / (x1 - x0)));
      g.globalAlpha = a * (0.15 + 0.85 * edge * edge);
      g.drawImage(this.sprites[p.s], x - w / 2, y, w, h);
    }
    g.globalAlpha = prev;
  }
}

// ---------- small living things ----------
export class Moths {
  constructor(n = 10) {
    this.m = Array.from({ length: n }, (_, i) => ({ x: Math.random() * W, y: Math.random() * H, a: Math.random() * 6.28, home: null, seed: i * 1.7, r: 22 + Math.random() * 40 }));
  }
  // lights: [{x,y,power}] ; each moth drifts to a lit point and circles it
  draw(g, t, dt, lights) {
    const lit = lights.filter((l) => l.power > 0.35);
    for (const m of this.m) {
      if (!lit.length) { m.home = null; }
      else if (!m.home || !lit.includes(m.home) || Math.random() < 0.0015) m.home = lit[(Math.random() * lit.length) | 0];
      m.a += dt * (1.4 + Math.sin(m.seed) * 0.4);
      const tx = m.home ? m.home.x + Math.cos(m.a + m.seed) * m.r : m.x + Math.cos(m.a) * 30;
      const ty = m.home ? m.home.y + Math.sin(m.a * 1.3 + m.seed) * m.r * 0.6 : m.y + Math.sin(m.a) * 20;
      m.x += (tx - m.x) * Math.min(1, dt * 1.6); m.y += (ty - m.y) * Math.min(1, dt * 1.6);
      const flap = 0.5 + 0.5 * Math.sin(t * 26 + m.seed * 9);
      glow(g, m.x, m.y, 11, 0.22, '236,226,255');
      g.fillStyle = `rgba(236,226,255,${0.55 + 0.3 * flap})`;
      g.beginPath(); g.ellipse(m.x - 2.2, m.y, 2.6, 1.2 + 1.8 * flap, -0.5, 0, 6.28); g.ellipse(m.x + 2.2, m.y, 2.6, 1.2 + 1.8 * flap, 0.5, 0, 6.28); g.fill();
    }
  }
}

export class Stars {
  constructor(pts) { this.pts = pts.map(([x, y, r = 1.4], i) => ({ x, y, r, s: i * 3.1 })); }
  draw(g, t) {
    for (const p of this.pts) {
      const a = 0.45 + 0.55 * Math.abs(Math.sin(t * 0.7 + p.s));
      glow(g, p.x, p.y, 10 * p.r, a * 0.55, '220,230,255');
      g.fillStyle = `rgba(255,255,255,${a})`; g.beginPath(); g.arc(p.x, p.y, p.r, 0, 6.28); g.fill();
    }
  }
}

// rising sparks when something lights
export class Sparks {
  constructor() { this.p = []; }
  burst(x, y, n = 26, color = GOLD) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.28, v = 40 + Math.random() * 160;
      this.p.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 80, life: 0.7 + Math.random() * 0.9, age: 0, color, r: 1.5 + Math.random() * 2.5 });
    }
  }
  draw(g, dt) {
    for (const s of this.p) {
      s.age += dt; s.x += s.vx * dt; s.y += s.vy * dt; s.vy -= 40 * dt; s.vx *= 0.985;
      const k = 1 - s.age / s.life;
      if (k > 0) { glow(g, s.x, s.y, 5 * s.r * k + 2, 0.85 * k, s.color); g.fillStyle = `rgba(255,246,220,${k})`; g.beginPath(); g.arc(s.x, s.y, s.r * 0.55 * k + 0.4, 0, 6.28); g.fill(); }
    }
    this.p = this.p.filter((s) => s.age < s.life);
  }
}

// ---------- lanterns ----------
// One painted lantern, drawn in four states that differ by motion and shape as well as color:
//   bright: steady, wide warm glow    glow: steady, smaller
//   flicker: the flame gutters and the lantern sways (it's due)    ember: dark iron, one red coal that pulses slowly
const variants = new Map();
function lanternVariant(kind) {
  const im = image('lantern');
  if (!im) return null;
  let c = variants.get(kind);
  if (c) return c;
  c = document.createElement('canvas'); c.width = im.width; c.height = im.height;
  const g = c.getContext('2d');
  g.filter = { bright: 'none', glow: 'brightness(.92) saturate(.95)', flicker: 'brightness(.62) saturate(.7)', ember: 'brightness(.34) saturate(.35)' }[kind];
  g.drawImage(im, 0, 0);
  variants.set(kind, c);
  return c;
}

export function drawLantern(g, x, y, h, state, t, { seed = 0, owned = false, hot = false, alpha = 1 } = {}) {
  const im = image('lantern');
  if (!im) return;
  const w = h * im.width / im.height;
  const sway = state === 'flicker' ? Math.sin(t * 2.4 + seed) * 0.07 : state === 'ember' ? 0 : Math.sin(t * 0.9 + seed) * 0.015;
  const f = state === 'flicker' ? flick(t * 2.2, seed, 0.75) : state === 'ember' ? 0.5 + 0.5 * Math.sin(t * 1.3 + seed) : flick(t, seed, 0.12);
  const cy = y + h * 0.56; // the flame sits a little below the middle
  const pa = g.globalAlpha; g.globalAlpha = alpha;
  if (state === 'bright') { glow(g, x, cy, h * 2.6, 0.5 * f * alpha); glow(g, x, cy, h * 1.1, 0.75 * f * alpha, GOLD); }
  else if (state === 'glow') { glow(g, x, cy, h * 1.9, 0.38 * f * alpha); glow(g, x, cy, h * 0.9, 0.55 * f * alpha, GOLD); }
  else if (state === 'flicker') { glow(g, x, cy, h * 1.3, 0.34 * f * alpha); }
  else { glow(g, x, cy + h * 0.08, h * 0.5, 0.5 * f * alpha, EMBER); }
  g.save();
  g.translate(x, y); g.rotate(sway);
  g.drawImage(lanternVariant(state) || im, -w / 2, 0, w, h);
  if (state === 'flicker') { // the flame itself comes and goes
    g.globalCompositeOperation = 'lighter'; g.globalAlpha = alpha * f * 0.9;
    g.drawImage(im, -w / 2, 0, w, h);
  }
  g.restore();
  g.globalAlpha = pa;
  if (owned) { // a thin gold ring: this one is yours for good
    g.strokeStyle = `rgba(255,222,150,${0.55 + 0.25 * Math.sin(t * 1.5 + seed)})`; g.lineWidth = Math.max(2, h * 0.035);
    g.beginPath(); g.ellipse(x, y + h * 1.02, w * 0.62, h * 0.09, 0, 0, 6.28); g.stroke();
  }
  if (hot) { g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 3; g.beginPath(); g.ellipse(x, cy, w * 0.8, h * 0.62, 0, 0, 6.28); g.stroke(); }
}

export function vignette(g, a = 0.5) {
  const grd = g.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, H * 0.95);
  grd.addColorStop(0, 'rgba(3,4,13,0)'); grd.addColorStop(1, `rgba(3,4,13,${a})`);
  g.fillStyle = grd; g.fillRect(0, 0, W, H);
}

// ---------- a dark room that lanterns really light ----------
// A veil of night over the painting, with a soft hole cut wherever a light burns. As lanterns come back,
// the room itself gets brighter and warmer: the reward for a relight is seeing more of your own house.
let darkCv = null;
export function darkness(g, lights, depth = 0.5) {
  if (!darkCv) { darkCv = document.createElement('canvas'); darkCv.width = W / 4; darkCv.height = H / 4; }
  const d = darkCv.getContext('2d');
  d.globalCompositeOperation = 'source-over';
  d.clearRect(0, 0, darkCv.width, darkCv.height);
  d.fillStyle = `rgba(5,6,26,${depth})`;
  d.fillRect(0, 0, darkCv.width, darkCv.height);
  d.globalCompositeOperation = 'destination-out';
  for (const l of lights) {
    if (l.power <= 0.02) continue;
    const r = (l.r || 300) / 4, x = l.x / 4, y = l.y / 4;
    const grd = d.createRadialGradient(x, y, 0, x, y, r);
    grd.addColorStop(0, `rgba(0,0,0,${Math.min(1, l.power)})`);
    grd.addColorStop(0.5, `rgba(0,0,0,${Math.min(1, l.power) * 0.55})`);
    grd.addColorStop(1, 'rgba(0,0,0,0)');
    d.fillStyle = grd;
    d.fillRect(x - r, y - r, r * 2, r * 2);
  }
  g.drawImage(darkCv, 0, 0, W, H);
}
