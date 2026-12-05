// How the game behaves on this device. Kept beside the save, not in it, so starting over keeps the choice.
//
// The rule (Ted, 12/4): nothing a kid has to read goes by on a timer. Every line of the story waits for Next.
// "Play by itself" is a setting for a kid who wants the old film pace; it is off unless someone turns it on.
const K = 'emberwick.auto';
const q = new URLSearchParams(location.search);
let auto = q.has('auto') ? q.get('auto') !== '0' : localStorage.getItem(K) === '1';
export const isAuto = () => auto;
export function setAuto(v) { auto = !!v; try { localStorage.setItem(K, auto ? '1' : '0'); } catch { /* blocked */ } }
