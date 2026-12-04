// A fraction problem worked on a page (Ted, 12/4). Adding and subtracting with different denominators.
//
// Three shapes, which a lesson uses in this order (worked examples that fade, Renkl; then mixed, Rohrer):
//   faded=2   the working is shown and the last step is left for the kid, who also builds the reason for it
//   faded=1   the first step is shown, the kid does the rest
//   faded=0   the bare problem. mixed=1 makes it a story from the valley that may join or take away.
//
// Every answer is typed and judged whole. A miss is never answered with the answer. The first miss gets the
// same story in another place (a quarter and a dime). A second miss gets that story walked a step at a time,
// each step matched to the step it is like, with a picture to count from when the numbers are the trouble.
// Then a new problem on your own. If that one is missed too, the hint comes from farther away (hours and
// minutes). A lamp is lit by an answer the kid reached without being walked.

import { el, layer, wait } from '../core/stage.mjs';
import { sfx, hush } from '../core/audio.mjs';
import { rich, rng, lcm, gcd, same, ths, F } from '../content/kit.mjs';
import { log } from '../core/save.mjs';
import { setLive } from '../core/robot.mjs';
import { setTip } from './bulb.mjs';
import { isAuto } from '../core/prefs.mjs';
import { fillIn, tiles, sawMiss, sawHit, onTop } from './make.mjs';
import { bars } from './pictures.mjs';

const NEST = [[2, 4], [2, 6], [2, 8], [3, 6], [3, 9], [4, 8], [5, 10], [2, 10], [4, 12], [3, 12]];
const APART = [[2, 3], [3, 4], [2, 5], [3, 5], [4, 5]];
const SHARE = [[4, 6], [6, 8], [4, 10], [6, 9]];
const WORLD = [
  { add: (A, B) => `June's sign used ${A} of a jar of blue paint and ${B} of a jar of yellow. How much paint is that in all?`, sub: (A, B) => `June had ${A} of a jar of blue paint. The sky on her sign used ${B} of a jar. How much blue is left?` },
  { add: (A, B) => `It is ${A} of a mile from town to the creek, and ${B} of a mile more to the ridge. How far is it from town to the ridge?`, sub: (A, B) => `The ridge is ${A} of a mile away. Tomas has walked ${B} of a mile. How far is left?` },
  { add: (A, B) => `The ferry dog eats ${A} of a cup of kibble in the morning and ${B} of a cup at night. How much is that in a day?`, sub: (A, B) => `The scoop holds ${A} of a cup of kibble. The ferry dog ate ${B} of a cup. How much is left in the scoop?` },
  { add: (A, B) => `Sola practiced her fiddle for ${A} of an hour and her drum for ${B} of an hour. How long did she practice?`, sub: (A, B) => `Sola's show is ${A} of an hour long. ${B} of an hour has gone by. How much of the show is left?` },
];

function gen(op, hard, R) {
  const add = op === '+';
  for (let guard = 0; guard < 200; guard++) {
    let [b, d] = R.pick(hard <= 0 ? NEST : hard === 1 ? APART : SHARE);
    if (R.chance(0.5)) [b, d] = [d, b];
    const L = lcm(b, d);
    let a = R.int(1, b - 1), c = R.int(1, d - 1);
    if (gcd(a, b) > 1 || gcd(c, d) > 1) continue;
    let x = a * (L / b), y = c * (L / d);
    if (!add && x < y) { [a, b, c, d] = [c, d, a, b]; [x, y] = [y, x]; }
    if (add ? x + y >= L : x === y) continue;
    return { op, add, a, b, c, d, L, x, y, top: add ? x + y : x - y };
  }
  return { op, add, a: 3, b: 4, c: 1, d: 3, L: 12, x: 9, y: 4, top: add ? 13 : 5 };
}

// the same story in two other places: one near, one far
const STORY = {
  coins: (P) => ({
    name: 'A quarter and a dime',
    tell: P.add ? 'You have a quarter and a dime. "One coin and one coin" is not two of anything. Change both to cents first. 25 cents and 10 cents.' : 'You have a quarter, and you owe a dime. "One coin take away one coin" is not zero. Change both to cents first. 25 cents take away 10 cents.',
    steps: ['A quarter and a dime are two kinds of coin. Cents fit both of them.', 'A quarter is 25 cents. A dime is 10 cents.', P.add ? '25 cents and 10 cents is 35 cents.' : '25 cents take away 10 cents is 15 cents.'],
    kinds: 'quarters and dimes', small: 'cents',
  }),
  clock: (P) => ({
    name: 'Hours and minutes',
    tell: P.add ? 'You read for 1 hour, and then for 20 minutes more. "1 and 20" is not 21 of anything. Change the hour to minutes first. 60 minutes and 20 minutes.' : 'A show is 2 hours long, and 20 minutes have gone by. "2 take away 20" makes no sense. Change the hours to minutes first. 120 minutes take away 20 minutes.',
    steps: ['Hours and minutes are two sizes of time. Minutes fit both of them.', P.add ? '1 hour is 60 minutes. 20 minutes is still 20 minutes.' : '2 hours is 120 minutes. 20 minutes is still 20 minutes.', P.add ? '60 minutes and 20 minutes is 80 minutes.' : '120 minutes take away 20 minutes is 100 minutes.'],
    kinds: 'hours and minutes', small: 'minutes',
  }),
};

let host = null;
export function closeWork() { hush(); setTip(null, { engine: true }); if (host) { host.remove(); host = null; } }

// Resolves { ok, lit, walked }. ok: right on the first try. lit: reached without being walked.
export async function work(me, { kicker = '', op = '−', faded = 0, why = false, mixed = false, hard = 1, seed } = {}) {
  const R = rng(seed);
  if (mixed) op = R.chance(0.5) ? '+' : '−';
  let P = gen(op, hard, R);
  if (!host) { host = layer('asking'); host.appendChild(el('div', { class: 'shade' })); }
  host.querySelectorAll('.page').forEach((n) => n.remove());
  const pg = el('div', { class: 'page wide wk' }); host.appendChild(pg); sfx.page();
  const head = el('div', { class: 'kicker' }, el('span', { class: 'dot' }), el('span', { text: kicker }));
  const prob = el('div', { class: 'wprob' }), lines = el('div', { class: 'wsteps' }), story = el('div', { class: 'wstory hide' }), nowEl = el('div', { class: 'wnow' });
  pg.append(head, prob, story, lines, nowEl);
  const bottom = () => { if (pg.scrollHeight > pg.clientHeight + 4) pg.scrollTop = pg.scrollHeight; };
  const setProb = (title) => {
    head.children[1].textContent = title || kicker;
    const text = mixed ? WORLD[R.int(0, WORLD.length - 1)][P.add ? 'add' : 'sub'](F(P.a, P.b), F(P.c, P.d)) : `${F(P.a, P.b)} ${P.op} ${F(P.c, P.d)}`;
    prob.className = 'wprob' + (mixed ? ' words' : ''); prob.innerHTML = rich(text);
    lines.innerHTML = ''; story.classList.add('hide'); nowEl.innerHTML = '';
  };
  // The light bulb, by itself: what a good learner would be doing at this point of a fraction problem.
  const tip = (kind) => {
    const A = F(P.a, P.b), C = F(P.c, P.d), ln = [{ n: P.a, d: P.b }, { n: P.c, d: P.d }], word = P.add ? 'join' : 'take away';
    const T = {
      why: { text: 'The working is on the page. It is easy to nod at a worked step and learn nothing from it.', ways: [
        { id: 'why', now: `Stop at the second line. Say what it means: ${A} got a new name. Say why both had to change. Then say one thing the line didn't tell you.` },
        { id: 'amount', now: `Check the new names. Is ${F(P.x, P.L)} the same amount as ${A}? The mark on a line should not move.` }] },
      step: { text: `Part of this one is worked for you. The rest is yours: ${A} ${P.op} ${C}.`, line: ln, ways: [
        { id: 'rule', now: `Say the rule before you type: "When I see two different bottom numbers, I rename both as the same size of piece. Then I ${word}."` },
        { id: 'picture', now: `Put ${A} and ${C} on one line. Cut it into ${P.L} jumps and both marks land on a cut. Count the jumps to each.` },
        { id: 'amount', now: `A new name is the same amount. ${A} in ${ths(P.L)} has to sit at the same place on the line as ${A}.` }] },
      bare: { text: `Nothing is worked for you now: ${A} ${P.op} ${C}. Before you type anything, do one of these.`, line: ln, ways: [
        { id: 'rule', now: `Say the rule out loud: "When I see two different bottom numbers, I rename both as the same size of piece. Then I ${word}."` },
        { id: 'run', now: `Play it forward. Start at ${A} on the line. ${P.add ? 'Go on' : 'Go back'} by ${C}. About where do you land: near 0, near a half, near 1? Your answer has to be near there.` },
        { id: 'picture', now: `Put ${A} and ${C} on one line and look at the gap between them.` },
        { id: 'same', now: 'Think of the quarter and the dime. You can\'t take a dime from a quarter until both are cents. What are the "cents" here?' }] },
      mixed: { text: 'This one is a story from the valley. It might join. It might take away. The numbers don\'t tell you which. The story does.', line: ln, ways: [
        { id: 'picture', now: 'Make the movie first. Who has what? Does more arrive, or does some go away? Only then look at the numbers.' },
        { id: 'run', now: 'Play it forward. At the end of the story, is there more than at the start, or less? That tells you whether to join or take away.' },
        { id: 'rule', now: 'Different bottom numbers: rename both as the same size of piece first. That part is the same whether you join or take away.' }] },
      story: { text: 'The coin story is on the page. The answer is not in it. Each step of the story is a step of this problem.', ways: [
        { id: 'same', now: `Match the parts. The quarter and the dime are two kinds of coin: here that is ${ths(P.b)} and ${ths(P.d)}. Cents fit both coins: what fits both here? Then do to the pieces what the story does to the cents.` }] },
    }[kind];
    setTip({ check: null, line: null, ...T }, { engine: true });
  };
  const line = (html, cls = '') => { const n = el('div', { class: 'wline ' + cls, html: rich(html) }); lines.appendChild(n); bottom(); return n; };
  const showStory = (s, k = null) => { tip('story'); story.innerHTML = `<b>The same story: ${s.name}</b>` + (k == null ? rich(s.tell) : s.steps.map((t, i) => `<span class="${i === k ? 'now' : i < k ? 'was' : 'later'}">${rich(t)}</span>`).join(' ')); story.classList.remove('hide'); };
  // a line the kid has to read stays until Next
  const say = (html, cls = 'coach') => new Promise((res) => {
    nowEl.innerHTML = '';
    const b = el('button', { class: 'btn small', text: 'Next', onclick: () => { sfx.tap(); res(); } });
    nowEl.append(el('div', { class: 'wsay ' + cls, html: rich(html) }), el('div', { class: 'mfoot' }, el('span', { class: 'mnote' }), b));
    bottom(); setLive(() => b.click()); if (isAuto()) setTimeout(() => b.click(), 2600); else setTimeout(() => b.focus({ preventScroll: true }), 60);
  });
  // one answer, made and judged whole
  let quick = 0;
  const attempt = (prompt, w, button = 'Check') => new Promise((res) => {
    const t0 = performance.now(), hold = quick ? 3600 : 0; let over = false;
    const note = el('span', { class: 'mnote', text: hold ? 'Slow down. Read it first.' : '' });
    const go = el('button', { class: 'btn small', text: button, disabled: true, onclick: submit });
    const ready = () => { go.disabled = over || !w.get() || performance.now() - t0 < hold; };
    w.onchange = ready; if (hold) setTimeout(() => { note.textContent = ''; ready(); }, hold + 30);
    nowEl.innerHTML = ''; if (prompt) nowEl.append(el('div', { class: 'wsay', html: rich(prompt) })); nowEl.append(w.el, el('div', { class: 'mfoot' }, note, go));
    const enter = (e) => { if (e.key === 'Enter' && onTop(w.el)) { e.preventDefault(); e.stopPropagation(); submit(); } };
    document.addEventListener('keydown', enter, true); bottom();
    async function submit() {
      if (over || go.disabled) return; const resp = w.get(); if (!resp) return;
      over = true; document.removeEventListener('keydown', enter, true); w.lock(); go.disabled = true;
      const ok = w.ok(resp), ms = performance.now() - t0; w.mark(ok);
      if (ok) { sfx.line(); quick = 0; sawHit(); } else { sfx.dim(); quick = ms < 3200 ? quick + 1 : 0; sawMiss(ms); }
      await wait(ok ? 550 : 650); w.dispose(); res({ ok, resp, ms });
    }
    setLive((right) => { w.fill(right); go.disabled = false; submit(); });
  });

  // the three steps, each as blanks
  const S1 = () => fillIn(`${P.b} and ${P.d} both go into [${P.L}]`, (v) => { const n = v[0]; if (n > 0 && n % P.b === 0 && n % P.d === 0 && n <= 2 * P.b * P.d) { P = { ...P, L: n, x: P.a * (n / P.b), y: P.c * (n / P.d) }; P.top = P.add ? P.x + P.y : P.x - P.y; return true; } return false; });
  const S2 = () => fillIn(`${F(P.a, P.b)} = [${P.x}]/${P.L}   and   ${F(P.c, P.d)} = [${P.y}]/${P.L}`);
  const fin = (v) => v[1] > 0 && same({ n: v[0], d: v[1] }, { n: P.top, d: P.L });
  const S3 = () => fillIn(`${F(P.x, P.L)} ${P.op} ${F(P.y, P.L)} = [${P.top}]/[${P.L}]`, fin);
  const BARE = () => fillIn(`= [${P.top}]/[${P.L}]`, fin);
  const ASKS = [() => `What size of piece fits both ${ths(P.b)} and ${ths(P.d)}? Type a number that ${P.b} and ${P.d} both go into.`, () => `Rename both in ${ths(P.L)}.`, () => (P.add ? `Now the pieces are the same size. Join them.` : `Now the pieces are the same size. Take away.`)];
  const DONE = [() => `${P.b} and ${P.d} both go into ${P.L}, so ${ths(P.L)} fit both.`, () => `${F(P.a, P.b)} = ${F(P.x, P.L)}   and   ${F(P.c, P.d)} = ${F(P.y, P.L)}`, () => `${F(P.x, P.L)} ${P.op} ${F(P.y, P.L)} = ${F(P.top, P.L)}`];
  const MAKE = [S1, S2, S3];
  const LINK = (s) => [
    `In the story the two kinds are ${s.kinds}. Here the two kinds are ${ths(P.b)} and ${ths(P.d)}. The story finds one small piece that fits both: ${s.small}. Find the piece that fits both here.`,
    `The story changes each one into ${s.small}. Here, change each fraction into ${ths(P.L)}. The amount stays the same. Only the pieces get smaller.`,
    P.add ? `The story joins the ${s.small}. Here, join the ${ths(P.L)}.` : `The story takes away the ${s.small}. Here, take away the ${ths(P.L)}.`,
  ];
  let walked = false, misses = 0;
  // one step. First miss: the story's own line for this step. Second: the step matched to it, and a picture to count.
  async function step(k, s, helpFrom = 0) {
    for (let n = helpFrom; ; n++) {
      if (n >= 1) showStory(s, k);
      let prompt = ASKS[k]();
      if (n >= 2) prompt = LINK(s)[k];
      const w = MAKE[k]();
      if (n >= 2 && k === 1) { const pic = bars([{ n: P.a, d: P.b, recut: P.L, tone: 'a' }, { n: P.c, d: P.d, recut: P.L, tone: 'b' }], { recut: true }); pic.querySelectorAll('text').forEach((t) => { t.textContent = t.dataset.plain; }); w.el.prepend(pic); if (n === 2) await say('Here are both, cut into the smaller pieces. Count the shaded pieces in each bar.'); }
      const r = await attempt(prompt, w);
      log('answer', { kind: 'step', step: k + 1, ok: r.ok ? 1 : 0, help: n });
      if (r.ok) { line(DONE[k](), 'mine'); return; }
      misses++; if (n >= 1) walked = true;
    }
  }
  // the whole problem walked beside a story, a step at a time
  async function walk(s) {
    walked = true;
    await say(`Let's use the story one step at a time. Each step of the story is a step of this problem.`);
    for (let k = 0; k < 3; k++) await step(k, s, 2);
    story.classList.add('hide');
  }
  // the bare problem: a try, the story, a second try, then the walk
  async function bare(s, title) {
    setProb(title); tip(mixed ? 'mixed' : 'bare');
    let r = await attempt(mixed ? 'Give your answer as a fraction.' : null, BARE(), 'Light it');
    log('answer', { kind: 'bare', ok: r.ok ? 1 : 0, how: 'first' });
    if (r.ok) return 'first';
    misses++;
    const other = P.add ? P.x - P.y : P.x + P.y;
    if (mixed && r.resp[1] > 0 && same({ n: r.resp[0], d: r.resp[1] }, { n: other, d: P.L })) await say('Not yet. Read the story again. Finding a dollar and spending a dollar are different stories. Which one is this: are two amounts joined, or is one taken from the other?');
    else await say('Not yet. Here is the same story, in another place.');
    showStory(s);
    r = await attempt('Do here what the story does there.', BARE(), 'Light it');
    log('answer', { kind: 'bare', ok: r.ok ? 1 : 0, how: 'hint' });
    if (r.ok) return 'hint';
    misses++;
    await walk(s);
    return 'walked';
  }

  let how, ok = false, lit = false;
  if (faded > 0) {
    setProb(); tip(why ? 'why' : 'step');
    const s = STORY.coins(P);
    await wait(500);
    for (let k = 0; k < faded; k++) { line(DONE[k](), 'shown'); await wait(900); }
    if (why) {
      const other = [5, 8, 10, 7, 9].find((n) => n !== P.L && n !== P.b && n !== P.d);
      for (let n = 0; ; n++) {
        const w = tiles([`Both were renamed as [${ths(P.L)}] because ${ths(P.b)} and ${ths(P.d)} are [different sizes] of piece, and ${P.b} and ${P.d} both [go into] ${P.L}.`], ['the same size', ths(other), 'add up to', ths(P.b + P.d === P.L ? other + 1 : P.b + P.d), 'come out of'], (seed || 1) + n);
        const r = await attempt(n ? 'Not yet. Read the working again. Why were both changed?' : 'Stop and say why. Build the reason for this step.', w, 'That\'s why');
        log('build', { kind: 'why', ok: r.ok ? 1 : 0, n });
        if (r.ok) { line(`Both renamed as ${ths(P.L)}: ${ths(P.b)} and ${ths(P.d)} are different sizes, and ${P.b} and ${P.d} both go into ${P.L}.`, 'mine why'); break; }
        misses++; if (n === 0) { showStory(s); await say('Think of the coins. Why were the quarter and the dime both changed to cents?'); }
      }
      story.classList.add('hide');
    }
    tip('step');
    for (let k = faded; k < 3; k++) await step(k, s);
    story.classList.add('hide');
    how = walked ? 'walked' : misses ? 'hint' : 'first'; ok = misses === 0; lit = !walked;
  } else {
    how = await bare(STORY.coins(P), null);
    ok = how === 'first'; lit = how !== 'walked';
    if (how === 'walked') {
      await say('That is the whole story, used on this problem. Now one on your own. New numbers, the same story.', 'coach');
      P = gen(op, hard, R); walked = false;
      const again = await bare(STORY.clock(P), 'On your own');
      lit = again !== 'walked'; how = 'twin-' + again;
    }
  }
  await say(lit ? (ok ? 'That\'s the one.' : 'That\'s the one. You used the story to get there.') : 'You got there with the story walked beside you. This one will come back, so you can do it alone.', lit ? 'good' : 'coach');
  setTip(null, { engine: true });
  return { ok, lit, walked: !lit, how, misses };
}
