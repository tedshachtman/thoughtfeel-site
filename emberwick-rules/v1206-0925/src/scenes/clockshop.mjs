// Ines's clock shop, in Ted's rules copy of Emberwick (core/pack.mjs). Ines teaches new rules here: every
// machine in her shop runs on one rule, "When I see ___, I do ___." Each new rule comes the way the Classroom DNA
// says a new story starts: two cases side by side, the player finds what both do, then the rule is named and
// told plainly (teach first, no discovery wall). Then the new lights go home to be placed.

import { go, paint, el, layer, wait } from '../core/stage.mjs';
import { Moths, Sparks, vignette, glow, GOLD } from '../fx/light.mjs';
import { state, save, log } from '../core/save.mjs';
import { talk } from '../core/talk.mjs';
import { sfx } from '../core/audio.mjs';
import { setLive } from '../core/robot.mjs';
import { rich } from '../content/kit.mjs';
import { IDEAS } from '../content/index.mjs';
import { house } from './house.mjs';

const lined = (s) => String(s).split(/(?<=[.?!])\s+(?=[A-Z0-9"“])/).join('<br>');
const COUNT = ['No', 'One', 'Two', 'Three', 'Four', 'Five'];

export function clockshop(ids) {
  const moths = new Moths(7), sparks = new Sparks();
  let root, host, clock = 0;
  const S = state();

  async function run() {
    await wait(450);
    const first = !S.seen.inesMet;
    const n = ids.length;
    await talk('ines', first ? [
      'Come in, lamplighter. Mind the pendulums.',
      'Every machine in this shop runs on one rule. When I see this, I do that.',
      'A rule is a key and a move. The key is the kind of situation. The move is what you do in it.',
      `I have ${COUNT[n] ? COUNT[n].toLowerCase() : n} for you tonight. For each one, I show you two cases first. You find what both cases do. Then I name the rule.`,
    ] : [
      `${COUNT[n] || n} new ${n === 1 ? 'rule' : 'rules'} tonight.`,
      'Two cases first, as always. Find what both do before I name it.',
    ], { actions: [['go', 'Show me the first two cases']] });
    S.seen.inesMet = 1; save();
    host = layer('asking'); host.appendChild(el('div', { class: 'shade' }));
    for (let i = 0; i < ids.length; i++) await teach(ids[i], i, ids.length);
    host.remove();
    await talk('ines', [ids.length === 1 ? 'Take it home and give it a place.' : 'Take them home and give each one a place.', { text: 'A new light flickers the same night. Bring it back once tonight and it lasts until tomorrow.', law: true }], { actions: [['home', 'Home']] });
    go(() => house({ placing: ids }));
  }

  function page(cls = '') {
    host.querySelectorAll('.page').forEach((p) => p.remove());
    const pg = el('div', { class: 'page ' + cls });
    host.appendChild(pg); sfx.page();
    return pg;
  }
  const waitFor = (btn) => new Promise((res) => { btn.onclick = () => { if (btn.disabled) return; btn.disabled = true; sfx.tap(); res(); }; setLive(() => btn.click()); setTimeout(() => btn.focus({ preventScroll: true }), 80); });

  async function teach(id, i, n) {
    const idea = IDEAS[id], r = idea.rule;
    const kick = `New rule ${i + 1} of ${n} · ${idea.chapter}`;
    // 1. two cases, side by side: what do both do?
    {
      const pg = page('wide');
      const ta = el('textarea', { class: 'bothta', placeholder: 'What both cases do, in a few words (or say it out loud)', 'aria-label': 'what both cases do' });
      const go = el('button', { class: 'btn small', text: 'I said what both do' });
      pg.append(
        el('div', { class: 'kicker' }, el('span', { class: 'dot' }), el('span', { text: kick })),
        el('p', { class: 'ask', text: r.case2 ? 'Two cases. What move do both make?' : 'A case. What move does it make?' }),
        el('div', { class: 'cases' + (r.case2 ? '' : ' one') },
          el('div', { class: 'case' }, el('h4', { text: r.case2 ? 'One case' : 'The case' }), el('p', { html: rich(lined(r.case)) }), el('p', { class: 'solved', html: rich(lined(r.solved)) })),
          r.case2 ? el('div', { class: 'case' }, el('h4', { text: 'Another case' }), el('p', { html: rich(lined(r.case2)) }), el('p', { class: 'solved', html: rich(lined(r.solved2)) })) : null),
        el('p', { class: 'sub', text: r.case2 ? 'Find the move both cases share, in words that fit both. Say it out loud, or write it.' : 'Find the move, in general words. Say it out loud, or write it.' }), ta,
        el('div', { class: 'foot' }, el('span', { class: 'sp' }), go));
      await waitFor(go);
      if (ta.value.trim()) log('text', { idea: id, both: ta.value.trim() });
    }
    // 2. the rule, told plainly: the key, then the move
    {
      const pg = page();
      const go = el('button', { class: 'btn small', text: 'Got it' });
      pg.append(
        el('div', { class: 'kicker' }, el('span', { class: 'dot' }), el('span', { text: kick })),
        el('div', { class: 'rulecard' },
          el('div', { class: 'when' }, el('small', { text: 'When' }), el('p', { html: rich(lined(r.key)) })),
          el('div', { class: 'move' }, el('small', { text: 'The rule' }), el('h3', { text: r.name + '.' }), el('p', { html: rich(r.lines.join('<br>')) }))),
        el('div', { class: 'foot' }, el('span', { class: 'sp' }), go));
      await waitFor(go);
    }
    log('taught', { idea: id });
  }

  return {
    needs: ['shop-clock', 'ines', 'ines-talk', 'ines-glad', 'lantern'],
    enter(r) { root = r; run(); },
    leave() { host?.remove(); },
    draw(g, t) {
      clock = t;
      paint(g, 'shop-clock', t, 3);
      glow(g, 800, 380, 520, 0.12 + 0.03 * Math.sin(t * 0.6), GOLD);
      moths.draw(g, t, 0.016, []);
      sparks.draw(g, 0.016);
      vignette(g, 0.45);
    },
  };
}
