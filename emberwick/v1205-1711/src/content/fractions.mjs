// Lanterns for enVision Topic 7: use equivalent fractions to add and subtract fractions.
// Every idea carries its anchor story (Ted's plan.md), four levels of help, and wrong answers that
// are tagged by the mistake that makes them, so the game can tell a slipped sum from a wrong story.
//
// Levels: 1 story shown and already mapped   2 story named, the kid maps it
//         3 the bare problem                  4 a new form (a setting, harder numbers)

import { lcm, gcd, simp, same, ths, th, F } from './kit.mjs';

const KITCHEN = 'kitchen';

// denominator pairs by how hard the renaming is
const NEST = [[2, 4], [2, 6], [2, 8], [3, 6], [3, 9], [4, 8], [5, 10], [2, 10], [4, 12], [3, 12], [6, 12]]; // one fits inside the other
const APART = [[2, 3], [3, 4], [2, 5], [3, 5], [4, 5], [2, 7], [3, 8]];                                     // nothing shared
const SHARE = [[4, 6], [6, 8], [4, 10], [6, 9], [8, 12], [6, 10], [9, 12]];                                  // a common piece smaller than the product
const pairFor = (level, R) => R.pick(level <= 2 ? NEST : level === 3 ? APART : SHARE);

// Word problems are set in the valley, and lean toward what a kid said they like.
// Each makes a joining story and a taking-away story from the same two amounts.
const SETTINGS = {
  baking: { add: (A, B) => `June's lantern cake needs ${A} cup of flour and ${B} cup of sugar. How many cups is that in all?`, sub: (A, B) => `June has ${A} cup of flour. Her cake uses ${B} cup. How much flour is left?` },
  soccer: { add: (A, B) => `Kofi ran ${A} mile before the match and ${B} mile after it. How far did he run in all?`, sub: (A, B) => `The field is ${A} mile away. Kofi has walked ${B} mile. How far is left?` },
  dogs: { add: (A, B) => `The ferry dog eats ${A} cup of kibble in the morning and ${B} cup at night. How much is that in a day?`, sub: (A, B) => `The scoop holds ${A} cup of kibble. The ferry dog ate ${B} cup. How much is left in the scoop?` },
  art: { add: (A, B) => `June's new sign used ${A} jar of blue paint and ${B} jar of yellow. How much paint is that in all?`, sub: (A, B) => `June had ${A} jar of blue paint. The sky on her sign used ${B} jar. How much blue is left?` },
  music: { add: (A, B) => `Sola practiced her fiddle for ${A} hour and her drum for ${B} hour. How long did she practice in all?`, sub: (A, B) => `Sola's show is ${A} hour long. ${B} hour has gone by. How much of the show is left?` },
  games: { add: (A, B) => `Ines played the first round of stones for ${A} hour and the second for ${B} hour. How long did she play?`, sub: (A, B) => `Ines has ${A} hour to play stones. The first round took ${B} hour. How much time is left?` },
  hiking: { add: (A, B) => `It is ${A} mile from town to the creek and ${B} mile more to the ridge. How far is it from town to the ridge?`, sub: (A, B) => `The ridge is ${A} mile away. Tomas has walked ${B} mile. How far is left?` },
  space: { add: (A, B) => `Mirabel watched the sky for ${A} hour before midnight and ${B} hour after. How long did she watch?`, sub: (A, B) => `Mirabel's star chart is ${A} filled in. She rubs out ${B} of the chart to fix it. How much is still filled in?` },
};
function setting(R, me) {
  const liked = (me?.likes || []).filter((k) => SETTINGS[k]);
  return SETTINGS[liked.length ? R.pick(liked) : R.pick(Object.keys(SETTINGS))];
}

const coinsMap = (b, d, L, add = true) => ({
  name: 'Dimes and quarters',
  tell: add ? 'A quarter and a dime are different kinds of coin. Change both to cents first. Then you can add them.' : 'You have a quarter and you owe a dime. They are different kinds of coin. Change both to cents first. Then you can take away.',
  pairs: [
    ['Quarters and dimes: two kinds of coin', `${cap(ths(b))} and ${ths(d)}: two sizes of piece`],
    ['Change both to cents', `Rename both as ${ths(L)}`],
    add ? ['Now count the cents', 'Now count the pieces: work with the numerators'] : ['Now take away the cents', 'Now take away the pieces: work with the numerators'],
  ],
  // the lines a kid draws BEFORE answering: the same story with nothing of the answer in it
  map: [
    ['Quarters and dimes: two kinds of coin', `${cap(ths(b))} and ${ths(d)}: two sizes of piece`],
    ['Change both to cents', 'Rename both in one size of piece'],
    add ? ['Now count the cents', 'Now count the pieces: work with the numerators'] : ['Now take away the cents', 'Now take away the pieces: work with the numerators'],
  ],
});
const cap = (s) => s[0].toUpperCase() + s.slice(1);

// one line of the worked steps: how a fraction is renamed in the common piece
const recut = (n, d, m, L) => (d === L ? `${F(n, d)} is already in ${ths(L)}.` : `Cut every ${th(d)} into ${L / d}. Now ${F(n, d)} is ${F(m, L)}.`);

function unlike(op) {
  const add = op === '+';
  return (level, R, me) => {
    let [b, d] = pairFor(level, R);
    if (R.chance(0.5)) [b, d] = [d, b];
    const L = lcm(b, d);
    let a, c, x, y, guard = 0;
    do {
      a = R.int(1, b - 1); c = R.int(1, d - 1);
      x = a * (L / b); y = c * (L / d);
      guard++;
    } while (guard < 80 && (gcd(a, b) > 1 || gcd(c, d) > 1 || (add ? (level < 4 ? x + y >= L : x + y > 2 * L - 1) : x <= y)));
    if (!add && x <= y) { [a, b, c, d] = [c, d, a, b]; [x, y] = [y, x]; }
    const top = add ? x + y : x - y;
    const answer = { n: top, d: L };
    const sign = add ? '+' : '−';
    const p = {
      part: 'frac', big: true, level,
      ask: `${F(a, b)} ${sign} ${F(c, d)} = ?`,
      answer,
      kind: add ? 'join' : 'take',
      est: add ? { ask: `You start with ${F(a, b)} and join more to it. Before any adding: the answer will be…`, options: [[`More than ${F(a, b)}`, true], [`Less than ${F(a, b)}`, false], ['No way to tell', false]], why: `Joining makes more. So the answer has to be more than ${F(a, b)}. An answer that comes out smaller can't be right.` }
        : { ask: `You start with ${F(a, b)} and take some away. Before any subtracting: the answer will be…`, options: [[`More than ${F(a, b)}`, false], [`Less than ${F(a, b)}`, true], ['No way to tell', false]], why: `Taking away leaves less. So the answer has to be less than ${F(a, b)}.` },
      mixed: top > L,
      pic: { kind: 'bars', rows: [{ n: a, d: b, recut: L, tone: 'a' }, { n: c, d, recut: L, tone: 'b' }] },
      story: coinsMap(b, d, L, add),
      work: [recut(a, b, x, L), recut(c, d, y, L)],
      last: { ask: `${F(x, L)} ${sign} ${F(y, L)} = ?`, answer, fix: { d: L }, big: true },
      check(r) {
        if (same(r, answer)) return { ok: true };
        const across = add ? { n: a + c, d: b + d } : { n: Math.abs(a - c), d: Math.abs(b - d) || 1 };
        if (r.n === across.n && r.d === across.d) return { ok: false, tag: 'no-picture', why: add ? 'You added the numerators and added the denominators. The pieces are different sizes, so they can\'t be counted together yet.' : 'You subtracted the numerators and the denominators. The pieces are different sizes, so they can\'t be counted together yet.' };
        if (same(r, { n: a * c, d: b * d })) return { ok: false, tag: 'wrong-story', why: `That's what multiplying gives. This is a ${add ? 'joining' : 'taking-away'} story, so the pieces need to be the same size.` };
        if (same(r, add ? { n: x - y, d: L } : { n: x + y, d: L })) return { ok: false, tag: 'wrong-story', why: add ? 'That\'s the difference. This problem joins the two amounts.' : 'That\'s the sum. This problem takes one amount away from the other.' };
        if (r.d && r.d % L === 0) return { ok: false, tag: 'compute', why: `Your pieces are the right size. One of the renamed numerators slipped.` };
        return { ok: false, tag: 'other' };
      },
    };
    if (level === 4 && R.chance(0.6)) {
      const st = setting(R, me);
      p.big = false;
      p.ask = add ? st.add(F(a, b), F(c, d)) : st.sub(F(a, b), F(c, d));
      p.sub = 'Give your answer as a fraction.';
      p.which = { ask: 'First: which story is this?', options: [['Joining two amounts', add], ['Taking some away', !add], ['A fraction of a fraction', false]] };
    }
    return p;
  };
}

export default [
  {
    id: 'frac.same-amount', name: 'Same amount, more slices', subject: 'math', family: 'frac-equal', room: KITCHEN, craft: 'same-story',
    say: 'Cut every piece into smaller pieces and the amount stays the same. Multiply the numerator and the denominator by the same number.',
    story: { name: 'Same pizza, more slices', tell: 'Cut every slice of a pizza in two. You have twice as many slices and the same amount of pizza.' },
    gen(level, R) {
      const base = R.pick([[1, 2], [1, 3], [2, 3], [1, 4], [3, 4], [2, 5], [3, 5], [1, 6], [5, 6], [3, 8]]);
      const k = R.int(2, level >= 3 ? 6 : 4);
      const [n, d] = base, N = n * k, D = d * k;
      const down = level === 4 && R.chance(0.5);       // new form: go back to fewer, bigger pieces
      const story = {
        name: 'Same pizza, more slices', tell: 'Cut every slice of a pizza into more slices. More slices, same amount of pizza.',
        pairs: [
          ['The pizza doesn\'t change', 'The amount doesn\'t change'],
          [`Cut every slice into ${k}`, `Multiply the denominator by ${k}`],
          [`Now you hold ${k} times as many slices`, `Multiply the numerator by ${k} too`],
        ],
      };
      const answer = down ? { n, d } : { n: N, d: D };
      return {
        part: 'frac', big: true, level,
        ask: down ? `${F(N, D)} = {?/${d}}` : `${F(n, d)} = {?/${D}}`,
        fix: { d: down ? d : D }, answer, exact: true,
        pic: { kind: 'bars', rows: [{ n, d, recut: D, tone: 'a' }] },
        story,
        work: [`${d} × ${k} = ${D}, so every piece was cut into ${k}.`],
        last: { ask: down ? `${F(N, D)} = {?/${d}}` : `${F(n, d)} = {?/${D}}`, answer, fix: { d: down ? d : D }, exact: true },
        check(r) {
          if (r.n === answer.n) return { ok: true };
          if (!down && r.n === n + (D - d)) return { ok: false, tag: 'no-picture', why: `You added ${D - d} to the numerator. Cutting pieces smaller multiplies how many you have.` };
          if (!down && r.n === n) return { ok: false, tag: 'no-picture', why: 'The pieces got smaller, so the same amount takes more of them.' };
          return { ok: false, tag: 'compute' };
        },
      };
    },
  },
  {
    id: 'frac.common-piece', name: 'Find a piece size that fits both', subject: 'math', family: 'frac-equal', room: KITCHEN, craft: 'whats-the-rule',
    say: 'To put two fractions in the same size pieces, find a number both denominators go into.',
    story: { name: 'Dimes and quarters', tell: 'A dime and a quarter can both be changed to cents. Cents are the piece that fits both.' },
    gen(level, R) {
      const [b, d] = pairFor(Math.max(2, level), R);
      const L = lcm(b, d);
      return {
        part: 'number', level,
        ask: `You want to add ${ths(b)} and ${ths(d)}. What size piece fits both?`,
        sub: 'Type a denominator that both can be renamed to.',
        answer: L,
        story: { name: 'Dimes and quarters', tell: 'Cents fit both coins. Find the piece that fits both fractions.', pairs: [['A dime is 10 cents', `One ${th(b)} is some number of small pieces`], ['A quarter is 25 cents', `So is one ${th(d)}`], ['Cents fit both', `A number both ${b} and ${d} go into fits both`]] },
        work: [`Count by ${b}s: ${[1, 2, 3, 4, 5, 6].map((i) => i * b).filter((v) => v <= Math.max(L, b * 3)).join(', ')}…`, `Count by ${d}s: ${[1, 2, 3, 4, 5, 6].map((i) => i * d).filter((v) => v <= Math.max(L, d * 3)).join(', ')}…`],
        last: { part: 'number', ask: `What is the first number in both lists?`, answer: L, exactNumber: true },
        check(r) {
          if (r > 0 && r % b === 0 && r % d === 0 && r <= b * d * 2) return { ok: true, note: r === L ? null : `${r} works. ${L} is the smallest that works, and smaller numbers are easier.` };
          if (r === b + d) return { ok: false, tag: 'no-picture', why: `${b} + ${d} = ${r}, but ${r} isn't a number that ${b} and ${d} both go into.` };
          if (r === Math.max(b, d) && L !== r) return { ok: false, tag: 'compute', why: `${Math.min(b, d)} doesn't go into ${r} evenly.` };
          return { ok: false, tag: 'compute' };
        },
      };
    },
  },
  {
    id: 'frac.add-unlike', name: 'Add fractions with different denominators', subject: 'math', family: 'frac-addsub', room: KITCHEN, craft: 'same-story', lookalikes: ['frac.sub-unlike'],
    say: 'To add fractions with different denominators, rename them so the pieces are the same size. Then add the numerators.',
    story: { name: 'Dimes and quarters', tell: 'A quarter and a dime are different kinds of coin. Change both to cents: 25 cents and 10 cents. Now you can add them: 35 cents.' },
    gen: unlike('+'),
  },
  {
    id: 'frac.sub-unlike', name: 'Subtract fractions with different denominators', subject: 'math', family: 'frac-addsub', room: KITCHEN, craft: 'same-story', lookalikes: ['frac.add-unlike'],
    say: 'To subtract fractions with different denominators, rename them so the pieces are the same size. Then subtract the numerators.',
    story: { name: 'Dimes and quarters', tell: 'You have a quarter and you owe a dime. Change both to cents: 25 take away 10 leaves 15 cents.' },
    gen: unlike('−'),
  },
  {
    id: 'frac.about', name: 'About how much?', subject: 'math', family: 'frac-estimate', room: KITCHEN, craft: 'picture-it-first',
    say: 'Before you add fractions, ask if each one is near 0, near a half, or near 1. Then you know about what the answer should be.',
    story: { name: 'Almost-full glasses', tell: 'A glass that is almost full and a glass that is about half full make about a glass and a half.' },
    gen(level, R) {
      // a fraction that is clearly near 0, near a half or near 1
      const near = (t) => {
        if (t === 0) return [1, R.pick([8, 9, 10, 12])];
        if (t === 1) { const d = R.pick([6, 7, 8, 9, 10, 12]); return [d - 1, d]; }
        const d = R.pick([7, 9, 10, 12]);
        return d % 2 ? [(d + R.pick([-1, 1])) / 2, d] : [d / 2 + R.pick([-1, 1]), d];
      };
      const t1 = R.pick([0, 0.5, 1]), t2 = R.pick([0.5, 1]);
      const [a, b] = near(t1), [c, d] = near(t2);
      const est = t1 + t2;
      const label = (v) => (v === 0.5 ? 'about {1/2}' : v === 1 ? 'about 1' : v === 1.5 ? 'about {1 1/2}' : v === 2 ? 'about 2' : 'about 0');
      const all = [0.5, 1, 1.5, 2];
      return {
        part: 'choice', level,
        ask: `${F(a, b)} + ${F(c, d)} is about how much?`,
        sub: level <= 2 ? 'Is each one near 0, near a half, or near 1?' : null,
        options: all.map((v) => ({ html: label(v), ok: v === est, tag: 'no-picture' })),
        keepOrder: true,
        pic: { kind: 'bars', rows: [{ n: a, d: b, tone: 'a' }, { n: c, d, tone: 'b' }] },
        story: { name: 'Almost-full glasses', tell: 'Look at how full each glass is before you pour them together.', pairs: [['How full is the first glass?', `${F(a, b)} is ${t1 === 0 ? 'near 0' : t1 === 1 ? 'near 1' : 'near a half'}`], ['How full is the second?', `${F(c, d)} is ${t2 === 1 ? 'near 1' : 'near a half'}`], ['Pour them together', `So the sum is ${label(est)}`]] },
        work: [`${F(a, b)} is ${t1 === 0 ? 'near 0' : t1 === 1 ? 'near 1' : 'near a half'}.`, `${F(c, d)} is ${t2 === 1 ? 'near 1' : 'near a half'}.`],
        last: { part: 'choice', ask: 'So together they are…', options: all.map((v) => ({ html: label(v), ok: v === est })), keepOrder: true },
      };
    },
  },
  {
    id: 'frac.mixed', name: 'Wholes and extra pieces', subject: 'math', family: 'frac-mixed', room: KITCHEN, craft: 'picture-it-first',
    say: 'A mixed number and a fraction greater than 1 can be the same amount. Each whole is a full set of pieces.',
    story: { name: 'Whole pizzas and extra slices', tell: 'Two whole pizzas cut in thirds are six slices. One more slice makes seven thirds.' },
    gen(level, R) {
      const d = R.pick(level <= 2 ? [2, 3, 4] : [3, 4, 5, 6, 8]);
      const w = R.int(1, level <= 2 ? 2 : 4), n = R.int(1, d - 1);
      const N = w * d + n;
      const toMixed = level >= 3 && R.chance(0.5);
      const story = { name: 'Whole pizzas and extra slices', tell: 'Every whole pizza is a full set of slices.', pairs: [[`${w} whole ${w === 1 ? 'pizza' : 'pizzas'} cut in ${ths(d)}`, `${w} × ${d} = ${w * d} ${ths(d)}`], [`${n} extra ${n === 1 ? 'slice' : 'slices'}`, `${n} more ${ths(d)}`], ['Count every slice', `${w * d} + ${n} = ${N} ${ths(d)}`]] };
      if (toMixed) {
        const answer = { w, n, d };
        return {
          part: 'frac', big: true, level, ask: `${F(N, d)} = ?`, sub: 'Write it as a mixed number.', mixed: true, needWhole: true, answer, exact: true,
          pic: { kind: 'bars', rows: Array.from({ length: w + 1 }, (_, i) => ({ n: i < w ? d : n, d, tone: 'a' })) }, story,
          work: [`${d} ${ths(d)} make one whole.`, `${N} ${ths(d)} is ${w} full sets of ${d}, with ${n} left over.`],
          last: { ask: `${F(N, d)} = ?`, mixed: true, needWhole: true, answer, exact: true },
          check(r) { if (r.w === w && r.n === n && r.d === d) return { ok: true }; if ((r.w || 0) * r.d + r.n === N && r.d === d) return { ok: false, tag: 'compute', why: 'Same amount, but take out every whole you can.' }; return { ok: false, tag: 'no-picture' }; },
        };
      }
      const answer = { n: N, d };
      return {
        part: 'frac', big: true, level, ask: `{${w} ${n}/${d}} = {?/${d}}`, fix: { d }, answer, exact: true,
        pic: { kind: 'bars', rows: Array.from({ length: w + 1 }, (_, i) => ({ n: i < w ? d : n, d, tone: 'a' })) }, story,
        work: [`Each whole is ${d} ${ths(d)}.`, `${w} wholes are ${w} × ${d} = ${w * d} ${ths(d)}.`],
        last: { ask: `${w * d} + ${n} = how many ${ths(d)}?  {?/${d}}`, fix: { d }, answer, exact: true },
        check(r) { if (r.n === N) return { ok: true }; if (r.n === w + n) return { ok: false, tag: 'no-picture', why: `Each whole is ${d} ${ths(d)}, not 1.` }; if (r.n === w * n) return { ok: false, tag: 'no-picture' }; return { ok: false, tag: 'compute' }; },
      };
    },
  },
];

export { simp };
