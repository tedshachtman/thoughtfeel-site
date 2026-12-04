// The film: how a lesson is shown. A lesson is a painted, lit, moving picture that the kid keeps steering.
// One painting is the world plane. Cut-out people and things stand on it and in front of it, a camera moves
// over it, and light is real: a veil of night with a hole wherever something burns. Everything is drawn on
// the canvas each frame; only words and things to tap live in the page on top.

import { W, H, image } from '../core/stage.mjs';
import { glow, flick, darkness, Moths, Sparks, Dim, vignette, AMBER, GOLD, MOON, EMBER } from '../fx/light.mjs';

export const ease = {
  lin: (t) => t,
  io: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  soft: (t) => t * t * (3 - 2 * t),
  out: (t) => 1 - Math.pow(1 - t, 3),
  in: (t) => t * t * t,
  back: (t) => { const c = 1.70158; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); },
  spring: (t) => 1 - Math.cos(t * Math.PI * 3.5) * Math.exp(-t * 5),
};

const lerp = (a, b, k) => a + (b - a) * k;

// One cut-out on the stage. x, y are where its anchor sits on the world plane (the painting's 1600 x 900).
export class Sprite {
  constructor(o = {}) {
    Object.assign(this, { img: null, x: 800, y: 860, ax: 0.5, ay: 1, h: 400, rot: 0, sx: 1, sy: 1, alpha: 1, p: 1, z: 0, flip: false, idle: 'breathe', seed: Math.random() * 9, over: false, lights: [], talking: 0, hidden: false, prev: null, mix: 1, lit: 1, hop: 0, lean: 0 }, o);
  }
}

export class Film {
  constructor() {
    this.cam = { x: 800, y: 450, zoom: 1 };
    this.bg = null; this.bgPrev = null; this.bgMix = 1;
    this.sprites = []; this.lights = []; this.fx = []; this.tweens = [];
    this.dark = 0; this.bars = 0; this.black = 1; this.warm = 0; this.t = 0;
    this.moths = new Moths(0); this.sparks = new Sparks(); this.dim = null;
    this.custom = null;            // a living illustration: { draw(g, t, dt, film) }
    this.hand = null;              // the kid's own lantern, close to the camera
    this.handheld = 1;
  }

  // ---------- time ----------
  // tw(obj, { x: 10 }, seconds, 'io') moves numbers over time and resolves when they arrive
  tw(obj, to, dur = 1, e = 'io') {
    return new Promise((res) => {
      const from = {}; for (const k in to) from[k] = obj[k];
      this.tweens = this.tweens.filter((w) => !(w.obj === obj && Object.keys(to).some((k) => k in w.to)));
      if (dur <= 0) { Object.assign(obj, to); res(); return; }
      this.tweens.push({ obj, from, to, dur, e: ease[e] || ease.io, t: 0, res });
    });
  }
  wait(s) { return new Promise((res) => this.tweens.push({ obj: null, to: {}, from: {}, dur: s, e: ease.lin, t: 0, res })); }
  finishAll() { for (const w of this.tweens) { if (w.obj) Object.assign(w.obj, w.to); w.res(); } this.tweens = []; }

  update(dt) {
    this.t += dt;
    const done = [];
    for (const w of this.tweens) {
      w.t += dt; const k = Math.min(1, w.t / w.dur), e = w.e(k);
      if (w.obj) for (const key in w.to) w.obj[key] = lerp(w.from[key], w.to[key], e);
      if (k >= 1) done.push(w);
    }
    if (done.length) { this.tweens = this.tweens.filter((w) => !done.includes(w)); done.forEach((w) => w.res()); }
    for (const s of this.sprites) { if (s.mix < 1) s.mix = Math.min(1, s.mix + dt / 0.16); if (s.hop > 0) s.hop = Math.max(0, s.hop - dt * 2.4); }
    if (this.bgMix < 1) this.bgMix = Math.min(1, this.bgMix + dt / (this.bgFade || 0.6));
    this.hand?.update(dt, this);
  }

  // ---------- the camera ----------
  view() {
    const z = this.cam.zoom, mx = 800 * (1 - 1 / z), my = 450 * (1 - 1 / z);
    const hx = Math.sin(this.t * 0.31) * 3 + Math.sin(this.t * 0.73) * 1.5, hy = Math.cos(this.t * 0.27) * 2 + Math.sin(this.t * 0.61) * 1.2;
    const ox = Math.max(-mx, Math.min(mx, this.cam.x - 800 + hx * this.handheld / z));
    const oy = Math.max(-my, Math.min(my, this.cam.y - 450 + hy * this.handheld / z));
    return { z, ox, oy };
  }
  // world point -> screen point for a layer of parallax p (1 = the painting's own plane, more = nearer)
  screen(x, y, p = 1) {
    const v = this.view(), zl = 1 + (v.z - 1) * p;
    return [800 + (x - 800 - v.ox * p) * zl, 450 + (y - 450 - v.oy * p) * zl, zl];
  }
  world(sx, sy) { const v = this.view(); return [(sx - 800) / v.z + 800 + v.ox, (sy - 450) / v.z + 450 + v.oy]; }

  // ---------- things on the stage ----------
  add(o) { const s = o instanceof Sprite ? o : new Sprite(o); this.sprites.push(s); return s; }
  remove(s) { this.sprites = this.sprites.filter((x) => x !== s); }
  find(name) { return this.sprites.find((s) => s.name === name); }
  setBg(name, fade = 0) { if (fade > 0 && this.bg) { this.bgPrev = this.bg; this.bgMix = 0; this.bgFade = fade; } else { this.bgPrev = null; this.bgMix = 1; } this.bg = name; }
  pose(s, img) { if (s.img === img) return; s.prev = s.img; s.img = img; s.mix = 0; s.hop = 0.5; }

  // ---------- drawing ----------
  drawBg(g, name, alpha) {
    const im = image(name); if (!im) return;
    const [x0, y0, z] = this.screen(0, 0, 1);
    g.globalAlpha = alpha; g.drawImage(im, x0, y0, W * z, H * z); g.globalAlpha = 1;
  }
  drawSprite(g, s, t, lights) {
    if (s.hidden || s.alpha <= 0.003) return;
    const im = image(s.img); if (!im) return;
    const [sx, sy, zl] = this.screen(s.x, s.y, s.p);
    const h = s.h * zl, w = h * im.width / im.height;
    let by = 0, rot = s.rot, ky = 1, kx = 1;
    if (s.idle === 'breathe') { ky = 1 + 0.007 * Math.sin(t * 1.5 + s.seed); rot += Math.sin(t * 0.7 + s.seed) * 0.004; }
    else if (s.idle === 'hover') { by = Math.sin(t * 2.3 + s.seed) * 9 * zl; rot += Math.sin(t * 1.7 + s.seed) * 0.05; }
    else if (s.idle === 'sway') { rot += Math.sin(t * 1.1 + s.seed) * 0.03; }
    else if (s.idle === 'flap') { kx = 0.72 + 0.28 * Math.abs(Math.sin(t * 17 + s.seed)); }
    if (s.talking) { by -= Math.abs(Math.sin(t * 8.5 + s.seed)) * 5 * zl * s.talking; rot += Math.sin(t * 5.3) * 0.006 * s.talking; }
    // a pose change lands with a small squash and settle
    const hop = s.hop > 0 ? Math.sin((1 - s.hop / 0.5) * Math.PI) : 0;
    ky *= 1 + hop * 0.035; kx *= 1 - hop * 0.02; by -= hop * 10 * zl;
    rot += s.lean;
    g.save();
    g.translate(sx, sy + by); g.rotate(rot); g.scale((s.flip ? -1 : 1) * s.sx * kx, s.sy * ky);
    const draw = (img, a) => { const m = image(img); if (!m || a <= 0) return; const ww = h * m.width / m.height; g.globalAlpha = s.alpha * a; g.drawImage(m, -ww * s.ax, -h * s.ay, ww, h); };
    if (s.mix < 1 && s.prev) { draw(s.prev, 1 - s.mix); draw(s.img, s.mix); } else draw(s.img, 1);
    g.restore(); g.globalAlpha = 1;
    for (const l of s.lights) {
      if (l.power <= 0.01) continue;
      const lx = sx + (s.flip ? -1 : 1) * l.dx * h * s.sx, ly = sy + by + l.dy * h * s.sy;
      lights.push({ x: lx, y: ly, r: l.r * h, power: l.power * s.alpha * flick(t, s.seed + l.dx, l.flick ?? 0.14), color: l.color || AMBER, core: l.core ?? 0.5 });
    }
  }

  draw(g, t) {
    g.fillStyle = '#03040d'; g.fillRect(0, 0, W, H);
    if (this.bgPrev && this.bgMix < 1) { this.drawBg(g, this.bgPrev, 1); this.drawBg(g, this.bg, ease.soft(this.bgMix)); }
    else if (this.bg) this.drawBg(g, this.bg, 1);
    const lights = [];
    for (const l of this.lights) { if (l.power > 0.01) { const [x, y, z] = this.screen(l.x, l.y, l.p || 1); lights.push({ x, y, r: l.r * z, power: l.power * flick(t, l.seed || 0, l.flick ?? 0.1), color: l.color || AMBER, core: l.core ?? 0.4, veilOnly: l.veilOnly }); } }
    this.custom?.under?.(g, t, this, lights);
    const order = this.sprites.slice().sort((a, b) => a.z - b.z);
    for (const s of order) if (!s.over) this.drawSprite(g, s, t, lights);
    this.custom?.draw?.(g, t, this, lights);
    this.dim?.draw(g, t);
    const hl = this.hand?.light(this, t); if (hl) lights.push(hl);
    if (this.dark > 0.01) darkness(g, lights, this.dark);
    // lamplight is warm: it tints what it falls on before it adds brightness
    g.globalCompositeOperation = 'multiply';
    for (const l of lights) { if (l.veilOnly || l.power < 0.05) continue; const k = Math.min(1, l.power), r = l.r * 0.95, gr = g.createRadialGradient(l.x, l.y, 0, l.x, l.y, r); gr.addColorStop(0, `rgb(255,${Math.round(255 - 62 * k)},${Math.round(255 - 135 * k)})`); gr.addColorStop(0.55, `rgb(255,${Math.round(255 - 34 * k)},${Math.round(255 - 80 * k)})`); gr.addColorStop(1, 'rgb(255,255,255)'); g.fillStyle = gr; g.fillRect(l.x - r, l.y - r, r * 2, r * 2); }
    g.globalCompositeOperation = 'source-over';
    for (const l of lights) { if (l.veilOnly) continue; glow(g, l.x, l.y, l.r * 0.9, 0.3 * Math.min(1.3, l.power), l.color); if (l.core) glow(g, l.x, l.y, l.r * 0.22, l.core * Math.min(1, l.power), GOLD); }
    for (const s of order) if (s.over) this.drawSprite(g, s, t, lights);
    this.custom?.over?.(g, t, this, lights);
    this.moths.draw(g, t, 0.016, lights.filter((l) => !l.veilOnly));
    this.hand?.draw(g, t, this);
    this.sparks.draw(g, 0.016);
    if (this.warm > 0.005) { g.globalCompositeOperation = 'lighter'; g.fillStyle = `rgba(255,170,70,${this.warm * 0.16})`; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over'; }
    vignette(g, 0.46);
    if (this.bars > 0.003) { const b = 58 * this.bars; g.fillStyle = '#02030a'; g.fillRect(0, 0, W, b); g.fillRect(0, H - b, W, b); }
    if (this.black > 0.003) { g.fillStyle = `rgba(2,3,10,${Math.min(1, this.black)})`; g.fillRect(0, 0, W, H); }
  }
}

// ---------- the kid's own lantern ----------
// It hangs at the edge of the frame in every shot, close to the camera, the way your own hand is always in
// view. Cold iron at first. What the kid knows lights it, and it lights the scene.
export class HandLantern {
  constructor() { this.up = 0; this.power = 0; this.swing = 0; this.vel = 0; this.lastOx = 0; this.x = 1432; this.flare = 0; this.h = 300; }
  update(dt, film) {
    const v = film.view();
    const push = (v.ox - this.lastOx) * 0.004; this.lastOx = v.ox;
    this.vel += (-this.swing * 9 - this.vel * 1.4) * dt + push;
    this.swing += this.vel * dt * 6;
    if (this.flare > 0) this.flare = Math.max(0, this.flare - dt / 1.8);
  }
  // ringY is where the fist grips the lantern's ring
  pos(t) {
    const y = 1010 - this.up * 560 + Math.sin(t * 0.9) * 5;
    return { x: this.x + (1 - Math.min(1, this.up)) * 120, y, ringY: y };
  }
  light(film, t) {
    if (this.up < 0.05 || this.power < 0.02) return null;
    const p = this.pos(t), h = this.h;
    return { x: p.x + Math.sin(this.swing) * h * 0.6, y: p.ringY + h * 0.6, r: 520 + 420 * this.power + this.flare * 500, power: Math.min(1.25, this.power * (0.9 + this.flare)) * flick(t, 3.3, this.power < 0.5 ? 0.5 : 0.12), color: AMBER, core: 0 };
  }
  draw(g, t, film) {
    if (this.up < 0.02) return;
    const p = this.pos(t), lm = image('lantern'), mt = image('mitten');
    const h = this.h, w = lm ? h * lm.width / lm.height : 0;
    const a = this.swing + Math.sin(t * 1.2) * 0.02;
    // the arm reaches in from the right edge; the picture's own ring (its top sixth) is left out
    const mh = 440, mw = mt ? mh * mt.width / mt.height : 0, cut = 0.185, fist = 0.3, ARM = -1.12;
    const arm = (from, to) => { if (!mt) return; g.save(); g.translate(p.x, p.ringY); g.rotate(ARM + Math.sin(t * 0.9) * 0.008); g.drawImage(mt, 0, mt.height * from, mt.width, mt.height * (to - from), -mw / 2, (from - fist) * mh, mw, mh * (to - from)); g.restore(); };
    arm(cut, 1);
    if (lm) {
      const f = flick(t, 3.3, this.power < 0.5 ? 0.6 : 0.12), cy = h * 0.6;
      g.save(); g.translate(p.x, p.ringY - 14); g.rotate(a);
      if (this.power > 0.02) { glow(g, 0, cy, h * (1.2 + 1.8 * this.power + this.flare * 2), 0.55 * this.power * f + this.flare * 0.5); glow(g, 0, cy, h * 0.7, 0.8 * this.power * f, GOLD); }
      g.filter = 'brightness(.3) saturate(.3)'; g.drawImage(lm, -w / 2, 0, w, h); g.filter = 'none';
      if (this.power > 0.01) { g.globalAlpha = Math.min(1, this.power * 1.1) * (0.75 + 0.25 * f); g.drawImage(lm, -w / 2, 0, w, h); g.globalAlpha = 1; }
      else { glow(g, 0, cy + 10, 26, 0.22 + 0.1 * Math.sin(t * 1.3), '120,150,255'); }
      g.restore();
    }
    arm(cut, 0.43);   // the fist again, over the ring it holds
  }
}

export { glow, flick, AMBER, GOLD, MOON, EMBER, Moths, Sparks, Dim };
