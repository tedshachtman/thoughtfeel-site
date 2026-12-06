// Emberwick at dusk. The street lamps are lit by what the kid knows: each bright lantern at home
// lights one more lamp down the street, and the Dim at the far end thins as they come on.

import { W, H, go, paint, spot, el, image } from '../core/stage.mjs';
import { gear } from '../core/settings.mjs';
import { news } from '../mind/library.mjs';
import { waiting, litCount } from '../mind/dim.mjs';
import { glow, flick, Dim, Moths, Stars, Sparks, vignette, AMBER, GOLD } from '../fx/light.mjs';
import { state, now } from '../core/save.mjs';
import { census } from '../mind/scheduler.mjs';
import { talk } from '../core/talk.mjs';
import { sfx } from '../core/audio.mjs';
import { house } from './house.mjs';

const K = 1600 / 1672, KY = 900 / 941;
// lamps along the street in the painting, nearest first: [x, y, size]
const LAMPS = [[178, 432, 1.5], [420, 452, 1.5], [805, 612, 1], [1090, 640, 0.9], [1238, 562, 1.2], [1390, 634, 0.9], [1487, 692, 0.7], [1554, 724, 0.55]].map(([x, y, s]) => [x * K, y * KY, s]);
const WINDOWS = [[180, 215, 1.2], [225, 620, 1.3], [585, 430, 0.8], [655, 630, 1], [1030, 628, 0.7], [1278, 738, 0.6], [370, 335, 0.4]].map(([x, y, s]) => [x * K, y * KY, s]);
const BEACON = [935 * K, 128 * KY];

export function town({ title = false } = {}) {
  const dim = new Dim({ x0: 1000, x1: 1760, y0: 300, y1: 900 }, 14);
  const moths = new Moths(12), sparks = new Sparks();
  const stars = new Stars([[553, 55], [1196, 96], [1154, 118, 1], [508, 76, 1], [1420, 60, 1.2], [310, 40, 1], [760, 150, 1], [1500, 170, 0.9]]);
  let lit = 0, shown = 0, wrenBob = 0;
  const count = () => { const c = census(state().lanterns, now()); return c; };

  return {
    needs: ['town', 'wren', 'lantern', 'pim', 'sola'],
    enter(root) {
      const c = count();
      lit = c.all ? Math.max(1, Math.round(((c.bright + c.glow) / Math.max(1, c.all)) * LAMPS.length)) : 0;
      dim.amount = (1 - 0.75 * (lit / LAMPS.length)) * (1 - 0.22 * (state().dim ? litCount() : 0));
      if (title) {
        const t = el('div', { class: 'title' }, el('h1', { text: 'Emberwick' }), el('p', { text: 'A light has to come from you.' }),
          el('button', { class: 'btn begin', text: c.all ? 'Walk into town' : 'Begin', onclick: () => { t.remove(); this.arrive(root); } }));
        root.appendChild(t);
        setTimeout(() => t.querySelector('button').focus(), 100);
      } else this.arrive(root);
    },
    arrive(root) {
      sfx.bell();
      const c = count();
      root.appendChild(el('div', { class: 'bar' }, el('div', { class: 'where', html: 'Lamp Street<small>Emberwick, at dusk</small>' }),
        c.all ? el('div', { class: 'pill' }, el('span', { class: 'dot' }), el('b', { text: String(c.bright + c.glow) }), ` of ${c.all} lights burning`) : null, gear()));
      spot(root, { x: 150, y: 690, r: 105, label: 'Your house', sub: c.due ? `${c.due} ${c.due === 1 ? 'lantern is' : 'lanterns are'} flickering` : 'All is bright', on: () => go(() => house()), show: true });
      spot(root, { x: 330, y: 640, r: 110, label: 'Captain Wren', on: () => this.wren() });
      // Sola's puppet theater, the house with the wall lamp. Her first show is the lesson on same stories.
      const sawShow = state().seen['lesson:same-story']?.done;
      spot(root, { x: 690, y: 640, r: 100, label: 'Sola\'s puppet theater', sub: sawShow ? 'Different puppets. Same story.' : 'A show tonight', on: () => this.sola(), show: !sawShow });
      spot(root, { x: BEACON[0], y: 250, r: 120, label: 'The Beacon', sub: 'Dark for a year', on: () => talk('wren', ['The Beacon held every light in the valley. A year ago it went dark.', 'Nobody knows why. The Head Lamplighter walked into the Dim to find out.', 'She hasn\'t come back. Yet.']) });
      // the Company's Library: the cottage by the far lamp. Its sign says when a book is new or one is coming.
      const nw = news(), libSub = nw.fresh.length ? `${nw.fresh.length} new ${nw.fresh.length === 1 ? 'book' : 'books'}` : nw.coming.length ? 'A question for tomorrow' : 'Every question gets a book';
      spot(root, { x: 1010, y: 610, r: 95, label: 'The Company\'s Library', sub: libSub, show: nw.fresh.length > 0, on: async () => { sfx.page(); const m = await import('./library.mjs'); go(() => m.library()); } });
      const canWalk = state().seen['lesson:first-light']?.done || c.all >= 3;
      const dimSub = () => { if (!state().dim) return 'The road out of town'; const w = waiting(); return !w ? 'Every road is lit' : w.at ? `${w.trail.name}: ${w.left === 1 ? 'one stop' : `${w.left} stops`} to the lamp` : `${w.trail.name} is open`; };
      spot(root, { x: 1440, y: 480, r: 130, label: 'The Dim', sub: canWalk ? dimSub() : 'Not tonight', show: canWalk, on: async () => {
        if (!canWalk) return talk('wren', ['That\'s the Dim. It rolls in wherever lights go out.', 'You\'ll walk into it soon, with your own lantern. Not tonight.']);
        sfx.page(); const m = await import('./dim.mjs'); go(() => m.dim());
      } });
    },
    async sola() {
      const seen = state().seen['lesson:same-story']?.done;
      const a = await talk('sola', seen ? ['Back again? Good. A story is better the second time.', 'Different puppets. Same story.']
        : ['Come in, lamplighter, come in. I have two shows tonight, and one question about them.', 'It is the oldest trick I know. I use it every day.'],
        { actions: [['show', seen ? 'Watch the show again' : 'Take a seat'], ['no', 'Not tonight', false]] });
      if (a === 'show') { sfx.page(); const { lesson } = await import('../film/lesson.mjs'); go(() => lesson('same-story')); }
    },
    async wren() {
      const c = count();
      if (c.due) {
        const a = await talk('wren', [`Evening, lamplighter. ${c.due} of your lanterns ${c.due === 1 ? 'is' : 'are'} flickering.`, { text: 'A light you don\'t use goes dim. That\'s not bad. That\'s how lights are.', law: true }, 'Bring them back and they\'ll burn longer than before.'], { actions: [['home', 'Go home and relight them'], ['stay', 'Not yet', false]] });
        if (a === 'home') go(() => house({ rounds: true }));
      } else {
        await talk('wren', ['Every light in your house is burning. Look at the street.', { text: 'A light has to come from you. And yours do.', law: true }]);
      }
    },
    update(dt) {
      shown += (lit - shown) * Math.min(1, dt * 0.6);
      wrenBob += dt;
    },
    draw(g, t) {
      paint(g, 'town', t, 5);
      stars.draw(g, t);
      // windows breathe
      WINDOWS.forEach(([x, y, s], i) => glow(g, x, y, 90 * s, 0.22 * flick(t * 0.6, i, 0.25), AMBER));
      const lights = [];
      LAMPS.forEach(([x, y, s], i) => {
        const a = Math.max(0, Math.min(1, shown - i));
        if (a > 0.02) {
          const f = flick(t, i + 3, 0.14);
          glow(g, x, y, 230 * s, 0.42 * a * f, AMBER); glow(g, x, y, 70 * s, 0.9 * a * f, GOLD); glow(g, x, y + 150 * s, 200 * s, 0.14 * a, AMBER);
          lights.push({ x, y, power: a });
        }
      });
      dim.draw(g, t);
      // Captain Wren on the street by the kid's door
      const w = image('wren');
      if (w && !document.querySelector('.talk img[alt="Captain Wren"]')) {    // while she talks, the close-up is her
        const h = 330, ww = h * w.width / w.height, x = 330, y = 838 + Math.sin(wrenBob * 1.1) * 2;
        g.save(); g.translate(x, y); g.rotate(Math.sin(wrenBob * 0.8) * 0.008);
        g.drawImage(w, -ww / 2, -h, ww, h); g.restore();
        glow(g, x - 60, y - 268, 150, 0.5 * flick(t, 9, 0.15), AMBER); glow(g, x - 60, y - 268, 46, 0.8, GOLD);
        lights.push({ x: x - 60, y: y - 268, power: 1 });
      }
      moths.draw(g, t, 0.016, lights);
      sparks.draw(g, 0.016);
      vignette(g, 0.42);
    },
  };
}
