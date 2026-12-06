// Voices. Each spoken line of a lesson can have a recording, made ahead of time by tools/voice.mjs and
// listed in voice/<lesson>/index.json as { key: seconds }. If a line has none, the caption carries it alone.

const books = new Map();
let playing = null, muted = new URLSearchParams(location.search).has('mute');

export const lineKey = (who, text) => { let h = 2166136261; const s = who + '|' + text; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); };

export async function loadVoices(lesson) {
  if (books.has(lesson)) return;
  try { const r = await fetch(`voice/${lesson}/index.json`, { cache: 'no-store' }); books.set(lesson, r.ok ? await r.json() : {}); } catch { books.set(lesson, {}); }
}

// starts the recording if there is one; returns { seconds } so the caption can keep time, or null
export function speakLine(lesson, who, text) {
  hushVoice();
  const key = lineKey(who, text), secs = books.get(lesson)?.[key];
  if (!secs) return null;
  if (!muted) { playing = new Audio(`voice/${lesson}/${key}.mp3`); playing.play().catch(() => {}); }
  return { seconds: secs };
}
export function hushVoice() { if (playing) { playing.pause(); playing = null; } }
