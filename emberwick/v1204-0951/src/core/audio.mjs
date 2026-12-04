// Sound, all made here: a night valley, and a soft struck note for every light that comes back.
// A run of relights climbs a scale, so a good round plays a tune. No fanfares and no fail sounds.

let ac = null, master = null, verb = null, amb = null;
let muted = localStorage.getItem('emberwick.mute') === '1' || new URLSearchParams(location.search).has('mute');
let run = 0, runAt = 0;

const SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24]; // pentatonic, in semitones above the root
const ROOT = 293.66; // D4

function impulse(seconds = 2.6) {
  const n = ac.sampleRate * seconds, b = ac.createBuffer(2, n, ac.sampleRate);
  for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2.6); }
  return b;
}

export function unlock() {
  if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
  try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
  master = ac.createGain(); master.gain.value = muted ? 0 : 0.9; master.connect(ac.destination);
  verb = ac.createConvolver(); verb.buffer = impulse();
  const wet = ac.createGain(); wet.gain.value = 0.32; verb.connect(wet); wet.connect(master);
  ambience();
}

function out(node, send = 0.5) { node.connect(master); const s = ac.createGain(); s.gain.value = send; node.connect(s); s.connect(verb); }

function tone(freq, { at = 0, dur = 1.2, type = 'sine', vol = 0.2, attack = 0.005, send = 0.6 } = {}) {
  if (!ac) return;
  const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); out(g, send); o.start(t); o.stop(t + dur + 0.05);
}

const hz = (semi) => ROOT * Math.pow(2, semi / 12);

export const sfx = {
  // a light comes back: a struck glass note, one step higher each time in a run
  relight() {
    if (!ac) return;
    const now = performance.now();
    run = now - runAt < 45000 ? run + 1 : 0; runAt = now;
    const s = SCALE[run % SCALE.length] + (run >= SCALE.length ? 12 : 0);
    tone(hz(s), { dur: 1.8, vol: 0.2 }); tone(hz(s) * 2, { dur: 1.1, vol: 0.07, type: 'triangle' }); tone(hz(s) * 3.01, { dur: 0.5, vol: 0.03 });
    whoosh(0.25, 900, 2600);
  },
  owned() { [0, 4, 7, 12, 16].forEach((s, i) => tone(hz(s + 12), { at: i * 0.09, dur: 2.2, vol: 0.12 })); },
  kindle() { [0, 7, 12].forEach((s, i) => tone(hz(s), { at: i * 0.14, dur: 2.4, vol: 0.16 })); whoosh(0.5, 500, 3200); },
  // a miss: low, soft, short. It says "not yet", never "wrong".
  dim() { run = 0; tone(hz(-12), { dur: 0.7, vol: 0.12, type: 'triangle', send: 0.8 }); },
  tap() { tone(hz(12), { dur: 0.08, vol: 0.05, type: 'triangle', send: 0.1 }); },
  pick() { tone(hz(7), { dur: 0.12, vol: 0.06, type: 'triangle', send: 0.2 }); },
  page() { whoosh(0.18, 1800, 600, 0.05); },
  line() { tone(hz(16), { dur: 0.5, vol: 0.08 }); },
  talk(seed = 0) { tone(hz([0, 2, 4, 7][seed % 4] - 5), { dur: 0.09, vol: 0.035, type: 'triangle', send: 0.1 }); },
  bell() { [0, 12, 19].forEach((s) => tone(hz(s - 12), { dur: 4, vol: 0.12, send: 1 })); },
};

function noise(seconds) {
  const n = ac.sampleRate * seconds, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  const src = ac.createBufferSource(); src.buffer = b; return src;
}

function whoosh(dur, f0, f1, vol = 0.08) {
  if (!ac) return;
  const t = ac.currentTime, src = noise(dur + 0.1), f = ac.createBiquadFilter(), g = ac.createGain();
  f.type = 'bandpass'; f.Q.value = 1.2; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + dur * 0.3); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f); f.connect(g); out(g, 0.5); src.start(t); src.stop(t + dur + 0.1);
}

// wind that comes and goes, and crickets
function ambience() {
  amb = ac.createGain(); amb.gain.value = 0.5; amb.connect(master);
  const wind = noise(8); wind.loop = true;
  const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420;
  const wg = ac.createGain(); wg.gain.value = 0.05;
  const lfo = ac.createOscillator(), lg = ac.createGain(); lfo.frequency.value = 0.07; lg.gain.value = 0.035; lfo.connect(lg); lg.connect(wg.gain); lfo.start();
  wind.connect(lp); lp.connect(wg); wg.connect(amb); wind.start();
  const chirp = () => {
    if (!ac) return;
    const base = 3900 + Math.random() * 500, t0 = ac.currentTime + 0.05, n = 2 + ((Math.random() * 3) | 0);
    for (let i = 0; i < n; i++) {
      const o = ac.createOscillator(), g = ac.createGain(), t = t0 + i * 0.075;
      o.frequency.value = base; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.012, t + 0.01); g.gain.linearRampToValueAtTime(0, t + 0.045);
      o.connect(g); g.connect(amb); o.start(t); o.stop(t + 0.06);
    }
    setTimeout(chirp, 500 + Math.random() * 2600);
  };
  chirp();
}

export function ambient(level) { if (amb) amb.gain.linearRampToValueAtTime(level, ac.currentTime + 0.8); }
export function setMuted(m) { muted = m; localStorage.setItem('emberwick.mute', m ? '1' : '0'); if (master) master.gain.value = m ? 0 : 0.9; }
export const isMuted = () => muted;

// reading aloud: recorded narration when a clip exists, the device's own voice until then
export function speak(text) {
  try {
    speechSynthesis.cancel();
    if (muted) return;
    const u = new SpeechSynthesisUtterance(text.replace(/<[^>]+>/g, ' '));
    u.rate = 0.95; u.pitch = 1;
    speechSynthesis.speak(u);
  } catch { /* no voice on this device */ }
}
export function hush() { try { speechSynthesis.cancel(); } catch { /* */ } }
