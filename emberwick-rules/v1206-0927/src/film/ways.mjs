// Concept bubbles, taught the way Ted teaches it (12/5: "you should start with the quiz... rigorously using
// Russell Hurlburt's unsymbolized thinking as another sensory modality for learning"). The whole record is in
// teaching-philosophy/concept-bubbles-teaching-brief-2026-12-05.md. What this file holds:
//
//   WAYS                      Ted's one question (thoughtfeel.net/quiz): think about your best friend; four ways
//                             people do it; "Can you do the fourth one?" Yes / I kind of get what you mean /
//                             What are you talking about? It is a self-report, never marked. "Kind of" counts as
//                             yes. A "no" gets one more try (someone at home: "Not their face. Who they are."),
//                             and after that the honest answer: people differ, and here is the move to use instead.
//                             Nobody is talked into yes, and nobody is told what they should be able to do.
//   COLORQ who | question     Ted's check that a bubble is not a picture: "What color is it? How big is it? If
//                             those questions don't really make sense, you're doing it right."
//   BACKWARD who a=x,y,z | q  the chain said backward, typed or spoken: the three names heard in that order
//
// Wording rules kept here: the kind of thinking is "unsymbolized thinking" (Russell Hurlburt named it and studies
// it; the technique is not his, and nothing here says he had a part in it); the technique is "concept bubbles";
// no figure for how many people have it; no claim that a study has tested it for learning; a bubble is never
// "seen"; a picture that comes up is "set down", never forbidden.
import { sfx } from '../core/audio.mjs';
import { state, save, log, param } from '../core/save.mjs';
import { rich } from '../content/kit.mjs';
import { card, closeCard, words, tiles, hears, sawMiss, sawHit } from '../parts/make.mjs';

const RD = () => { const S = state(); return (S.read ||= { m: {}, arts: {}, due: [], n: 0, ut: null }); };

const FOUR = [
  { n: 1, at: [606, 274], title: 'A picture', tag: 'shape,_size_and_color', say: ['One. A picture of your friend. It has shape, size and color, and it feels like looking at something.'] },
  { n: 2, at: [882, 274], title: 'A voice', tag: 'you_hear_it', say: ['Two. Your friend\'s voice. You hear the voice in your head.'] },
  { n: 3, at: [1158, 274], title: 'Just knowing', tag: 'your_eyes_are;on_something_else', say: ['Three. Just knowing. You just know you are thinking about your friend.', 'To feel this one, stare at something near you, and pay attention to its color. You still know you are thinking about your best friend.'] },
  { n: 4, at: [1434, 274], title: 'The fourth way', tag: 'no_shape,_no_size,;no_color', say: ['Four. It feels like looking at something. But it has no shape, no size and no color. And it is obviously your best friend.'] },
];

export async function fourWays(L, b) {
  const who = b.pos[0] || L.mentor, D = RD(), steps = L.illus?.steps;
  const set = (v) => { D.ut = v; L.vars.ut = v; L.vars.noway = v === 'no' ? 1 : 0; save(); };
  // a part of the lesson opened by itself (the light bulb), or a jump past this part: the answer already given stands
  if (L.fast) { L.vars.ut = D.ut || 'yes'; L.vars.noway = D.ut === 'no' ? 1 : 0; return; }
  const show = async (quick) => {
    for (const w of FOUR) {
      await steps?.way({ pos: ['way', 'w' + w.n], a: { n: w.n, at: w.at, tag: w.tag }, text: w.title });
      for (const line of quick ? w.say.slice(0, 1) : w.say) await L.say(who, line);
    }
  };
  await L.say(who, 'There are four ways people do it. I will show you all four. Then I will ask you one thing.');
  await show(false);
  let i;
  for (;;) {
    await L.say(who, 'Can you do the fourth one?', { keep: true });
    i = await L.choose(['Yes', 'I kind of get what you mean', 'What are you talking about?', 'Tell me the four again'], { right: param('ways') === 'no' ? 2 : param('ways') === 'kind' ? 1 : 0 });
    if (i < 3) break;
    for (const w of FOUR) await L.say(who, w.say[0]);
  }
  log('ways', { lesson: L.id, pick: i });
  await steps?.pick({ pos: ['pick', 'w4'], a: {} });
  if (i === 2) {
    // a "no": the question gets one more try, with someone else, and then the answer is taken as it is
    await L.say(who, 'That is a fair thing to say. To a lot of people the fourth way sounds like nothing at all.');
    await L.say(who, 'Try it once more, with someone you live with. Not their face. Who they are.');
    await L.button('I tried it');
    await L.say(who, 'How was it that time?', { keep: true });
    const j = await L.choose(['Now I kind of get what you mean', 'Still nothing'], { right: param('ways') === 'no' ? 1 : 0 });
    log('ways', { lesson: L.id, again: j });
    if (j === 1) {
      set('no');
      await L.say(who, 'Then that is your answer, and it is a fine one. People differ in this, the way they differ in picturing things.');
      await L.say(who, 'Some people think mostly in words. Some think mostly in pictures. Some use both. Nothing is missing.');
      return;
    }
    i = 1;
  }
  set(i === 0 ? 'yes' : 'kind');
  if (i === 0) await L.say(who, 'Then you have it. The fourth way has a name: unsymbolized thinking. A clear thought, with no words in it and no picture.');
  else {
    await L.say(who, 'That counts. If you can get a sense of what the words are asking you to do, you have it.');
    await L.say(who, 'It is a strange question, so "kind of" is a normal answer. People who answer "kind of" have turned out to be able to use it.');
    await L.say(who, 'The fourth way has a name: unsymbolized thinking. A clear thought, with no words in it and no picture.');
  }
  await L.say(who, 'A scientist named Russell Hurlburt gave it that name. He studies it by asking people what was in their heads at moments picked at random.');
  await L.say(who, 'Using it on purpose, to remember and understand what you read, is called building concept bubbles.');
  await L.say(who, 'No study has tested concept bubbles yet. It is taught here because people who build what they read this way find that it stays.');
}

// "What color is it?" If the question makes no sense, it is a bubble. If a color comes back, a picture came up:
// it is set down, and the concept is brought up again. Never marked.
const COLORS = ['red', 'blue', 'green', 'yellow', 'white', 'black', 'gold', 'purple', 'pink', 'orange', 'gray', 'grey', 'brown', 'silver', 'rainbow', 'bright', 'dark', 'light'];
const NONE = ['no color', 'none', 'nothing', 'doesn\'t', 'does not', 'dont', 'don\'t', 'no', 'not', 'isn\'t', 'clear', 'invisible', 'can\'t', 'cant', 'sense', 'idk', 'without'];
export async function colorQ(L, b) {
  if (L.fast) return;
  const who = b.pos[0] || L.mentor, thing = b.a.of ? String(b.a.of).replace(/_/g, ' ') : 'bubble';
  await L.say(who, b.text || `A quick check. What color is your ${thing}?`, { keep: true });
  L.capHide();
  const w = words({ min: 2, placeholder: 'Say what is true for you…' });
  const r = await card(L, { ask: b.text || `What color is your ${thing}?`, sub: 'There is no wrong answer here. Say what is true for you.', widget: w, good: 'It has no color', button: 'That\'s my answer', place: 'low' });
  closeCard(L, w);
  const none = NONE.some((t) => hears(r.resp, t)), col = COLORS.find((t) => hears(r.resp, t));
  log('colorq', { lesson: L.id, said: String(r.resp).slice(0, 80), kind: none ? 'none' : col ? 'color' : 'other' });
  if (col && !none) {
    await L.say(who, 'Then something with a color came up. That happens to everybody.');
    await L.say(who, 'Set it down, and bring up the concept. Not what one looks like. What it is.');
    await L.button('I set it down');
    await L.say(who, 'Ask yourself again any time a picture slips in: what color is it? How big is it? If the questions do not really make sense, you are on the bubble.');
  } else {
    await L.say(who, none ? 'Right. For a concept bubble, that question does not really make sense. That is how you can tell it is not a picture.' : 'Here is why I asked. For a concept bubble, "what color is it?" does not really make sense. If a color does come back, a picture came up.');
    await L.say(who, 'If something with shape, color or size ever comes up, set it down and bring up the concept.');
  }
}

// the chain, said backward. Heard in order: each name after the one before it.
export async function backward(L, b) {
  if (L.fast) { L.vars.ok = true; return; }
  const who = b.pos[0] || L.mentor, names = String(b.a.a).split(',').map((x) => x.replace(/_/g, ' ')), q = b.text || 'Now say the chain backward.';
  const flat = (t) => ' ' + String(t).toLowerCase().replace(/[^a-z ]+/g, ' ').replace(/\s+/g, ' ') + ' ';
  const inOrder = (t) => { let at = -1; const s = flat(t); for (const n of names) { const k = s.indexOf(' ' + n.slice(0, Math.max(4, n.length - 3)), at + 1); if (k < 0) return false; at = k; } return true; };
  const good = names.join(', ');
  await L.say(who, q, { keep: true });
  let story = null, first = true;
  for (let n = 0; ; n++) {
    L.capHide();
    const w = n < 2 ? words({ min: 6, placeholder: 'Start at the last bubble…' }) : tiles([names.map((x) => `[${x}]`).join(' ← ')], [], n + 2);
    const r = await card(L, { ask: n < 2 ? q : 'Put the chain in backward order.', sub: n < 2 ? 'Start at the last bubble. Look at it, and ask what comes before it.' : null, story, widget: w, good, button: 'That\'s my chain', place: 'low' });
    const ok = n < 2 ? inOrder(r.resp) : r.ok; w.mark?.(ok); closeCard(L, w);
    if (ok) { sawHit(); sfx.line?.(); break; }
    first = false; sawMiss(r.ms); sfx.dim?.();
    if (n === 0) { const hint = 'Walking home the way you came. The last corner you turned is the first one you meet going back.'; await L.say(who, 'Not yet. Here is the same story, in another place.'); await L.say(who, hint); story = `<b>The same story</b>${rich(hint)}`; }
    else await L.say(who, `Go to the last bubble, ${names[0]}. Look at it. What comes before it? Then go to that one, and ask again.`);
  }
  L.vars.ok = first; log('answer', { lesson: L.id, beat: b.line, kind: 'backward', ok: first ? 1 : 0 });
}
