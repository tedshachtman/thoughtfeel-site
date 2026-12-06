// Why moths circle a lamp. A moth steers so the brightest light stays at its back. Under the moon, which is
// far away, that keeps it flying straight and level. Beside a lamp, which is close, the same rule turns it
// round and round. The moth here really follows that rule, so the kid can switch the lamp and watch.

import { image } from '../../core/stage.mjs';
import { glow, flick, AMBER, GOLD, MOON } from '../film.mjs';
import { sfx } from '../../core/audio.mjs';
import { el } from '../../core/stage.mjs';
import { setLive } from '../../core/robot.mjs';

const LAMP = { x: 1212, y: 648 }, MOONAT = { x: 300, y: 170 };

function make(L) {
  const film = L.film;
  const S = { moon: 0, lamp: 0, lampOn: false, moth: null, trail: [], beam: 0, t: 0 };
  const newMoth = () => ({ x: -60, y: 400, a: 0, v: 150, turn: 0, flap: 0 });

  function update(dt) {
    S.t += dt;
    const m = S.moth; if (!m) return;
    let want;
    if (S.lampOn) {
      // keep the lamp at its back: fly across the line to the lamp, and it becomes a circle
      const dx = LAMP.x - m.x, dy = LAMP.y - m.y, d = Math.hypot(dx, dy), to = Math.atan2(dy, dx);
      const r = 150 + 26 * Math.sin(S.t * 1.3);
      want = to - Math.PI / 2 + Math.max(-0.9, Math.min(0.9, (d - r) / 140));
      m.v += ((d > 420 ? 330 : 240) - m.v) * dt * 2;
    } else {
      // the moon is far away: its light comes from the same side wherever the moth is, so the path is straight
      want = 0.05 * Math.sin(S.t * 0.9) + (m.y < 330 ? 0.25 : m.y > 470 ? -0.25 : 0);
      m.v += (170 - m.v) * dt * 2;
      if (m.x > 1700) { m.x = -80; m.y = 380 + Math.random() * 60; S.trail = []; }
    }
    let da = want - m.a; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI;
    m.a += da * Math.min(1, dt * (S.lampOn ? 3.2 : 2));
    m.x += Math.cos(m.a) * m.v * dt; m.y += Math.sin(m.a) * m.v * dt;
    m.flap += dt * 30;
    if (!S.trail.length || Math.hypot(m.x - S.trail[S.trail.length - 1].x, m.y - S.trail[S.trail.length - 1].y) > 16) S.trail.push({ x: m.x, y: m.y, t: S.t });
    while (S.trail.length && S.t - S.trail[0].t > 5.5) S.trail.shift();
  }

  function draw(g, t, f, lights) {
    const mo = image('moon');
    if (mo && S.moon > 0.01) {
      const [x, y, z] = f.screen(MOONAT.x, MOONAT.y, 0.6), r = 78 * z;
      glow(g, x, y, r * 4.4, 0.34 * S.moon, MOON); g.globalAlpha = S.moon; g.drawImage(mo, x - r, y - r, r * 2, r * 2); g.globalAlpha = 1;
      lights.push({ x, y, r: 560, power: 0.8 * S.moon, color: MOON, core: 0, veilOnly: true });
    }
    if (S.lamp > 0.01) { const [x, y, z] = f.screen(LAMP.x, LAMP.y, 1), k = S.lamp * flick(t, 4, 0.12); lights.push({ x, y, r: 420 * z, power: k, color: AMBER, core: 0, veilOnly: true }); glow(g, x, y, 330 * z, 0.5 * k, AMBER); glow(g, x, y + 4, 120 * z, 0.75 * k, '255,170,70'); glow(g, x, y + 6, 34 * z, 0.95 * k, GOLD); }
    // the path it has flown, as fading dust: a straight line under the moon, loops at the lamp
    for (const p of S.trail) { const a = 1 - (S.t - p.t) / 5.5; const [x, y] = f.screen(p.x, p.y, 1); glow(g, x, y, 9, 0.5 * a, '236,226,255'); }
    const m = S.moth, im = image('moth-top');
    if (m && im) {
      const [x, y, z] = f.screen(m.x, m.y, 1), h = 92 * z, w = h * im.width / im.height;
      // which light is at its back
      const src = S.lampOn ? f.screen(LAMP.x, LAMP.y, 1) : f.screen(MOONAT.x, MOONAT.y, 0.6);
      if (S.beam > 0.01) { const ang = Math.atan2(src[1] - y, src[0] - x); g.save(); g.translate(x, y); g.rotate(ang); const grd = g.createLinearGradient(0, 0, 150, 0); const c = S.lampOn ? '255,206,120' : '190,205,255'; grd.addColorStop(0, `rgba(${c},${0.55 * S.beam})`); grd.addColorStop(1, `rgba(${c},0)`); g.fillStyle = grd; g.beginPath(); g.moveTo(0, -5); g.lineTo(150, -20); g.lineTo(150, 20); g.lineTo(0, 5); g.fill(); g.restore(); }
      glow(g, x, y, 60 * z, 0.3, S.lampOn ? AMBER : MOON);
      g.save(); g.translate(x, y); g.rotate(m.a + Math.PI / 2); g.scale(0.7 + 0.3 * Math.abs(Math.sin(m.flap)), 1); g.drawImage(im, -w / 2, -h / 2, w, h); g.restore();
    }
  }

  const steps = {
    // the moon comes up and a moth crosses under it, steady
    async moon() { S.moth = newMoth(); L.tw(S, { moon: 1 }, 1.6, 'out'); L.tw(S, { beam: 1 }, 2.2); await L.wait(1.2); },
    // someone lights the lamp
    async lamp() { S.lampOn = true; sfx.kindle?.(); await L.tw(S, { lamp: 1 }, 0.7, 'out'); },
    async lampoff() { S.lampOn = false; S.trail = []; await L.tw(S, { lamp: 0 }, 0.5); },
    // the kid's turn: the lamp is a switch. It ends when they say they've seen it.
    async play() {
      if (L.fast) return;
      const [sx, sy] = film.screen(LAMP.x, LAMP.y, 1);
      let flips = 0;
      const ring = el('button', { class: 'ring', 'aria-label': 'the lamp', style: { left: sx - 62 + 'px', top: sy - 62 + 'px', width: '124px', height: '124px' }, onclick: () => { flips++; S.lampOn ? steps.lampoff() : steps.lamp(); if (flips === 2) more.classList.remove('hide'); } });
      const more = el('button', { class: 'chipbtn go hide', html: '<span>I\'ve seen it</span>' });
      L.root().append(ring);
      L.bar('Your turn. Tap the lamp to switch it off and on. Watch the moth\'s path.');
      await new Promise((res) => { more.onclick = res; const c = L.root().querySelector('.chips'); c.innerHTML = ''; c.append(more); c.classList.remove('hide'); setLive(() => { ring.click(); ring.click(); res(); }); });
      ring.remove(); L.root().querySelector('.chips').classList.add('hide'); L.bar(null);
      if (!S.lampOn) await steps.lamp();
    },
  };
  return { update, draw, steps, state: S };
}

export default { make, crop: [900, 0, 640, 900], lamp: LAMP };
