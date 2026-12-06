// The kid's house: rooms full of their own lights. Each lantern is one idea, in a spot they chose.
// Flickering ones are due. Tapping one asks its question. Evening rounds walks through every due one,
// mixed across rooms and subjects.

import { W, H, go, paint, el, toast, wait } from '../core/stage.mjs';
import { glow, drawLantern, darkness, flick, Moths, Sparks, vignette, AMBER, GOLD, MOON } from '../fx/light.mjs';
import { state, now, save, log } from '../core/save.mjs';
import { stateOf, isDue, buildRound, census, GAPS, dayOf, grade, newMind, gapDays } from '../mind/scheduler.mjs';
import { relight, place, tonight } from '../mind/play.mjs';
import { bridges } from '../mind/bridges.mjs';
import { setLive } from '../core/robot.mjs';
import { close as closePage } from '../parts/ask.mjs';
import { IDEAS, SUBJECTS } from '../content/index.mjs';
import { ROOMS, ROOM_ORDER } from '../content/rooms.mjs';
import { rich } from '../content/kit.mjs';
import { talk } from '../core/talk.mjs';
import { sfx } from '../core/audio.mjs';
import { town } from './town.mjs';
import { letter, away, tendedToday, nights, tend } from '../mind/nights.mjs';
import { showLetter, journal } from '../parts/paper.mjs';
import { pimBack, pimAnswered } from '../mind/dim.mjs';
import { RULES } from '../core/pack.mjs';

// Ted's rules copy (core/pack.mjs): which rules come next from Ines, and whether a chain can be asked.
// New rules come in order, up to three a night, and only when few lights are flickering (LEARNING-DESIGN.md, section 5:
// reviews first, so new rules never pile up faster than they can be kept).
function newRules(S) {
  if (!RULES) return [];
  const today = dayOf(now()), all = Object.values(IDEAS).sort((a, b) => a.n - b.n);
  const bornToday = Object.values(S.lanterns).filter((l) => dayOf(l.born) === today && !l.seeded).length;
  if (census(S.lanterns, now()).due > 6) return [];
  return all.filter((i) => !S.lanterns[i.id]).slice(0, Math.max(0, 3 - bornToday)).map((i) => i.id);
}
function chainRule(S) {
  if (!RULES) return null;
  const held = Object.keys(S.lanterns);
  const ok = (id) => { const r = IDEAS[id]?.rule; return r && IDEAS[id].chains?.(S).length; };
  const today = dayOf(now());
  const pool = held.filter(ok);
  // a rule brought back tonight first, so the chain rehearses what is warm and strings it to what is not
  const warm = pool.filter((id) => (S.lanterns[id].hist || []).some((h) => dayOf(h.t) === today));
  const from = warm.length ? warm : pool;
  return from.length ? from[Math.floor(Math.random() * from.length)] : null;
}
// Ted's rules copy is lessons now (Ted, 12/6): the next lesson is the first rule, in order, whose lesson he hasn't had.
const lessonOf = (idea) => 'rule-' + String(idea.n).padStart(2, '0');
const ruleIdeas = () => Object.values(IDEAS).filter((i) => i.rule?.lesson).sort((a, b) => a.n - b.n);
function nextLesson(S) { return RULES ? ruleIdeas().find((i) => !S.seen['lesson:' + lessonOf(i)]?.done) || null : null; }
const NUM = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve'];
const mmss = (ms) => { const s2 = Math.round(ms / 1000); return `${Math.floor(s2 / 60)}:${String(s2 % 60).padStart(2, '0')}`; };


// A bridge of light between two lanterns: a soft arc with slow beads of light walking across it.
// far = 0 fades it out toward the second point (the other end is in another room).
function bridgeArc(g, x1, y1, x2, y2, t, grow, far) {
  const d = Math.hypot(x2 - x1, y2 - y1), cx = (x1 + x2) / 2, cy = Math.min(y1, y2) - 30 - d * 0.2;
  const at = (u) => [(1 - u) * (1 - u) * x1 + 2 * (1 - u) * u * cx + u * u * x2, (1 - u) * (1 - u) * y1 + 2 * (1 - u) * u * cy + u * u * y2];
  g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
  const n = 40, end = Math.max(2, Math.round(n * grow));
  for (const [w, a] of [[14, 0.05], [6, 0.12], [2, 0.55]]) {
    for (let i = 0; i < end; i++) {
      const u0 = i / n, u1 = (i + 1) / n, [ax, ay] = at(u0), [bx, by] = at(u1);
      const fade = far ? 1 : Math.max(0, 1 - u1 * 1.15);
      g.strokeStyle = `rgba(255,214,130,${a * fade * (0.85 + 0.15 * Math.sin(t * 1.6 + i * 0.5))})`; g.lineWidth = w;
      g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.stroke();
    }
  }
  if (grow >= 1) for (let k = 0; k < 4; k++) { const u = (t * 0.06 + k / 4) % 1, [bx, by] = at(u), fade = (far ? 1 : Math.max(0, 1 - u * 1.15)) * Math.sin(u * Math.PI); glow(g, bx, by, 16, 0.5 * fade, GOLD); }
  g.restore();
}

export function house({ rounds = false, room: startRoom = null, placing = null, quiet = false } = {}) {
  const moths = new Moths(8), sparks = new Sparks();
  let room = startRoom || ROOM_ORDER[0], root, bar, spotsEl, busy = false, left = false, hot = null, swap = 0, clock = 0;
  const flare = new Map();
  const S = state();
  const inRoom = (r) => Object.values(S.lanterns).filter((l) => l.room === r && IDEAS[l.id]);
  const pos = (l) => { const sp = ROOMS[l.room].spots[l.spot % ROOMS[l.room].spots.length]; const h = sp.h * 1.18; return { x: sp.x, y: sp.y - h, h, base: sp.y }; };

  const self = {
    needs: ['lantern', 'wren', 'pim', ...ROOM_ORDER.map((r) => ROOMS[r].art)],
    enter(r) {
      root = r;
      // start in the room with the most due lanterns
      if (!startRoom) { let best = 0; for (const id of ROOM_ORDER) { const n = inRoom(id).filter((l) => isDue(l, now())).length; if (n > best) { best = n; room = id; } } }
      build();
      if (placing?.length) setTimeout(() => placeAll(placing), 400);
      else if (rounds) setTimeout(() => runRounds(), 500);
      else if (!quiet) setTimeout(() => arrive(), 700);
    },
    leave() { left = true; closePage(); },
    key(e) { if (busy) return; if (e.key === 'ArrowRight') turn(1); if (e.key === 'ArrowLeft') turn(-1); },
    draw(g, t) {
      clock = t;
      paint(g, ROOMS[room].art, t, 3);
      const moon = ROOMS[room].moon;
      if (moon) glow(g, moon[0], moon[1], 260, 0.16 + 0.04 * Math.sin(t * 0.5), MOON);
      const lights = [];
      const ls = inRoom(room).sort((a, b) => pos(a).base - pos(b).base);
      for (const l of ls) {
        const p = pos(l), st = stateOf(l, now());
        // a lantern that just came back swells for a moment
        const born = flare.get(l.id); const boost = born ? Math.max(0, 1 - (t - born) / 1.6) : 0;
        const power = (st === 'bright' ? 1 : st === 'glow' ? 0.72 : st === 'flicker' ? 0.2 * flick(t * 2.2, l.spot * 1.7, 0.7) : 0.04) + boost * 0.6;
        lights.push({ x: p.x, y: p.y + p.h * 0.55, power, r: p.h * (3.6 + boost * 2.5) });
      }
      if (moon) lights.push({ x: moon[0], y: moon[1], power: 0.5, r: 300 });
      darkness(g, lights, 0.56);
      // warm light pooled on the room, then the lanterns themselves
      for (const l of lights) if (l.r && l.power > 0.05) glow(g, l.x, l.y, l.r * 1.1, 0.16 * Math.min(1.2, l.power), AMBER);
      // bridges of light: two lanterns that tell the same story (mind/bridges.mjs). One whose other end is in
      // another room leaves this room as a thread toward that room's side.
      for (const b of bridges()) {
        const A = S.lanterns[b.a], B = S.lanterns[b.b]; if (!A || !B || (A.room !== room && B.room !== room)) continue;
        const grow = Math.min(1, (now() - b.t) / 2600);
        if (A.room === room && B.room === room) { const p = pos(A), q = pos(B); bridgeArc(g, p.x, p.y + p.h * 0.3, q.x, q.y + q.h * 0.3, t, grow, 1); }
        else { const mine = A.room === room ? A : B, far = mine === A ? B : A, p = pos(mine), right = ROOM_ORDER.indexOf(far.room) > ROOM_ORDER.indexOf(room); bridgeArc(g, p.x, p.y + p.h * 0.3, right ? W + 40 : -40, Math.max(60, p.y - 150), t, grow, 0); }
      }
      for (const l of ls) { const p = pos(l); drawLantern(g, p.x, p.y, p.h, stateOf(l, now()), t, { seed: l.spot * 1.7, owned: l.owned, hot: hot === l.id }); }
      moths.draw(g, t, 0.016, lights);
      sparks.draw(g, 0.016);
      vignette(g, 0.5);
      if (swap > 0) { swap = Math.max(0, swap - 0.05); g.fillStyle = `rgba(3,4,13,${swap})`; g.fillRect(0, 0, W, H); }
    },
  };

  function build() {
    root.innerHTML = '';
    const c = census(S.lanterns, now()), ep = tonight();
    const here = inRoom(room);
    bar = el('div', { class: 'bar' },
      el('div', { class: 'where', html: `${ROOMS[room].name}<small>${here.length ? `${here.length} ${here.length === 1 ? 'light' : 'lights'} live here` : 'No lights here yet'}</small>` }),
      el('div', { class: 'pill' }, el('span', { class: 'dot' }), el('b', { text: String(c.bright + c.glow) }), ` of ${c.all} burning`),
      c.due && !RULES ? el('button', { class: 'btn small', text: `Evening rounds (${c.due})`, onclick: () => runRounds() }) : null,
      RULES && nextLesson(S) ? el('button', { class: 'btn small', text: `Lesson ${nextLesson(S).n} of ${Object.keys(IDEAS).length}`, onclick: () => toLesson(nextLesson(S)) }) : null,
      RULES && c.due ? el('button', { class: nextLesson(S) ? 'ghost' : 'btn small', text: `Think again (${c.due})`, onclick: () => thinkAll() }) : null,
      ep ? el('button', { class: c.due ? 'ghost' : 'btn small', text: `Tonight: ${ep.place}`, onclick: () => toEpisode(ep) }) : null,
      el('button', { class: 'ghost', text: 'Journal', onclick: async () => { if (busy) return; busy = true; await journal(root); busy = false; } }),
      tendedToday() ? el('button', { class: 'ghost', text: 'Lamps down', onclick: () => toNight() }) : null,
      RULES ? null : el('button', { class: 'ghost', text: 'To town', onclick: () => go(() => town()) }));
    root.appendChild(bar);
    if (ROOM_ORDER.length > 1) {
      const i = ROOM_ORDER.indexOf(room), prev = ROOMS[ROOM_ORDER[(i + ROOM_ORDER.length - 1) % ROOM_ORDER.length]], next = ROOMS[ROOM_ORDER[(i + 1) % ROOM_ORDER.length]];
      const dueIn = (r) => inRoom(r).filter((l) => isDue(l, now())).length;
      const label = (r, arrowFirst) => { const d = dueIn(r.id); const t = `${r.name}${d ? ` · ${d} flickering` : ''}`; return arrowFirst ? `◂ ${t}` : `${t} ▸`; };
      root.appendChild(el('button', { class: 'ghost turn', style: { position: 'absolute', left: '28px', bottom: '26px' }, text: label(prev, true), onclick: () => turn(-1) }));
      root.appendChild(el('button', { class: 'ghost turn', style: { position: 'absolute', right: '28px', bottom: '26px' }, text: label(next, false), onclick: () => turn(1) }));
    }
    spotsEl = el('div', {});
    root.appendChild(spotsEl);
    for (const l of here) {
      const p = pos(l), idea = IDEAS[l.id], st = stateOf(l, now());
      const sub = st === 'flicker' ? 'Flickering: bring it back' : st === 'ember' ? 'An ember: bring it back' : l.owned ? 'Yours for good' : dueWords(l);
      const b = el('button', { class: 'spot', 'aria-label': idea.name, style: { left: p.x - p.h * 0.45 + 'px', top: p.y + 'px', width: p.h * 0.9 + 'px', height: p.h + 'px', borderRadius: '30%' }, onclick: () => tap(l), onmouseenter: () => { hot = l.id; }, onmouseleave: () => { if (hot === l.id) hot = null; }, onfocus: () => { hot = l.id; }, onblur: () => { if (hot === l.id) hot = null; } },
        el('span', { class: 'tag', html: `${idea.name}<small>${sub}</small>` }));
      spotsEl.appendChild(b);
    }
  }

  // Coming home: a letter may be waiting at the door, and then Wren says her one line.
  async function arrive() {
    if (RULES && !S.seen.rulesIntro && !busy) {
      busy = true;
      const next = nextLesson(S), total = Object.keys(IDEAS).length;
      const a = await talk('wren', [
        'Welcome home, lamplighter. Every lantern in this house will be one of your rules.',
        `Ines the clockmaker teaches them, one lesson at a time, in order. ${total} in all.`,
        'Each lesson ends with versions of your own. Make them, and reason about them. Nobody checks them.',
        'When a light flickers, think it through again. Say the rule, then make a new version.',
        { text: 'A light you don\'t use goes dim. That\'s not bad. That\'s how lights are.', law: true },
      ], { actions: next ? [['lesson', `Lesson ${next.n}: ${next.name}`], ['look', 'Look around first', false]] : null });
      S.seen.rulesIntro = 1; S.seen[`greet:${dayOf(now())}`] = 1; save(); busy = false;
      if (a === 'lesson') { toLesson(next); return; }
    }
    const l = letter();
    if (l && !busy) { busy = true; await showLetter(root, l); busy = false; build(); }
    await pimVisit();
    greet();
  }
  // Pim is back from trying out what the kid taught at a camp, with a question from a beetle: the same idea, a level up.
  async function pimVisit() {
    const e = pimBack(); if (!e || busy || left) return;
    const idea = IDEAS[e.idea], said = idea.say ? `I told a beetle what you taught me. ${idea.say}` : `I told a beetle about "${idea.name}", the way you taught me.`;
    const a = await talk('pim', [said, 'The beetle asked me a question back. I didn\'t know! I said I knew somebody who would.'], { actions: [['q', 'Hear the beetle\'s question'], ['later', 'Later, Pim', false]] });
    if (a !== 'q' || left) return;
    busy = true;
    const { res } = await one(e.idea, 'The beetle\'s question', Math.min(4, (S.lanterns[e.idea].lv || 1) + 1));
    pimAnswered(e, res.ok);
    busy = false; build(); if (left) return;
    await talk('pim', res.ok ? ['I\'ll tell the beetle. It will say it knew all along.', 'It did not know all along.'] : ['Then the beetle and I both had it wrong, and now all three of us have it right.', 'I\'ll go and tell it. Slowly. It\'s a beetle.']);
  }
  async function toNight() { if (busy) return; busy = true; sfx.page(); const { night } = await import('./night.mjs'); go(() => night()); }

  // One thing is suggested, by a person, in one line (LEARNING-DESIGN.md, section 4). Once a day.
  async function greet() {
    const ep = tonight(), due = census(S.lanterns, now()).due, key = `greet:${dayOf(now())}`;
    if (RULES) return greetRules(due, key);
    if (busy || !S.seen['lesson:first-light'] || S.seen[key] || (!ep && !due)) return;
    S.seen[key] = 1; save();
    const count = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve'][due] || String(due);
    // after time away the first words are a welcome, never a count of what was missed
    const gone = away();
    const lines = gone >= 2 ? ['There you are, lamplighter. The lamps kept. Nothing went out while you were away.', due ? `${count} of your lights ${due === 1 ? 'is' : 'are'} flickering, the way lights do. They waited for you.` : 'Every light in this house is still burning.']
      : [due ? `Evening, lamplighter. ${count} of your lights ${due === 1 ? 'is' : 'are'} flickering tonight.` : 'Evening, lamplighter. Every light in this house is burning.'];
    if (ep) lines.push(ep.bell);
    if (due && ep) lines.push('Your own lights first. Then the town\'s.');
    const a = await talk('wren', lines, { actions: due ? [['rounds', `Start evening rounds (${due})`], ['look', 'Look around first', false]] : [['ep', ep.go], ['look', 'Stay here', false]] });
    if (a === 'rounds') runRounds(); else if (a === 'ep') toEpisode(ep);
  }

  // Ted's rules copy: Wren says what is waiting, once a day: lights to think through again, and the next lesson.
  async function greetRules(due, key) {
    const next = nextLesson(S);
    if (busy || S.seen[key] || (!due && !next)) return;
    S.seen[key] = 1; save();
    const count = NUM[due] || String(due), lines = [away() >= 2 ? 'There you are, lamplighter. The lamps kept.' : 'Evening, lamplighter.'];
    if (due) lines.push(`${count} of your rules ${due === 1 ? 'is' : 'are'} flickering. Think ${due === 1 ? 'it' : 'them'} through again when you like.`);
    if (next) lines.push(`Ines has lesson ${next.n} ready: ${next.name}.`);
    const a = await talk('wren', lines, { actions: [...(next ? [['lesson', `Lesson ${next.n}`]] : []), ...(due ? [['think', `Think again (${due})`, !next]] : []), ['look', 'Look around first', false]] });
    if (a === 'lesson') toLesson(next); else if (a === 'think') thinkAll();
  }
  // A lesson in Ines's shop (content/rule-lesson.mjs). A first lesson brings a new light home to be placed.
  async function toLesson(idea) {
    if (busy || !idea) return;
    busy = true; sfx.page();
    const [{ lesson }, { ruleScript }] = await Promise.all([import('../film/lesson.mjs'), import('../content/rule-lesson.mjs')]);
    const had = !!S.lanterns[idea.id];
    go(() => lesson(lessonOf(idea), { text: ruleScript(idea.rule), vars: { idea: idea.id },
      onDone: () => go(() => house(had ? { room: idea.room } : { placing: [idea.id] })), onLeave: () => go(() => house({ room: idea.room })) }));
  }
  // Think a flickering rule through again (parts/rethink.mjs): say it from its key, see it, make a new version.
  async function thinkOne(id, kicker) {
    const l = S.lanterns[id];
    if (l.room !== room) { room = l.room; swap = 1; build(); await wait(250); }
    hot = id; await wait(260); hot = null;
    const { rethink } = await import('../parts/rethink.mjs');
    const out = await rethink(id, { kicker });
    const t = now(); S.mind = S.mind || newMind();
    const moved = grade(l, { ok: out.ok, sure: out.ok ? 'think' : null, fast: false, level: 2 }, t, S.mind);
    if (out.text) ((S.ruleNotes ||= {})[id] ||= []).push({ t, key: 'again', text: out.text });
    if (out.ok) tend();
    log('answer', { idea: id, ok: out.ok ? 1 : 0, part: 'rethink', moved: moved.kind, wrote: out.text ? 1 : 0 });
    save();
    const p = pos(l);
    if (out.ok && moved.kind !== 'early') { sparks.burst(p.x, p.y + p.h * 0.55, moved.owned ? 60 : 30, GOLD); flare.set(id, clock); if (moved.owned) sfx.owned(); else sfx.relight(); }
    const days = gapDays(l.step, S.mind);
    toast(moved.owned ? 'This light is yours now.' : moved.kind === 'early' ? 'It wasn\'t dim yet, so nothing changes. Your version is kept.' : out.ok ? `Lit. It will burn for ${days} ${days === 1 ? 'day' : 'days'}.` : 'It will come back later tonight.');
    await wait(out.ok ? 850 : 500);
    return out;
  }
  async function thinkAll() {
    if (busy) return;
    busy = true; root.querySelectorAll('.spot, .ghost, .btn').forEach((b) => { b.disabled = true; });
    const today = dayOf(now());
    const fresh = Object.values(S.lanterns).filter((l) => dayOf(l.born) === today).map((l) => l.id);
    const ids = buildRound(S.lanterns, IDEAS, now(), { cap: 20, today: fresh });
    let lit = 0;
    for (let i = 0; i < ids.length; i++) if ((await thinkOne(ids[i], `Think again · ${i + 1} of ${ids.length}`)).ok) lit++;
    busy = false; build();
    if (!ids.length) return;
    const next = nextLesson(S), left = census(S.lanterns, now()).due;
    const a = await talk('wren', [`${lit} of ${ids.length} thought through and lit.`, ...(next ? [`Lesson ${next.n} is ready when you are: ${next.name}.`] : [])],
      { actions: next ? [['lesson', `Lesson ${next.n}`], ['night', 'Lamps down', false], ['done', 'Stay here', false]] : left ? [['again', `Again (${left})`], ['done', 'Stay here', false]] : [['night', 'Lamps down'], ['done', 'Stay here', false]] });
    if (a === 'lesson') toLesson(next); else if (a === 'night') toNight(); else if (a === 'again') thinkAll();
  }

  async function toInes() {
    if (busy) return;
    const ids = newRules(S); if (!ids.length) return;
    busy = true; sfx.page();
    const { clockshop } = await import('./clockshop.mjs');
    go(() => clockshop(ids));
  }
  // A chain from the Dim: a puzzle that strings one of tonight's rules with others already held. Said as a plan.
  async function chain() {
    if (busy) return;
    const id = chainRule(S); if (!id) return;
    busy = true; root.querySelectorAll('.spot, .ghost, .btn').forEach((b) => { b.disabled = true; });
    const out = await one(id, 'A chain', 4);
    busy = false; build();
    if (out.res.part === 'say') {
      const best = (S.chainBest ||= {}), k = out.res.chain || id;
      const t = out.res.ms, was = best[k];
      if (out.res.ok && (!was || t < was)) { best[k] = t; save(); }
      await talk('ines', [out.res.ok ? `Every rule in the chain, in ${mmss(t)}.${was && t < was ? ` Faster than last time, ${mmss(was)}.` : ''}` : 'A link slipped. The rule that slipped is the one to bring back.'], { actions: chainRule(S) ? [['again', 'Another chain'], ['done', 'Done', false]] : [['done', 'Done']] }).then((a) => { if (a === 'again') chain(); });
    }
  }

  async function toEpisode(ep) {
    if (busy) return;
    busy = true; sfx.page();
    const { lesson } = await import('../film/lesson.mjs');
    go(() => lesson(ep.id));
  }

  function dueWords(l) {
    const d = dayOf(l.due) - dayOf(now());
    return d <= 0 ? 'Burning' : d === 1 ? 'Burns until tomorrow' : `Burns for ${d} more days`;
  }

  function turn(dir) {
    if (busy) return;
    const i = ROOM_ORDER.indexOf(room);
    room = ROOM_ORDER[(i + dir + ROOM_ORDER.length) % ROOM_ORDER.length];
    swap = 1; sfx.page(); build();
  }

  async function tap(l) {
    if (busy) return;
    if (RULES) { if (isDue(l, now())) { busy = true; await thinkOne(l.id); busy = false; build(); } else leaf(l); return; }
    if (isDue(l, now())) { busy = true; await one(l.id); closePage(); busy = false; build(); }
    else leaf(l);
  }

  // the journal page for one lantern
  function leaf(l) {
    if (RULES) return ruleLeaf(l);
    const idea = IDEAS[l.id];
    const sheet = el('div', { class: 'layer' });
    const shut = () => sheet.remove();
    const dots = el('div', { class: 'dots' }, l.hist.slice(-24).map((h) => el('i', { class: h.ok ? '' : 'miss' })));
    sheet.append(el('div', { class: 'shade', onclick: shut }), el('div', { class: 'page leaf' },
      el('div', { class: 'kicker' }, el('span', { class: 'dot' }), el('span', { text: `${ROOMS[l.room].name} · ${SUBJECTS[idea.subject]}` })),
      el('h3', { text: idea.name }), el('p', { class: 'say', html: rich(idea.say) }),
      el('div', { class: 'storybox' }, el('b', { text: idea.story.name + '. ' }), idea.story.tell),
      el('div', { class: 'meta', style: { marginTop: '16px' } }, el('span', { text: l.owned ? 'Yours for good' : `Step ${l.step} of the ladder` }), el('span', { text: dueWords(l) }), el('span', { text: `Brought back ${l.right} ${l.right === 1 ? 'time' : 'times'}` })),
      dots,
      el('div', { class: 'foot' }, el('button', { class: 'ghost dark', text: 'Practice it anyway', onclick: async () => { shut(); busy = true; await one(l.id); closePage(); busy = false; build(); } }), el('span', { class: 'sp' }), el('button', { class: 'btn small', text: 'Close', onclick: shut }))));
    root.appendChild(sheet);
    sheet.querySelector('.btn').focus();
  }

  // Ted's rules copy: a lantern's page is the rule, the versions he has made of it, and the lesson again.
  function ruleLeaf(l) {
    const idea = IDEAS[l.id], r = idea.rule, notes = [...(S.ruleNotes?.[l.id] || [])].reverse().slice(0, 6);
    const sheet = el('div', { class: 'layer' }), shut = () => sheet.remove();
    const lined = (t) => String(t).split(/(?<=[.?!])\s+(?=[A-Z0-9"“])/).join('<br>');
    sheet.append(el('div', { class: 'shade', onclick: shut }), el('div', { class: 'page leaf wide' },
      el('div', { class: 'kicker' }, el('span', { class: 'dot' }), el('span', { text: `${ROOMS[l.room].name} · rule ${idea.n} · ${idea.chapter}` })),
      el('div', { class: 'rulecard' },
        el('div', { class: 'when' }, el('small', { text: 'When' }), el('p', { html: rich(lined(r.key)) })),
        el('div', { class: 'move' }, el('small', { text: 'The rule' }), el('h3', { text: r.name + '.' }), el('p', { html: rich(r.lines.join('<br>')) }))),
      notes.length ? el('div', { class: 'versions' }, el('small', { text: 'Your versions and thinking' }), notes.map((n) => el('p', { html: (n.q && n.key !== 'own' && n.key !== 'again' ? `<i>${rich(n.q)}</i><br>` : '') + rich(n.text) })))
        : el('p', { class: 'sub', text: 'No versions written yet. The ones you say out loud count just the same.' }),
      el('div', { class: 'meta', style: { marginTop: '14px' } }, el('span', { text: l.owned ? 'Yours for good' : `Step ${l.step} of the ladder` }), el('span', { text: dueWords(l) })),
      el('div', { class: 'foot' },
        el('button', { class: 'ghost dark', text: 'The lesson again', onclick: () => { shut(); toLesson(idea); } }),
        el('button', { class: 'ghost dark', text: 'Think it through', onclick: async () => { shut(); busy = true; await thinkOne(l.id); busy = false; build(); } }),
        el('span', { class: 'sp' }), el('button', { class: 'btn small', text: 'Close', onclick: shut }))));
    root.appendChild(sheet);
    sheet.querySelector('.btn').focus();
  }

  // New lights come home from a lesson. The kid gives each one its spot: the spot is theirs, and it is
  // the address the idea will have from now on (LEARNING-DESIGN.md, section 12).
  async function placeAll(ids) {
    busy = true;
    let n = 0;
    for (const id of ids) {
      const idea = IDEAS[id]; if (!idea || S.lanterns[id]) continue;
      const r = ROOMS[idea.room] ? idea.room : ROOM_ORDER[0];
      if (room !== r) { room = r; swap = 1; sfx.page(); }
      build(); root.querySelectorAll('.spot, .ghost, .btn').forEach((b) => { b.disabled = true; });
      const taken = new Set(inRoom(r).map((l) => l.spot));
      const free = ROOMS[r].spots.map((sp, i) => ({ sp, i })).filter((o) => !taken.has(o.i));
      const banner = el('div', { class: 'lbar pulse', html: `A new light: <b>${idea.name}</b>. Where in ${ROOMS[r].name.replace(/^The/, 'the')} will it live? Tap a spot.` });
      root.appendChild(banner); root.classList.add('placing');
      const rings = [];
      // each name tag takes the first side of its ring (below, above, right, left) where it covers no ring, lantern or other tag
      const hit = (p, q) => p.x < q.x + q.w && q.x < p.x + p.w && p.y < q.y + q.h && q.y < p.y + p.h;
      const blocks = [{ x: 180, y: 0, w: 1240, h: 118 }, ...inRoom(r).map((l) => { const p = pos(l); return { x: p.x - p.h * 0.45, y: p.y, w: p.h * 0.9, h: p.h }; })];
      for (const o of free) { const h = o.sp.h * 1.18; o.rr = Math.max(44, h * 0.42); o.cy = o.sp.y - h * 0.5; blocks.push({ x: o.sp.x - o.rr, y: o.cy - o.rr, w: o.rr * 2, h: o.rr * 2, of: o }); }
      for (const o of free.slice().sort((p, q) => p.cy - q.cy || p.sp.x - q.sp.x)) {
        const w = o.sp.name.length * 11.4 + 38, th = 40, x = o.sp.x, rr = o.rr;
        const sides = [['', x - w / 2, o.cy + rr + 8], [' up', x - w / 2, o.cy - rr - 8 - th], [' rt', x + rr + 12, o.cy - th / 2], [' lt', x - rr - 12 - w, o.cy - th / 2]]
          .map(([c, tx, ty]) => { const t = { x: tx, y: ty, w, h: th }; return { c, t, bad: (tx < 8 || tx + w > W - 8 || ty < 8 || ty + th > H - 70 ? 2 : 0) + blocks.filter((b) => b.of !== o && hit(t, b)).length }; });
        const best = sides.reduce((m, v) => (v.bad < m.bad ? v : m));
        o.side = best.c; blocks.push(best.t);
      }
      const i = await new Promise((res) => {
        for (const o of free) { const h = o.sp.h * 1.18, rr = Math.max(44, h * 0.42); const b = el('button', { class: 'ring', 'aria-label': o.sp.name, style: { left: o.sp.x - rr + 'px', top: o.sp.y - h * 0.5 - rr + 'px', width: rr * 2 + 'px', height: rr * 2 + 'px', animationDelay: (o.i % 5) * 0.17 + 's' }, onclick: () => res(o.i) }, el('span', { class: 'tag' + o.side, text: o.sp.name })); rings.push(b); root.appendChild(b); }
        setLive(() => rings[(n * 3) % rings.length].click());
      });
      rings.forEach((b) => b.remove()); banner.remove(); root.classList.remove('placing');
      const l = place(id, r, i); n++;
      const p = pos(l); sfx.kindle(); flare.set(id, clock); sparks.burst(p.x, p.y + p.h * 0.55, 46, GOLD);
      toast(`${idea.name} lives on ${ROOMS[r].spots[i].name} now.`);
      await wait(1500);
    }
    busy = false; build();
    if (n && RULES) {
      const next = nextLesson(S);
      const a = await talk('wren', ['It has a home now. When you want it, you\'ll know where to look.', { text: 'A new light flickers the same night. Think it through again once tonight, and it lasts until tomorrow.', law: true }],
        { actions: next ? [['lesson', `Lesson ${next.n}: ${next.name}`], ['done', 'Stay here', false]] : [['night', 'Lamps down'], ['done', 'Stay here', false]] });
      if (a === 'lesson') toLesson(next); else if (a === 'night') toNight();
    } else if (n) await talk('wren', [`${n === 1 ? 'It has' : 'They each have'} a home now. When you want one, you'll know where to look.`, { text: 'A new light flickers the same night. Bring it back once tonight and it will last until tomorrow.', law: true }], { actions: [['night', 'Lamps down'], ['done', 'Stay up a while', false]] }).then((a) => { if (a === 'night') toNight(); });
  }

  // ask one lantern and show what happened to it
  async function one(id, kicker, floor = 0) {
    const l = S.lanterns[id];
    if (l.room !== room) { room = l.room; swap = 1; build(); await wait(250); }
    hot = id; await wait(260); hot = null;
    const { res, moved, line, crossed } = await relight(id, { kicker, floor });
    closePage();
    const p = pos(l);
    if (res.ok) {
      sparks.burst(p.x, p.y + p.h * 0.55, moved.owned ? 60 : 30, GOLD);
      flare.set(id, clock);
      if (moved.owned) sfx.owned(); else if (moved.kind !== 'early') sfx.relight(); else sfx.tap();
    }
    toast(line);
    await wait(res.ok ? 850 : 500);
    // a new bridge: say it, and let it be seen growing before the next light is asked
    if (crossed?.q.kind === 'new') { sfx.relight(); await wait(toast(`A bridge of light: ${crossed.q.a.name} and ${crossed.q.b.name}.`)); }
    return { res, moved };
  }

  async function runRounds() {
    if (busy) return;
    busy = true; root.querySelectorAll('.spot, .ghost, .btn').forEach((b) => { b.disabled = true; });
    const today = dayOf(now());
    const fresh = Object.values(S.lanterns).filter((l) => dayOf(l.born) === today).map((l) => l.id);
    const ids = buildRound(S.lanterns, IDEAS, now(), { cap: 20, today: fresh });
    let lit = 0, missed = 0, owned = 0;
    const t0 = performance.now();
    for (let i = 0; i < ids.length; i++) {
      const out = await one(ids[i], `Evening rounds · ${i + 1} of ${ids.length}`);
      if (out.res.ok) lit++; else missed++;
      if (out.moved.owned) owned++;
    }
    busy = false; build();
    if (!ids.length) return;
    const lines = [];
    if (lit === ids.length) lines.push(`${lit} for ${lit}. Every one of them came from you.`);
    else lines.push(`${lit} relit${missed ? `, and ${missed} to mend` : ''}.`);
    if (missed) lines.push({ text: 'A hard light is a good light. The ones you mended will come back later tonight.', law: true });
    if (RULES && ids.length >= 3) {
      // speed is the score (Ted, 11/9: "it's really fun to solve the problems really, really quickly")
      const ms = performance.now() - t0, pace = Math.round(ms / ids.length / 1000), best = S.bestPace;
      if (ids.length >= 5 && (!best || pace < best)) { S.bestPace = pace; save(); }
      lines.push(`${ids.length} rules in ${mmss(ms)}. ${pace} seconds a rule.${ids.length >= 5 && best && pace < best ? ` A new best pace: it was ${best}.` : best ? ` Your best pace is ${best}.` : ''}`);
    }
    if (owned) lines.push(`${owned === 1 ? 'One of them is' : `${owned} of them are`} yours for good now.`);
    else if (!missed) lines.push({ text: 'Bring a dim light back and it burns longer than before.', law: true });
    const left = census(S.lanterns, now()).due, ep = tonight();
    if (ep) lines.push(ep.still);
    const fresh2 = newRules(S);
    if (RULES && !left && fresh2.length) lines.push('Ines has new rules for you, when you want them.');
    const acts = RULES && !left && fresh2.length ? [['ines', `New rules from Ines (${fresh2.length})`], ['night', 'Lamps down', false], ['done', 'Stay here', false]]
      : ep ? [['ep', ep.go], ...(left ? [['again', `Another round (${left})`, false]] : []), ['done', 'Stay here', false]]
      : left ? [['again', `Another round (${left})`], ['night', 'Lamps down', false], ['done', 'Stay here', false]] : [['night', 'Lamps down'], ['done', 'Stay here', false]];
    const a = await talk('wren', lines, { actions: acts });
    if (a === 'again') runRounds(); else if (a === 'town') go(() => town()); else if (a === 'ep') toEpisode(ep); else if (a === 'night') toNight(); else if (a === 'ines') toInes();
  }

  return self;
}
