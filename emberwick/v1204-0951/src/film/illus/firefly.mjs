// How a firefly makes light. A meadow at night. One firefly up close, whose tail the kid lights by mixing
// its two chemicals; then the meadow's fireflies, each kind blinking its own pattern, and one in the grass
// answering. The kid finds its kind by its blink.

import { image, el } from '../../core/stage.mjs';
import { glow, flick, AMBER, GOLD } from '../film.mjs';
import { sfx } from '../../core/audio.mjs';
import { setLive } from '../../core/robot.mjs';
import { log } from '../../core/save.mjs';

const GREEN = '205,255,120';
// blink patterns over a 2.6 second cycle: [start, end] windows when the light is on
const PATTERNS = { twice: [[0, 0.16], [0.36, 0.52]], long: [[0, 0.95]], thrice: [[0, 0.12], [0.3, 0.42], [0.6, 0.72]] };
const lit = (pat, t) => { const k = ((t % 2.6) + 2.6) % 2.6; for (const [a, b] of PATTERNS[pat]) { if (k >= a && k <= b) return Math.min(1, (k - a) / 0.05, (b - k) / 0.08 + 0.15); } return 0; };

function make(L) {
  const film = L.film;
  const S = { t: 0, tail: 0, mixed: false, big: 0, heat: 0, callers: 0, swarm: 0, answer: null };
  const swarm = Array.from({ length: 16 }, (_, i) => ({ x: 120 + Math.random() * 1360, y: 330 + Math.random() * 330, s: i * 2.3, pat: ['twice', 'long', 'thrice'][i % 3], o: Math.random() * 2.6 }));
  const callers = [{ x: 560, y: 300, pat: 'twice' }, { x: 860, y: 250, pat: 'long' }, { x: 1150, y: 310, pat: 'thrice' }];
  const grass = { x: 1010, y: 742, pat: 'long' };
  const BIG = { x: 470, y: 560, h: 380 }, TAIL = { x: 316, y: 650 };

  function update(dt) { S.t += dt; }
  function draw(g, t, f, lights) {
    // far fireflies, drifting
    for (const b of swarm) {
      const x = b.x + Math.sin(S.t * 0.4 + b.s) * 40, y = b.y + Math.cos(S.t * 0.33 + b.s * 1.3) * 26;
      const [sx, sy] = f.screen(x, y, 0.9), a = lit(b.pat, S.t + b.o) * S.swarm;
      if (a > 0.02) { glow(g, sx, sy, 34, 0.75 * a, GREEN); glow(g, sx, sy, 9, a, '255,255,220'); }
    }
    // the three flying overhead and the one in the grass
    if (S.callers > 0.01) {
      callers.forEach((c, i) => {
        const x = c.x + Math.sin(S.t * 0.7 + i * 2) * 14, y = c.y + Math.cos(S.t * 0.9 + i) * 10;
        const [sx, sy] = f.screen(x, y, 1), a = lit(c.pat, S.t) * S.callers;
        g.fillStyle = `rgba(20,24,40,${0.8 * S.callers})`; g.beginPath(); g.ellipse(sx, sy - 6, 7, 11, 0.3, 0, 6.28); g.fill();
        glow(g, sx, sy + 6, 70, 0.9 * a, GREEN); glow(g, sx, sy + 6, 16, a, '255,255,225');
        if (a > 0.05) lights.push({ x: sx, y: sy, r: 200, power: 0.5 * a, color: GREEN, core: 0, veilOnly: true });
      });
      const [gx, gy] = f.screen(grass.x, grass.y, 1), a = lit(grass.pat, S.t - 1.3) * S.callers;
      glow(g, gx, gy, 80, 0.95 * a, GREEN); glow(g, gx, gy, 18, a, '255,255,225');
      if (a > 0.05) lights.push({ x: gx, y: gy, r: 240, power: 0.6 * a, color: GREEN, core: 0, veilOnly: true });
    }
    // the one up close
    const im = image('firefly');
    if (im && S.big > 0.01) {
      const [x, y, z] = f.screen(BIG.x, BIG.y, 1), h = BIG.h * z, w = h * im.width / im.height;
      g.globalAlpha = S.big; g.drawImage(im, x - w / 2, y - h / 2 + Math.sin(S.t * 1.1) * 4, w, h); g.globalAlpha = 1;
      const [tx, ty] = f.screen(TAIL.x, TAIL.y, 1);
      const pulse = S.mixed ? 0.75 + 0.25 * Math.sin(S.t * 2.4) : 0;
      const a = S.tail * pulse * S.big;
      if (a > 0.01) { glow(g, tx, ty, 260 * z, 0.75 * a, GREEN); glow(g, tx, ty, 80 * z, a, '255,255,220'); lights.push({ x: tx, y: ty, r: 520, power: 0.9 * a, color: GREEN, core: 0, veilOnly: true }); }
    }
  }

  const steps = {
    async meadow() { await L.tw(S, { swarm: 1 }, 1.5); },
    async closeup() { L.tw(film.cam, { x: 700, y: 520, zoom: 1.25 }, 1.6); await L.tw(S, { big: 1 }, 0.9); },
    // the kid mixes the two chemicals: tap the tail
    async mix() {
      if (!L.fast) { await L.tap(TAIL.x, TAIL.y, 74, 'Tap its tail to mix the two chemicals.'); sfx.kindle?.(); }
      S.mixed = true; await L.tw(S, { tail: 1 }, 0.8, 'out');
    },
    async away() { L.tw(film.cam, { x: 800, y: 450, zoom: 1 }, 1.4); await L.tw(S, { big: 0 }, 0.7); },
    async callers() { await L.tw(S, { callers: 1 }, 1.0); },
    // find the one whose blink matches the one in the grass. A wrong tap gets a plain reason and another go.
    async match(b) {
      if (L.fast) return;
      L.bar('One firefly in the grass is answering. Tap the flyer that blinks the same way.');
      const names = { twice: 'two quick blinks', long: 'one long glow', thrice: 'three quick blinks' };
      for (;;) {
        const pick = L.rings(callers.map((c) => [c.x, c.y]), { r: 66 });
        setLive((ok) => L.ringEls[ok ? 1 : 0].click());
        const { i, clear } = await pick; clear();
        log('answer', { lesson: L.id, beat: 'firefly-match', ok: i === 1 ? 1 : 0, pick: i });
        if (i === 1) { sfx.line?.(); break; }
        sfx.dim?.();
        await L.say(L.mentor, `That one gives ${names[callers[i].pat]}. The one in the grass gives one long glow. Look again.`, { keep: true });
      }
      L.bar(null);
      // its own kind flies down to it
      const c = callers[1]; await Promise.all([L.tw(c, { x: grass.x - 40, y: grass.y - 46 }, 1.6, 'io')]);
    },
  };
  return { update, draw, steps, state: S };
}

export default { make, crop: [480, 0, 640, 900] };
