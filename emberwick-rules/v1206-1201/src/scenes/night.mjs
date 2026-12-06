// Night's end (LEARNING-DESIGN.md, section 15b). The valley from the hill: one window for every light the kid
// is holding, tonight's new ones coming on last. Then tonight's notch on their pole, and three true things
// that will be there tomorrow. It is also the game saying "that's the night", which a good game should.

import { W, H, go, paint, el, wait } from '../core/stage.mjs';
import { glow, flick, Stars, Sparks, vignette, AMBER, GOLD } from '../fx/light.mjs';
import { state, save, now } from '../core/save.mjs';
import { dayOf } from '../mind/scheduler.mjs';
import { sfx } from '../core/audio.mjs';
import { setLive } from '../core/robot.mjs';
import { recap, nights, tendedToday, newPages, nextPage, tomorrow, dinner } from '../mind/nights.mjs';
import { tonight, lastEpisode } from '../mind/play.mjs';
import { showPage } from '../parts/paper.mjs';
import { RULES } from '../core/pack.mjs';

// windows in the painting, from the middle of town outward: [x, y]
const WIN = [[1045, 585], [1020, 586], [850, 518], [915, 567], [775, 520], [700, 528], [665, 528], [735, 478], [715, 470], [940, 560], [815, 563], [845, 590], [880, 512], [836, 446], [868, 438], [1125, 480], [1150, 470], [1175, 476], [1200, 468], [1215, 505], [1245, 510], [1240, 470], [1185, 520], [1290, 470], [1320, 480], [1150, 520], [1262, 540], [1060, 438], [750, 472], [760, 538], [702, 575], [590, 497], [605, 470], [1100, 560], [963, 440], [912, 440], [940, 400], [682, 512], [745, 590], [640, 470]];
const POLE = { x0: 170, x1: 1430, y: 742 };

export function night() {
  const S = state(), R = recap(), sparks = new Sparks();
  const stars = new Stars([[914, 52, 1.1], [654, 118, 1], [1208, 122, 1], [420, 60, 0.8], [1090, 40, 0.8], [780, 86, 0.7], [1450, 150, 0.8]]);
  const have = Math.min(WIN.length, R.bright), old = Math.max(0, have - R.fresh);
  const win = WIN.map(() => 0);                    // how lit each window is, 0 to 1
  const n = nights(), cutNow = tendedToday() && S.notched !== dayOf(now());
  const pole = { up: 0, shown: cutNow ? n - 1 : n, cut: 0 };
  let root, dark = 0, clock = 0, gone = false;
  const tw = (obj, key, to, dur) => new Promise((res) => { const from = obj[key], t0 = performance.now(); const step = () => { if (gone) return res(); const k = Math.min(1, (performance.now() - t0) / (dur * 1000)); obj[key] = from + (to - from) * (1 - Math.pow(1 - k, 3)); k < 1 ? requestAnimationFrame(step) : res(); }; step(); });
  const notchX = (i, count) => { const first = Math.max(0, count - 54), k = i - first; return POLE.x0 + 150 + k * 19 + Math.floor(k / 5) * 9; };

  const next = (label, cls = 'btn') => new Promise((res) => {
    const b = el('button', { class: cls + ' nightgo', text: label, onclick: () => { b.remove(); sfx.tap(); res(); } });
    root.appendChild(b); setLive(() => b.click()); setTimeout(() => b.focus({ preventScroll: true }), 60);
  });

  async function run() {
    await wait(700);
    // the lights the kid already holds come on across the town
    for (let i = 0; i < old; i++) { tw(win, i, 1, 0.9); if (i % 4 === 0) sfx.tap(); await wait(55); }
    await wait(400);
    const left = el('div', { class: 'nightcard left' }, el('h3', { text: 'Tonight' }));
    root.appendChild(left);
    for (const ln of R.lines) {
      left.appendChild(el('p', { class: 'ln' }, ln.k ? el('b', { text: String(ln.k) }) : null, el('span', { text: ln.k ? ln.text.replace(/^\d+\s/, '') : ln.text })));
      if (ln.fresh) for (let i = old; i < have; i++) { await wait(380); tw(win, i, 1, 0.8); sfx.kindle(); sparks.burst(WIN[i][0], WIN[i][1], 26, GOLD); }
      await wait(520);
    }
    left.appendChild(el('p', { class: 'sum', text: R.all ? `${R.bright} of your ${R.all} lights are burning over the valley.` : 'Your first light will show from up here.' }));
    if (R.hard) { await wait(500); left.appendChild(el('p', { class: 'hard' }, el('small', { text: 'The hardest thing you did' }), el('span', { text: R.hard }))); }
    await wait(300);
    await next(cutNow ? 'Cut tonight\'s notch' : 'Look at your pole');

    // the pole: a notch for every night, and tonight's is cut now
    const tag = el('div', { class: 'poletag' }); root.appendChild(tag);
    await tw(pole, 'up', 1, 0.8);
    if (cutNow) {
      await wait(350); pole.shown = n; sfx.kindle(); sparks.burst(notchX(n - 1, n), POLE.y - 6, 30, GOLD); await tw(pole, 'cut', 1, 0.5);
      S.notched = dayOf(now()); save();
    }
    const np = nextPage(), fresh = newPages();
    tag.append(el('b', { text: n ? `Night ${n} on your pole` : 'Your pole has no notches yet' }),
      el('span', { text: !n ? 'The first one is cut the night you bring back a light.' : fresh.length ? `A page of the Company's book has opened: "${fresh[0].title}".` : np ? `${np.n - n === 1 ? 'One more night' : `${np.n - n} more nights`} and a page of the Company's book opens. Notches never come off.` : 'Notches never come off.' }));
    await wait(900);

    // tomorrow: three true things that wait
    const right = el('div', { class: 'nightcard right' }, el('h3', { text: 'Waiting for you tomorrow' }));
    root.appendChild(right);
    for (const t of tomorrow({ ep: tonight(), last: lastEpisode() })) { right.appendChild(el('p', { class: 'tm' }, el('b', { text: t.title }), el('span', { text: t.text }))); sfx.tap(); await wait(450); }
    right.appendChild(el('p', { class: 'keep', text: 'None of it goes away. It waits as long as you need.' }));
    const din = dinner(); if (din) { await wait(500); right.appendChild(el('p', { class: 'hard dinner' }, el('small', { text: 'To tell at dinner' }), el('span', { text: din.text }))); sfx.tap(); }

    while (true) {
      const foot = el('div', { class: 'nightfoot' });
      const pick = await new Promise((res) => {
        const mk = (id, label, cls) => el('button', { class: cls, text: label, onclick: () => res(id) });
        const pages = newPages();
        if (pages.length) foot.appendChild(mk('page', 'Read the new page', 'btn'));
        foot.append(mk('down', 'Lamps down', pages.length ? 'ghost' : 'btn'), mk('stay', 'Stay up a while', 'ghost'));
        root.appendChild(foot); setLive(() => foot.querySelector('button').click());
        setTimeout(() => foot.querySelector('button')?.focus({ preventScroll: true }), 60);
      });
      foot.remove(); sfx.tap();
      if (pick === 'page') { await showPage(root, newPages()[0]); continue; }
      if (pick === 'stay') { const { house } = await import('./house.mjs'); go(() => house({ quiet: true })); return; }
      break;
    }
    // lamps down
    root.querySelectorAll('.nightcard, .poletag').forEach((x) => x.classList.add('out'));
    tw(pole, 'up', 0, 0.8); await tw({ get v() { return dark; }, set v(x) { dark = x; } }, 'v', 0.62, 1.6);
    root.appendChild(el('div', { class: 'nightlast', text: 'Lights set while you sleep.' }));
    await wait(3400);
    if (RULES) { const { house } = await import('./house.mjs'); go(() => house({ quiet: true })); return; }   // Ted's rules copy has no town
    const { town } = await import('./town.mjs'); go(() => town({ title: true }));
  }

  return {
    needs: ['valley-wide'],
    enter(r) { root = r; run(); },
    leave() { gone = true; },
    draw(g, t) {
      clock = t;
      paint(g, 'valley-wide', t, 4);
      g.fillStyle = 'rgba(4,6,22,.28)'; g.fillRect(0, 0, W, H);
      stars.draw(g, t);
      // the windows that are painted lit stay lit; the kid's lights are the rest
      let warm = 0;
      WIN.forEach(([x, y], i) => {
        const a = win[i]; if (a < 0.02) return; warm += a;
        const f = flick(t * 0.7, i * 1.3, 0.16);
        glow(g, x, y, 52, 0.3 * a * f, AMBER); glow(g, x, y, 13, 0.8 * a, GOLD);
        g.fillStyle = `rgba(255,206,120,${0.95 * a})`; g.fillRect(x - 3, y - 4.5, 6, 9);
        g.fillStyle = `rgba(110,60,16,${0.75 * a})`; g.fillRect(x - 0.5, y - 4.5, 1, 9); g.fillRect(x - 3, y - 0.5, 6, 1);
      });
      // the more windows, the warmer the town lies in the dark
      if (warm > 0.5) glow(g, 930, 520, 520, Math.min(0.22, warm * 0.008), AMBER);
      sparks.draw(g, 0.016);
      // the pole, laid across the wall at the bottom of the hill
      if (pole.up > 0.01) {
        const y = POLE.y + (1 - pole.up) * 260, { x0, x1 } = POLE;
        g.save(); g.globalAlpha = Math.min(1, pole.up * 1.4);
        g.fillStyle = 'rgba(2,3,12,.45)'; g.beginPath(); g.roundRect(x0 + 6, y + 10, x1 - x0, 26, 13); g.fill();
        const gr = g.createLinearGradient(0, y - 15, 0, y + 15); gr.addColorStop(0, '#d7a665'); gr.addColorStop(0.45, '#a8733a'); gr.addColorStop(1, '#5d3a18');
        g.fillStyle = gr; g.beginPath(); g.roundRect(x0, y - 14, x1 - x0, 28, 14); g.fill();
        g.strokeStyle = 'rgba(70,40,14,.35)'; g.lineWidth = 1; for (let k = 0; k < 9; k++) { g.beginPath(); g.moveTo(x0 + 30 + k * 150, y - 6 + (k % 3) * 4); g.lineTo(x0 + 130 + k * 150, y - 4 + (k % 3) * 4); g.stroke(); }
        // brass at both ends: the hook and the wick
        g.fillStyle = '#e6c06a'; g.beginPath(); g.roundRect(x1 - 46, y - 17, 50, 34, 8); g.fill(); g.beginPath(); g.roundRect(x0 - 4, y - 17, 40, 34, 8); g.fill();
        g.strokeStyle = '#e6c06a'; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.moveTo(x1, y); g.quadraticCurveTo(x1 + 44, y - 4, x1 + 40, y - 34); g.quadraticCurveTo(x1 + 36, y - 54, x1 + 16, y - 46); g.stroke();
        glow(g, x0 - 16, y, 46, 0.7 * flick(t, 3, 0.2), AMBER); g.fillStyle = '#fff1c4'; g.beginPath(); g.ellipse(x0 - 12, y, 7, 5, 0, 0, 6.28); g.fill();
        // the notches
        const count = pole.shown, first = Math.max(0, count - 54);
        for (let i = first; i < count; i++) {
          const x = notchX(i, count), fresh = cutNow && i === n - 1, d = fresh ? pole.cut : 1;
          if (d < 0.02) continue;
          g.strokeStyle = `rgba(48,26,8,${0.9 * d})`; g.lineWidth = 3.4; g.beginPath(); g.moveTo(x, y - 13); g.lineTo(x, y - 13 + 17 * d); g.stroke();
          g.strokeStyle = `rgba(255,224,160,${0.55 * d})`; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x + 2.4, y - 13); g.lineTo(x + 2.4, y - 13 + 17 * d); g.stroke();
          if (fresh) glow(g, x, y - 5, 26, 0.8 * d * flick(t, 5, 0.2), GOLD);
        }
        g.restore();
      }
      vignette(g, 0.4);
      if (dark > 0) { g.fillStyle = `rgba(2,3,12,${dark})`; g.fillRect(0, 0, W, H); }
    },
  };
}
