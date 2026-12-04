// Lesson scripts are plain text in the keyword style of Ted's class scripts, read top to bottom like a
// screenplay. One beat a line:
//
//   KEYWORD word word key=value key=1,2,3 | the words spoken or shown
//     - an option                 => what the mentor says back
//     * the right option          -> a block to run
//
//   BLOCK name ... END   a run of beats that a choice can jump to
//   # a note to whoever reads the script
//
// LESSON, TITLE, MENTOR, CRAFT, PHRASE and IDEAS at the top describe the lesson.

const META = ['LESSON', 'TITLE', 'MENTOR', 'CRAFT', 'PHRASE', 'IDEAS', 'ART'];

function value(v) {
  if (/^-?(\d+(\.\d+)?|\.\d+)$/.test(v)) return Number(v);
  if (/^-?[\d.]+(,-?[\d.]+)+$/.test(v)) return v.split(',').map(Number);
  return v;
}

export function parse(text) {
  const meta = {}, beats = [], blocks = {}, stack = [];
  let cur = beats, n = 0;
  for (const raw of text.split('\n')) {
    n++;
    const t = raw.trim();
    if (!t || t.startsWith('#')) continue;
    if (/^[-*]\s/.test(t)) {
      const last = cur[cur.length - 1];
      if (!last) throw new Error(`line ${n}: an option with no beat above it`);
      let body = t.slice(2).trim(), reply = null, block = null;
      let m = body.match(/^(.*?)\s*=>\s*(.*)$/); if (m) { body = m[1]; reply = m[2]; }
      m = body.match(/^(.*?)\s*->\s*(\S+)$/); if (m) { body = m[1]; block = m[2]; }
      (last.opts ||= []).push({ text: body, right: t[0] === '*', reply, block });
      continue;
    }
    const bar = t.indexOf(' | ');
    const head = bar >= 0 ? t.slice(0, bar) : t.replace(/\s*\|$/, '');
    const words = bar >= 0 ? t.slice(bar + 3).trim() : '';
    const toks = head.split(/\s+/), key = toks.shift().toUpperCase();
    const a = {}, pos = [];
    for (const tok of toks) { const i = tok.indexOf('='); if (i > 0) a[tok.slice(0, i)] = value(tok.slice(i + 1)); else pos.push(tok); }
    if (key === 'BLOCK') { stack.push(cur); cur = blocks[pos[0]] = []; continue; }
    if (key === 'END') { cur = stack.pop() || beats; continue; }
    if (META.includes(key)) { meta[key.toLowerCase()] = words || pos.join(' '); continue; }
    cur.push({ key, pos, a, text: words, line: n });
  }
  return { meta, beats, blocks };
}

// every piece of art a script names, so it can be loaded before the first frame
export function artOf(script, people) {
  const names = new Set((script.meta.art || '').split(/\s+/).filter(Boolean));
  const walk = (list) => { for (const b of list) {
    if (b.key === 'SHOT' && b.pos[0]) names.add(b.pos[0]);
    if (b.key === 'PROP' && b.a.img) names.add(b.a.img);
    if ((b.key === 'ENTER' || b.key === 'SAY' || b.key === 'POSE') && people[b.pos[0]]) for (const p of Object.values(people[b.pos[0]].poses || {})) names.add(p.img);
  } };
  walk(script.beats); Object.values(script.blocks).forEach(walk);
  return [...names];
}
