// Into the Dim: Tomas's map of the valley beyond the gate (LEARNING-DESIGN.md, section 10).
// The valley is dark except where the kid has been. Each open road shows its next stop and what kind of stop it is.
// Walking to a stop plays it as a short painted scene (content/trails.mjs writes the script, the film player runs it),
// and the map comes back with what happened: the stop lit, a spark gone, or a lamp-post burning and the Dim pushed back.

import { W, H, go, paint, el } from '../core/stage.mjs';
import { glow, flick, darkness, drawLantern, Moths, Sparks, vignette, AMBER, GOLD } from '../fx/light.mjs';
import { save, param } from '../core/save.mjs';
import { talk } from '../core/talk.mjs';
import { sfx } from '../core/audio.mjs';
import { setLive } from '../core/robot.mjs';
import { TRAILS, KINDS, GATE, TOWER, stopScript } from '../content/trails.mjs';
import { dimState, progress, isLit, isOpen, walk, sparks, pickIdea, settle, choose, FULL } from '../mind/dim.mjs';
import { tendedToday } from '../mind/nights.mjs';

const ASKS = ['dark', 'stream', 'gate', 'camp'];
let jumped = false;
const PALE = '196,208,255';

// the little signs cut into each waymarker
function glyph(g, k) {
  g.beginPath();
  if (k === 'dark') { for (const [x, y] of [[-7, 5], [0, 0], [7, -5]]) { g.moveTo(x + 2.4, y); g.arc(x, y, 2.4, 0, 6.3); } g.fill(); return; }
  if (k === 'stream') { for (const y of [-4, 4]) { g.moveTo(-9, y); g.bezierCurveTo(-5, y - 5, -2, y + 5, 2, y); g.bezierCurveTo(5, y - 4, 7, y + 2, 9, y - 1); } }
  else if (k === 'gate') { g.moveTo(-8, 8); g.lineTo(-8, -1); g.arc(0, -1, 8, Math.PI, 0); g.lineTo(8, 8); g.moveTo(0, -9); g.lineTo(0, 8); g.moveTo(-4, -6); g.lineTo(-4, 8); g.moveTo(4, -6); g.lineTo(4, 8); }
  else if (k === 'camp') { g.moveTo(-9, 8); g.lineTo(0, -8); g.lineTo(9, 8); g.closePath(); g.moveTo(0, 8); g.lineTo(0, 1); }
  else if (k === 'find') { g.rect(-6, -8, 12, 16); g.moveTo(-3, -3); g.lineTo(3, -3); g.moveTo(-3, 1); g.lineTo(3, 1); g.moveTo(-3, 5); g.lineTo(1, 5); }
  g.stroke();
}

export function dim({ back = null } = {}) {
  const moths = new Moths(7), fx = new Sparks();
  const D = dimState();
  let root, busy = false, clock = 0;
  let token = { x: GATE[0], y: GATE[1] }, reveal = null, flash = null;

  const start = (t) => t.from || GATE;
  const here = () => { const t = TRAILS.find((x) => x.id === D.cur); if (!t) return GATE; const p = progress(t.id), w = walk(t); return p.lit ? t.post.at : p.at === 0 ? start(t) : w[p.at - 1].at; };

  // the stops a kid can walk to now: the next step of every open, unlit road
  function choices() {
    const out = [];
    for (const t of TRAILS) {
      if (!isOpen(t) || isLit(t.id)) continue;
      const p = progress(t.id), of = t.steps.length + 1;
      if (p.at >= t.steps.length) out.push({ t, i: p.at, step: { k: 'post', at: t.post.at }, of });
      else if (t.steps[p.at].fork) t.steps[p.at].fork.forEach((s, w) => out.push({ t, i: p.at, step: s, which: w, of }));
      else out.push({ t, i: p.at, step: t.steps[p.at], of });
    }
    return out;
  }

  function build() {
    root.innerHTML = '';
    const sp = sparks(), list = choices(), cur = TRAILS.find((x) => x.id === D.cur && !isLit(x.id));
    const sub = cur ? `${cur.name} · ${progress(cur.id).at} of ${cur.steps.length + 1} stops walked` : 'Beyond the town gate';
    root.appendChild(el('div', { class: 'bar' },
      el('div', { class: 'where', html: `Into the Dim<small>${sub}</small>` }),
      el('div', { class: 'pill sparks', title: 'Sparks in your lantern' }, ...Array.from({ length: FULL }, (_, k) => el('i', { class: k < sp ? 'on' : '' })), el('span', { text: sp === 1 ? '1 spark' : `${sp} sparks` })),
      tendedToday() ? el('button', { class: 'ghost', text: 'Lamps down', onclick: async () => { if (busy) return; const m = await import('./night.mjs'); go(() => m.night()); } }) : null,
      el('button', { class: 'ghost', text: 'Back to town', onclick: async () => { if (busy) return; const m = await import('./town.mjs'); go(() => m.town()); } })));

    if (!list.length) {
      note('Every road you can reach is lit.', 'The old tower is still in the Dim, and no road goes to it yet. New roads open as the Company learns.', [['Back to town', toTown]]);
      return;
    }
    if (sp <= 0) {
      note('Your lantern is out of sparks.', 'The trail keeps your place. A spark comes back each time you bring home a light that was truly dim, and all three come back tomorrow evening.', [['Go home', toHouse], ['Look at the map', () => root.querySelector('.dimnote')?.remove(), false]]);
      return;
    }
    // each name tag takes the side of its stone where it covers the fewest other stones and tags
    const order = list.slice().sort((a, b) => a.step.at[0] - b.step.at[0]);
    const spots = [], taken = [];
    const hit = (A, B) => A[0] < B[2] && B[0] < A[2] && A[1] < B[3] && B[1] < A[3];
    const stones = order.map((c) => { const [x, y] = c.step.at, r = c.step.k === 'post' ? 46 : 30; return [x - r, y - r, x + r, y + r]; });
    const marks = TRAILS.filter((t) => isOpen(t)).flatMap((t) => t.steps.flatMap((q) => q.fork || [q]).map((q) => [q.at[0] - 22, q.at[1] - 22, q.at[0] + 22, q.at[1] + 22]));
    order.forEach((c, n) => {
      const K = KINDS[c.step.k], [x, y0] = c.step.at, r = c.step.k === 'post' ? 46 : 34, y = y0 - (c.step.k === 'post' ? 30 : 0);
      const first = c.i === 0 && !c.t.steps[0].fork;
      const head = `${first ? `${c.t.name}: ` : ''}${K.name}`, sub = first ? `${c.of} stops, ending at ${c.t.place}` : K.sub;
      const w = Math.max(head.length * 11.5, sub.length * 8.6) + 44, h = 66, g = 8;
      // above and below can also slide sideways, so a tag can step off a stone it would cover
      const sl = w / 2 - 44, up = [x - w / 2, y - r - g - h, x + w / 2, y - r - g], dn = [x - w / 2, y + r + g, x + w / 2, y + r + g + h];
      const move = (R, dx) => [R[0] + dx, R[1], R[2] + dx, R[3]];
      const tries = [['', 0, up], ['below', 0, dn], ['rt', 0, [x + r + g, y - h / 2, x + r + g + w, y + h / 2]], ['lt', 0, [x - r - g - w, y - h / 2, x - r - g, y + h / 2]],
        ['', sl, move(up, sl)], ['', -sl, move(up, -sl)], ['below', sl, move(dn, sl)], ['below', -sl, move(dn, -sl)]];
      let best = tries[0], low = 1e9;
      tries.forEach((T, k) => {
        const R = T[2];
        let cost = k * 0.5 + (R[0] < 10 || R[2] > W - 10 || R[1] < 96 || R[3] > H - 10 ? 40 : 0);
        stones.forEach((q, j) => { if (j !== n && hit(R, q)) cost += 12; });
        taken.forEach((q) => { if (hit(R, q)) cost += 20; });
        marks.forEach((q) => { if (hit(R, q)) cost += 3; });
        if (hit(R, [token.x - 58, token.y - 92, token.x - 2, token.y - 6])) cost += 6;
        if (cost < low) { low = cost; best = T; }
      });
      taken.push(best[2]);
      const b = el('button', { class: 'spot show dimspot' + (best[0] ? ' ' + best[0] : ''), 'aria-label': `${c.t.name}: ${K.name}`, style: { left: x - r + 'px', top: y - r + 'px', width: r * 2 + 'px', height: r * 2 + 'px' }, onclick: () => walkTo(c) },
        el('span', { class: 'tag', style: best[1] ? { marginLeft: best[1] + 'px' } : {}, html: `${head}<small>${sub}</small>` }));
      root.appendChild(b); spots.push(b);
    });
    setLive(() => spots[0]?.click());
  }

  function note(title, text, actions) {
    const btns = actions.map(([label, fn, primary]) => el('button', { class: primary === false ? 'ghost' : 'btn small', text: label, onclick: fn }));
    root.appendChild(el('div', { class: 'dimnote' }, el('h3', { text: title }), el('p', { text }), el('div', { class: 'row' }, ...btns)));
    setLive(() => btns[0].click());
  }
  async function toTown() { const m = await import('./town.mjs'); go(() => m.town()); }
  async function toHouse() { const m = await import('./house.mjs'); go(() => m.house()); }

  async function walkTo(c) {
    if (busy) return;
    busy = true; root.querySelectorAll('.dimspot').forEach((b) => b.remove());
    if (c.which != null) choose(c.t.id, c.i, c.which);
    if (D.cur !== c.t.id) { D.cur = c.t.id; const h = here(); token.x = h[0]; token.y = h[1]; save(); }
    sfx.page();
    const [x, y] = c.step.at, x0 = token.x, y0 = token.y, dur = Math.max(0.7, Math.hypot(x - x0, y - y0) / 150);
    await new Promise((res) => { const t0 = clock; token.walk = (now) => { const u = Math.min(1, (now - t0) / dur), e = u * u * (3 - 2 * u); token.x = x0 + (x - x0) * e; token.y = y0 + (y - y0) * e; if (Math.random() < 0.3) fx.burst(token.x, token.y - 40, 1, GOLD); if (u >= 1) { token.walk = null; res(); } }; });
    const k = c.step.k, idea = ASKS.includes(k) ? pickIdea(c.t.id, k) : null;
    const text = stopScript(c.t, c.step, { sparks: sparks(), idea, n: c.i + 1, of: c.of });
    const { lesson } = await import('../film/lesson.mjs');
    go(() => lesson('dim', { text, plain: true,
      onDone: (v) => { const ok = idea ? !!v.ok : undefined; const r = settle(c.t.id, c.i, c.step, idea, { ok }); go(() => dim({ back: { trail: c.t.id, k, at: c.step.at, ok, ...r } })); },
      onLeave: () => go(() => dim()) }));
  }

  // what the map shows when the kid comes back from a stop
  async function arrive() {
    if (!D.met) {
      busy = true;
      await talk('tomas', ['I never walk a road I haven\'t drawn. So I drew these, and now somebody has to walk them. You.',
        'Every road ends at a dark lamp-post. Light the post, and the Dim falls back for good.',
        'Each stop on my map shows what it is before you walk to it. Nothing out there is a surprise, except the parts I got wrong.',
        { text: 'Your lantern holds three sparks. A miss costs one. At none you walk home, and the trail keeps your place.', law: true },
        'All three sparks come back every evening. One comes back sooner, each time you bring home a light that was truly dim.']);
      D.met = true; save(); busy = false;
    }
    if (back) {
      const [x, y] = back.at;
      if (back.litNow) {
        busy = true; reveal = { id: back.trail, t0: clock }; sfx.owned?.(); fx.burst(x, y - 40, 90, GOLD);
        await new Promise((r) => setTimeout(r, 3200));
        const t = TRAILS.find((q) => q.id === back.trail);
        await talk('tomas', [t.tomas || `${t.name}. I'll ink it in.`, t.post.opens]);
        busy = false;
      } else if (back.lost) { flash = { t0: clock }; sfx.dim?.(); }
      else if (back.ok || back.k === 'find') { fx.burst(x, y, 34, GOLD); sfx.relight?.(); }
    }
    build();
  }

  const dots = (g, a, b, color, alpha, r = 2.3, gap = 13) => {
    const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / gap));
    g.fillStyle = `rgba(${color},${alpha})`;
    for (let k = 1; k < n; k++) { const u = k / n; g.beginPath(); g.arc(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, r, 0, 6.3); g.fill(); }
  };
  function marker(g, x, y, k, st, t) {
    if (k === 'post') { drawLantern(g, x, y - 62, 58, st === 'lit' ? 'bright' : 'ember', t, { seed: x }); return; }
    const done = st === 'done' || st === 'lit', next = st === 'next';
    if (done) glow(g, x, y, 46, 0.5, AMBER);
    if (next) { const p = 0.5 + 0.5 * Math.sin(t * 3); g.strokeStyle = `rgba(255,228,160,${0.35 + 0.5 * p})`; g.lineWidth = 3; g.beginPath(); g.arc(x, y, 25 + p * 5, 0, 6.3); g.stroke(); }
    g.beginPath(); g.arc(x, y, 18, 0, 6.3);
    g.fillStyle = done ? 'rgba(255,214,130,.95)' : 'rgba(14,18,46,.9)'; g.fill();
    g.lineWidth = 2; g.strokeStyle = done ? 'rgba(120,74,20,.9)' : `rgba(${PALE},${next ? 0.95 : 0.5})`; g.stroke();
    g.save(); g.translate(x, y); g.lineWidth = 2; g.lineCap = 'round'; g.lineJoin = 'round';
    g.strokeStyle = g.fillStyle = done ? 'rgba(90,52,10,.95)' : `rgba(${PALE},${next ? 1 : 0.6})`;
    glyph(g, k); g.restore();
  }

  return {
    needs: ['dim-map', 'lantern', 'tomas', 'mitten', 'trail', 'dim-stream', 'dim-gate', 'dim-camp', 'dim-find', 'pim', 'pim-ask', 'pim-joy', 'pim-oops', 'pim-fly', ...TRAILS.map((t) => t.post.scene)],
    enter(r) {
      root = r;
      // for looking at one stop: ?to=dim&stop=mill.2.0 walks straight to step 2 of the mill road (fork way 0)
      const jump = !back && param('stop') && !jumped ? param('stop').split('.') : null;
      if (jump) {
        jumped = true; D.met = true; const tr = TRAILS.find((q) => q.id === jump[0]), p = progress(tr.id);
        TRAILS.forEach((q) => { if (tr.needs.includes(q.id)) progress(q.id).lit = progress(q.id).lit || 1; });
        p.at = Number(jump[1]) || 0; p.lit = 0; D.cur = tr.id;
        const c = choices().find((q) => q.t === tr && (q.which == null || q.which === (Number(jump[2]) || 0)));
        const h = here(); token.x = h[0]; token.y = h[1]; build(); if (c) walkTo(c); return;
      }
      const h = back?.at && !back.litNow ? back.at : here(); token.x = h[0]; token.y = h[1]; arrive();
    },
    update(dt) { clock += dt; token.walk?.(clock); },
    draw(g, t) {
      paint(g, 'dim-map', t, 3);
      // where there is light: the town, and everywhere the kid has walked
      const lights = [{ x: 170, y: 690, r: 520, power: 1 }, { x: GATE[0], y: GATE[1] - 30, r: 300, power: 1 }];
      const rv = reveal ? Math.min(1, (clock - reveal.t0) / 2.8) : 1;
      for (const tr of TRAILS) {
        const p = progress(tr.id), w = walk(tr), grow = reveal?.id === tr.id ? rv * rv * (3 - 2 * rv) : 1;
        if (p.lit) { lights.push({ x: start(tr)[0], y: start(tr)[1], r: 190, power: 1 }); for (const s of w) lights.push({ x: s.at[0], y: s.at[1], r: (s.k === 'post' ? 430 : 230) * (0.45 + 0.55 * grow), power: 1 }); }
        else for (let i = 0; i < p.at; i++) lights.push({ x: w[i].at[0], y: w[i].at[1], r: 150, power: 0.85 });
      }
      lights.push({ x: token.x, y: token.y - 30, r: 210 * flick(t, 2, 0.06), power: 1 });
      darkness(g, lights, 0.64);
      for (const tr of TRAILS) {
        const open = isOpen(tr), p = progress(tr.id);
        if (!open) continue;
        const w = walk(tr), n = tr.steps.length;
        // at a fork the kid hasn't reached, both ways are on the map
        const ways = (i) => (i < 0 ? [{ at: start(tr) }] : i >= n ? [{ at: tr.post.at }] : tr.steps[i].fork && !(p.lit || i < p.at) && p.picks[i] == null ? tr.steps[i].fork : [w[i]]);
        // the road: gold where it has been walked, pale ahead
        for (let i = 0; i <= n; i++) {
          const walked = p.lit || i < p.at;
          for (const a of ways(i - 1)) for (const b of ways(i)) dots(g, a.at, b.at, walked ? GOLD : PALE, walked ? 0.9 : 0.4);
        }
        for (let i = 0; i < n; i++) {
          const st = p.lit ? 'lit' : i < p.at ? 'done' : i === p.at ? 'next' : 'far';
          for (const o of ways(i)) marker(g, o.at[0], o.at[1], o.k, st, t);
        }
        const pa = tr.post.at;
        if (p.lit) { const f = flick(t, pa[0], 0.1); glow(g, pa[0], pa[1] - 30, 260, 0.34 * f, AMBER); glow(g, pa[0], pa[1] - 30, 90, 0.7 * f, GOLD); }
        marker(g, pa[0], pa[1], 'post', p.lit ? 'lit' : 'far', t);
        g.font = '600 19px Fraunces, Georgia, serif'; g.textAlign = 'center'; g.fillStyle = p.lit ? 'rgba(255,231,179,.95)' : `rgba(${PALE},.7)`;
        g.shadowColor = 'rgba(3,4,13,.9)'; g.shadowBlur = 8; g.fillText(tr.place, pa[0], pa[1] - 74); g.shadowBlur = 0;
      }
      // the tower nobody can reach yet
      g.font = 'italic 17px Fraunces, Georgia, serif'; g.textAlign = 'center'; g.fillStyle = `rgba(${PALE},.45)`; g.fillText('the old tower', TOWER[0], TOWER[1] + 46);
      // the kid's own lantern, standing on the map where they are
      const bob = Math.sin(t * 1.6) * 3;
      drawLantern(g, token.x - 30, token.y - 80 + bob, 62, 'bright', t, { seed: 4 });   // held a little to one side, so it never hides the next stone
      if (flash) { const u = (clock - flash.t0) / 1.4; if (u < 1) glow(g, token.x, token.y - 50, 120 * (1 + u), 0.5 * (1 - u), '255,96,48'); else flash = null; }
      moths.draw(g, t, 0.016, [{ x: token.x, y: token.y - 50, power: 1 }]);
      fx.draw(g, 0.016);
      vignette(g, 0.4);
    },
  };
}
