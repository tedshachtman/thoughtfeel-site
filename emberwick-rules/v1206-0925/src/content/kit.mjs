// Small tools every idea file uses: numbers, fractions, seeded chance, and the little markup
// that turns "{3/4}" into a stacked fraction on the page and "three fourths" in the read-aloud.

export const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
export const lcm = (a, b) => (a / gcd(a, b)) * b;
export const simp = (n, d) => { const k = gcd(n, d) || 1; return { n: n / k, d: d / k }; };
export const same = (a, b) => a.n * b.d === b.n * a.d;                    // same amount?
export const val = (f) => ((f.w || 0) * f.d + f.n) / f.d;
export const improper = (f) => ({ n: (f.w || 0) * f.d + f.n, d: f.d });

// a seeded source of chance, so a problem can be made again from its seed (twins, tests)
export function rng(seed = (Math.random() * 2 ** 32) >>> 0) {
  let a = seed >>> 0;
  const next = () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const R = {
    seed,
    next,
    int: (lo, hi) => lo + Math.floor(next() * (hi - lo + 1)),
    pick: (arr) => arr[Math.floor(next() * arr.length)],
    chance: (p) => next() < p,
    shuffle: (arr) => { const a2 = arr.slice(); for (let i = a2.length - 1; i > 0; i--) { const j = Math.floor(next() * (i + 1)); [a2[i], a2[j]] = [a2[j], a2[i]]; } return a2; },
  };
  return R;
}

const PIECE = { 2: ['half', 'halves'], 3: ['third', 'thirds'], 4: ['fourth', 'fourths'], 5: ['fifth', 'fifths'], 6: ['sixth', 'sixths'], 7: ['seventh', 'sevenths'], 8: ['eighth', 'eighths'], 9: ['ninth', 'ninths'], 10: ['tenth', 'tenths'], 12: ['twelfth', 'twelfths'], 14: ['fourteenth', 'fourteenths'], 15: ['fifteenth', 'fifteenths'], 16: ['sixteenth', 'sixteenths'], 18: ['eighteenth', 'eighteenths'], 20: ['twentieth', 'twentieths'], 21: ['twenty-first', 'twenty-firsts'], 24: ['twenty-fourth', 'twenty-fourths'], 30: ['thirtieth', 'thirtieths'], 36: ['thirty-sixth', 'thirty-sixths'], 40: ['fortieth', 'fortieths'], 100: ['hundredth', 'hundredths'] };
export const ths = (d) => (PIECE[d] ? PIECE[d][1] : d + 'ths');
export const th = (d) => (PIECE[d] ? PIECE[d][0] : d + 'th');
const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
export const word = (n) => WORDS[n] ?? String(n);
export const sayFrac = (n, d) => `${word(n)} ${n === 1 ? th(d) : ths(d)}`;

// {3/4} -> stacked fraction; {2 1/3} -> mixed number; {?/12} -> a blank over 12; *word* -> emphasis
export function rich(s) {
  return String(s)
    .replace(/\{(\d+) (\d+|\?)\/(\d+|\?)\}/g, (_, w, n, d) => `<span class="mx">${w}${fr(n, d)}</span>`)
    .replace(/\{(\d+|\?)\/(\d+|\?)\}/g, (_, n, d) => fr(n, d))
    .replace(/\*([^*]+)\*/g, '<em>$1</em>');
}
const fr = (n, d) => `<span class="fr"><span>${n === '?' ? '&nbsp;?&nbsp;' : n}</span><span>${d === '?' ? '&nbsp;?&nbsp;' : d}</span></span>`;

export function plain(s) {
  return String(s)
    .replace(/\{(\d+) (\d+)\/(\d+)\}/g, (_, w, n, d) => `${word(+w)} and ${sayFrac(+n, +d)}`)
    .replace(/\{(\d+)\/(\d+)\}/g, (_, n, d) => sayFrac(+n, +d))
    .replace(/\{\?\/(\d+)\}/g, (_, d) => `how many ${ths(+d)}`)
    .replace(/\{(\d+)\/\?\}/g, (_, n) => `${n} over what`)
    .replace(/[*{}]/g, '').replace(/<[^>]+>/g, ' ').replace(/=/g, ' equals ').replace(/\+/g, ' plus ').replace(/−/g, ' minus ').replace(/×/g, ' times ').replace(/÷/g, ' divided by ');
}

export const F = (n, d) => `{${n}/${d}}`;
