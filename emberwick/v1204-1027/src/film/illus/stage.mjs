// Sola's stage. Pictures hang side by side and one line of words runs under them. A word either fits a
// picture or it doesn't, and the stage says so at once with a seal on each picture. The kid's work is to
// find words that fit both, then stretch them when a new picture is hung (the words climb from "a squirrel"
// to "someone"). Everything the stage shows comes from the lesson script, so a new pair of stories is a
// few lines of text.
//
//   DO hang [add]            - st-squirrel = the squirrel        hang pictures (add keeps the ones up)
//   DO line | A / ? / B      the words, cut into parts; ? is an empty part
//   DO try slot=1 fits=a | A squirrel          the mentor tries a word; fits says which pictures it is true of
//   DO pick slot=2 | prompt  - word => a : why it only fits a    * the word that fits all    - hint: a parallel story
//   DO stretch | prompt      - 1: word => c : why    * 1: word    - hint 1: a parallel story   (any number of parts)
//   DO map pic=b from=a:890,735 | prompt       - 810,620 the berries => why not    * 1010,500 its belly
//   DO glow / DO clear

import { glow, GOLD } from '../film.mjs';
import { image, el } from '../../core/stage.mjs';
import { sfx } from '../../core/audio.mjs';
import { log } from '../../core/save.mjs';
import { setLive } from '../../core/robot.mjs';

const CX = 800, KEYS = 'abcd', RATIO = 9 / 16, ROPE_TOP = 186;

function layout(n) {
  if (n <= 1) return [{ x: CX, y: 384, w: 540 }];
  if (n === 2) return [{ x: CX - 222, y: 388, w: 408 }, { x: CX + 222, y: 388, w: 408 }];
  const w = 300, dx = 164, top = 292, bot = 496;
  if (n === 3) return [{ x: CX - dx, y: top, w }, { x: CX + dx, y: top, w }, { x: CX, y: bot, w }];
  return [{ x: CX - dx, y: top, w }, { x: CX + dx, y: top, w }, { x: CX - dx, y: bot, w }, { x: CX + dx, y: bot, w }];
}
const bare = (s) => String(s).replace(/[.,]+$/, '');

function make(L, a = {}) {
  const film = L.film;
  const S = { t: 0, last: 0, pics: [], line: [], banner: null, threads: [], mark: null, gold: 0, gain: a.gain ?? 0.1 };
  const all = () => S.pics.map((p) => p.key).join('');
  const chips = () => L.root().querySelector('.chips');

  // ---------- the pictures ----------
  function rect(p) { const h = p.w * RATIO; return { x: p.x - p.w / 2, y: p.y - h / 2, w: p.w, h }; }
  function under(g, t, f, lights) {
    const dt = Math.min(0.05, Math.max(0, t - S.last)); S.last = t; S.t = t;
    for (const p of S.pics) {
      if (p.shake > 0) p.shake = Math.max(0, p.shake - dt * 2.2);
      const r = rect(p), sway = Math.sin(t * 0.7 + p.seed) * 1.6 * (1 - p.shake) + Math.sin(t * 44) * 9 * p.shake * p.shake;
      const [sx, sy, z] = f.screen(r.x + sway, r.y, 1), w = r.w * z, h = r.h * z * p.drop, m = image(p.img);
      // a picture in the lower row hangs from the rods of the row above it, not through their pictures
      const above = S.pics.filter((q) => q !== p && q.y < p.y - 60).map((q) => rect(q).y + rect(q).h * q.drop);
      const [, ropeY] = f.screen(0, above.length ? Math.max(...above) : ROPE_TOP, 1);
      g.save(); g.globalAlpha = p.alpha;
      // ropes up into the dark of the stage, and the picture's shadow on the back wall
      g.strokeStyle = 'rgba(196,160,104,.8)'; g.lineWidth = 2.4 * z;
      for (const k of [0.1, 0.9]) { g.beginPath(); g.moveTo(sx + w * k - sway * 0.6, ropeY); g.lineTo(sx + w * k, sy - 6 * z); g.stroke(); }
      g.fillStyle = 'rgba(2,4,18,.5)'; g.fillRect(sx + 9 * z, sy + 11 * z, w, h);
      if (m && h > 2) {
        g.drawImage(m, 0, 0, m.width, m.height * p.drop, sx, sy, w, h);
        g.strokeStyle = 'rgba(232,196,120,.95)'; g.lineWidth = 3.5 * z; g.strokeRect(sx + 1.75 * z, sy + 1.75 * z, w - 3.5 * z, h - 3.5 * z);
        g.strokeStyle = 'rgba(60,34,10,.55)'; g.lineWidth = 1.2 * z; g.strokeRect(sx + 5 * z, sy + 5 * z, w - 10 * z, h - 10 * z);
      }
      // the rods the canvas rolls on
      const rod = (y, over) => { const gr = g.createLinearGradient(0, y - 7 * z, 0, y + 7 * z); gr.addColorStop(0, '#c99a55'); gr.addColorStop(0.5, '#8a5a26'); gr.addColorStop(1, '#4a2c10'); g.fillStyle = gr; g.beginPath(); g.roundRect(sx - over * z, y - 6.5 * z, w + over * 2 * z, 13 * z, 6.5 * z); g.fill(); g.fillStyle = '#e2b56a'; for (const xx of [sx - over * z, sx + w + over * z]) { g.beginPath(); g.arc(xx, y, 8.5 * z, 0, 6.28); g.fill(); } };
      rod(sy, 11); rod(sy + h, 6);
      // its name, on a tag tied to the lower rod
      if (p.name && p.drop > 0.95) {
        g.font = `600 ${Math.round((S.pics.length > 2 ? 17 : 19) * z)}px Fraunces, serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
        const tw = g.measureText(p.name).width + 26 * z, tx = sx + w / 2, ty = sy + h + (S.pics.length > 2 ? 4 : 23) * z;
        g.fillStyle = 'rgba(247,236,208,.96)'; g.beginPath(); g.roundRect(tx - tw / 2, ty - 14 * z, tw, 28 * z, 8 * z); g.fill();
        g.fillStyle = '#3a2206'; g.fillText(p.name, tx, ty + 1);
      }
      g.restore();
      // footlights: each picture is lit, whatever the night is doing
      lights.push({ x: sx + w / 2, y: sy + h / 2, r: w * 0.86, power: 0.95 * p.drop * p.alpha, veilOnly: true });
    }
  }
  function over(g, t, f) {
    const z = f.view().z;
    // a gold thread between two parts that match
    for (const th of S.threads) {
      const [x1, y1] = f.screen(th.a[0], th.a[1], 1), [x2, y2] = f.screen(th.b[0], th.b[1], 1), k = th.k;
      const mx = (x1 + x2) / 2, my = Math.min(y1, y2) - 70 * z;
      g.save(); g.lineCap = 'round'; g.setLineDash([2000]); g.lineDashOffset = 2000 * (1 - k) + 0.01;
      g.strokeStyle = 'rgba(255,196,96,.35)'; g.lineWidth = 11 * z; g.beginPath(); g.moveTo(x1, y1); g.quadraticCurveTo(mx, my, x2, y2); g.stroke();
      g.strokeStyle = 'rgba(255,236,180,.98)'; g.lineWidth = 3.4 * z; g.beginPath(); g.moveTo(x1, y1); g.quadraticCurveTo(mx, my, x2, y2); g.stroke();
      g.restore();
      glow(g, x1, y1, 30 * z, 0.7, GOLD); if (k > 0.98) glow(g, x2, y2, 30 * z, 0.7, GOLD);
    }
    if (S.mark) { const [x, y] = f.screen(S.mark[0], S.mark[1], 1), pulse = 1 + 0.12 * Math.sin(t * 4); glow(g, x, y, 46 * z * pulse, 0.55, GOLD); g.strokeStyle = 'rgba(255,236,180,.95)'; g.lineWidth = 3.5 * z; g.beginPath(); g.arc(x, y, 24 * z * pulse, 0, 6.28); g.stroke(); }
    // the seal on each picture: these words fit it, or they don't
    for (const p of S.pics) {
      if (!p.stamp || p.sm < 0.02) continue;
      const r = rect(p), [sx, sy] = f.screen(r.x + r.w - 30, r.y + 30, 1), k = p.sm, pop = k < 1 ? 1 + 0.5 * Math.sin(k * Math.PI) : 1, R = 27 * z * pop * Math.min(1, k * 1.4);
      const ok = p.stamp > 0;
      glow(g, sx, sy, R * 2.4, 0.5 * k, ok ? '150,235,170' : '255,140,110');
      g.fillStyle = ok ? '#2f9d5c' : '#b8442e'; g.beginPath(); g.arc(sx, sy, R, 0, 6.28); g.fill();
      g.strokeStyle = 'rgba(255,248,230,.95)'; g.lineWidth = 2.6 * z; g.beginPath(); g.arc(sx, sy, R - 4 * z, 0, 6.28); g.stroke();
      g.lineWidth = 5.2 * z; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath();
      if (ok) { g.moveTo(sx - R * 0.42, sy + R * 0.02); g.lineTo(sx - R * 0.1, sy + R * 0.36); g.lineTo(sx + R * 0.46, sy - R * 0.34); }
      else { g.moveTo(sx - R * 0.34, sy - R * 0.34); g.lineTo(sx + R * 0.34, sy + R * 0.34); g.moveTo(sx + R * 0.34, sy - R * 0.34); g.lineTo(sx - R * 0.34, sy + R * 0.34); }
      g.stroke();
    }
    if (S.gold > 0.02) for (const p of S.pics) { const r = rect(p), [x, y, zz] = f.screen(p.x, p.y, 1); glow(g, x, y, r.w * 0.8 * zz, 0.34 * S.gold * (0.85 + 0.15 * Math.sin(t * 2 + p.seed)), GOLD); }
  }

  async function seal(fits) {
    const set = String(fits ?? '');
    let allFit = true;
    for (const p of S.pics) { const ok = set.includes(p.key); if (!ok) allFit = false; p.stamp = ok ? 1 : -1; p.sm = 0; if (!ok) p.shake = L.fast ? 0 : 1; L.tw(p, { sm: 1 }, 0.32, 'out'); }
    if (!L.fast) (allFit ? sfx.line : sfx.dim)?.();
    S.banner?.classList.toggle('fits', allFit);
    await L.wait(0.4);
    return allFit;
  }
  const unseal = () => { for (const p of S.pics) { p.stamp = 0; p.sm = 0; } S.banner?.classList.remove('fits'); };

  // ---------- the line of words ----------
  function render() {
    if (!S.banner) { S.banner = el('div', { class: 'storyline' }); L.root().appendChild(S.banner); }
    const fits = S.banner.classList.contains('fits');
    const len = S.line.reduce((n, c) => n + (c.blank ? 8 : c.text.length + 2), 0);
    S.banner.className = 'storyline' + (fits ? ' fits' : '') + (len > 84 ? ' xlong' : len > 62 ? ' long' : ''); S.banner.innerHTML = '';
    S.line.forEach((c, i) => {
      const attrs = { class: 'ck' + (c.blank ? ' blank' : '') + (c.hot ? ' hot' : '') + (c.bad ? ' bad' : '') + (c.tap ? ' tap' : '') + (c.pulse ? ' pulse' : ''), text: c.blank ? '' : c.text };
      if (c.tap) attrs.onclick = () => c.tap(i);
      c.el = el(c.tap ? 'button' : 'span', attrs); S.banner.appendChild(c.el);
    });
  }
  function reward() {
    const h = film.hand; if (!h || h.up < 0.05) return;
    h.flare = 0.5; L.tw(h, { power: Math.min(1, h.power + S.gain) }, 0.8, 'out');
    film.sparks.burst(h.x, h.pos(film.t).ringY + 150, 20, GOLD); sfx.relight?.();
  }
  const readOpts = (opts) => opts.map((o) => { let fits = all(), reply = o.reply; if (!o.right) { const m = String(o.reply || '').match(/^([a-d]*)\s*:\s*(.*)$/); fits = m ? m[1] : ''; reply = m ? m[2] : o.reply; } return { text: o.text, right: o.right, fits, reply }; });

  // The kid tries words in one part of the line until one fits every picture. A word that fits only some
  // pictures is not a wrong answer to be ashamed of: the seals show what it fits, and the mentor says why.
  // After two tries the mentor's puppet tells a parallel story, and the fitting word glows.
  async function choose(slot, options, hint, prompt) {
    const c = S.line[slot], right = options.find((o) => o.right);
    if (L.fast) { c.text = right.text; c.blank = false; c.bad = false; render(); return; }
    c.hot = true; render(); L.capHide(); L.bar(prompt);
    const box = chips(); box.innerHTML = ''; box.className = 'chips stagechips' + (options.some((o) => o.text.length > 24) ? ' wide' : '');
    let tries = 0, lock = false, hinted = false;
    await new Promise((res) => {
      let hand;
      // the hint is never the answer: it is the same story told again with other things, by one of the puppets
      const tell = async () => {
        hinted = true; askBtn?.remove(); box.classList.add('hide'); L.bar(null);
        const parts = hint.split(/\s+\/\/\s+/);
        for (let i = 0; i < parts.length; i++) await L.say(L.mentor || 'sola', parts[i], { pose: i ? 'tell' : 'think' });
        L.pose?.(L.mentor || 'sola', 'listen'); L.capHide(); box.classList.remove('hide'); L.bar('That was the same story again. Now find the word.');
      };
      const btns = options.map((o) => { const b = el('button', { class: 'chipbtn', html: `<span>${bare(o.text)}</span>`, onclick: async () => {
        if (lock || b.disabled) return; lock = true; tries++; sfx.pick();
        btns.forEach((x) => x.classList.remove('picked', 'pulse')); b.classList.add('picked');
        unseal(); c.text = o.text; c.blank = false; c.bad = false; render();
        await L.wait(0.3); await seal(o.fits);
        log('answer', { lesson: L.id, beat: 'story-word', slot: slot + 1, ok: o.right ? 1 : 0, pick: o.text, tries, hinted: hinted ? 1 : 0 });
        if (o.right) { btns.forEach((x) => { x.disabled = true; }); askBtn?.remove(); c.hot = false; render(); S.banner.classList.add('fits'); reward(); L.bar(`"${bare(o.text)}" is true of ${S.pics.length === 2 ? 'both' : 'every one'}.`); await L.wait(1.5); res(); return; }
        c.bad = true; render(); b.disabled = true; b.classList.remove('picked'); b.classList.add('tried');
        L.bar(o.reply || `"${bare(o.text)}" doesn't fit every picture. Try another.`);
        if (hint && !hinted) { await L.wait(2.6); await tell(); }
        else if (tries >= 2) btns.find((x, i) => options[i].right)?.classList.add('pulse');
        lock = false; setLive(hand);
      } }); return b; });
      const askBtn = hint ? el('button', { class: 'chipbtn hintbtn', html: '<span>Tell me a same story</span>', onclick: async () => { if (lock) return; lock = true; sfx.tap(); await tell(); lock = false; setLive(hand); } }) : null;
      box.append(...btns); if (askBtn) box.append(askBtn);
      hand = (ok) => { setLive(hand); if (lock) return; const i = !ok && tries === 0 ? options.findIndex((o) => !o.right) : options.findIndex((o) => o.right); btns[i].click(); };
      setLive(hand);
    });
    setLive(null); box.className = 'chips hide'; box.innerHTML = ''; L.bar(null);
  }

  const steps = {
    async hang(b) {
      const add = b.pos.includes('add');
      S.threads = []; S.mark = null; unseal(); L.tw(S, { gold: 0 }, 0.3);
      if (!add && S.pics.length) { await Promise.all(S.pics.map((p) => L.tw(p, { drop: 0, alpha: 0 }, 0.45, 'in'))); S.pics = []; }
      const news = (b.opts || []).map((o) => { const [img, name] = o.text.split(/\s*=\s*/); return { img, name: name || '' }; });
      const lay = layout(S.pics.length + news.length);
      S.pics.forEach((p, i) => L.tw(p, { x: lay[i].x, y: lay[i].y, w: lay[i].w }, 0.7, 'soft'));
      if (S.pics.length) await L.wait(0.5);
      for (const nw of news) { const i = S.pics.length, p = { key: KEYS[i], ...nw, ...lay[i], drop: 0, alpha: 1, shake: 0, stamp: 0, sm: 0, seed: i * 1.9 }; S.pics.push(p); if (!L.fast) sfx.page(); await L.tw(p, { drop: 1 }, 0.75, 'out'); await L.wait(0.15); }
    },
    async line(b) { unseal(); S.line = b.text.split(/\s+\/\s+/).map((t) => ({ text: t === '?' ? '' : t, blank: t === '?' })); render(); if (!L.fast) sfx.page(); await L.wait(0.3); },
    // the mentor shows the test: put a word in, and see which pictures it is true of
    async try(b) { const c = S.line[b.a.slot - 1]; unseal(); c.text = b.text; c.blank = false; c.bad = false; render(); await L.wait(0.55); const ok = await seal(b.a.fits); c.bad = !ok; render(); if (ok) S.banner.classList.add('fits'); await L.wait(b.a.hold ?? 0.9); },
    async pick(b) {
      const hint = (b.opts || []).find((o) => /^hint:/.test(o.text))?.text.replace(/^hint:\s*/, '');
      await choose(b.a.slot - 1, readOpts((b.opts || []).filter((o) => !/^hint:/.test(o.text))), hint, b.text || 'Find the word that is true of both pictures.');
    },
    // A new picture is up. Some of the words no longer fit it. Tap one, then find words wide enough for all.
    async stretch(b) {
      const by = {}, hints = {};
      for (const o of b.opts || []) { let m = o.text.match(/^hint\s+(\d):\s*(.*)$/); if (m) { hints[m[1] - 1] = m[2]; continue; } m = o.text.match(/^(\d):\s*(.*)$/); if (m) (by[m[1] - 1] ||= []).push({ ...o, text: m[2] }); }
      const newest = S.pics[S.pics.length - 1], left = new Set(Object.keys(by).map(Number));
      if (L.fast) { for (const s of left) await choose(s, readOpts(by[s])); return; }
      let first = true;
      while (left.size) {
        L.capHide(); L.bar(first ? (b.text || `Tap a part that is not true of ${newest.name}.`) : `Good. Tap another part that is not true of ${newest.name}.`);
        unseal(); let miss = 0;
        const slot = await new Promise((res) => {
          S.line.forEach((c, i) => { c.pulse = false; c.tap = () => {
            if (left.has(i)) { sfx.pick(); res(i); return; }
            miss++; sfx.dim?.(); c.el.classList.add('nope'); setTimeout(() => c.el?.classList.remove('nope'), 520);
            L.bar(`"${bare(c.text)}" is true of ${newest.name} too. Try another part.`);
            if (miss >= 2) { for (const s of left) { S.line[s].pulse = true; S.line[s].el.classList.add('pulse'); } }
          }; });
          render();
          const hand = () => { setLive(hand); S.line[[...left][0]].el.click(); }; setLive(hand);
        });
        setLive(null);
        S.line.forEach((c) => { delete c.tap; c.pulse = false; }); S.line[slot].bad = true; render();
        await seal(all().replace(newest.key, '')); await L.wait(0.7);
        await choose(slot, readOpts(by[slot]), hints[slot], `Find words that are true of every picture.`);
        left.delete(slot); first = false;
      }
      await seal(all());
    },
    // which part of this picture plays the same part as that one?
    async map(b) {
      const p = S.pics[KEYS.indexOf(b.a.pic)]; if (!p) return;
      const at = (pic, x, y) => { const r = rect(pic); return [r.x + (x / 1600) * r.w, r.y + (y / 900) * r.h]; };
      const from = String(b.a.from || '').match(/^([a-d]):(\d+),(\d+)$/);
      const src = from ? at(S.pics[KEYS.indexOf(from[1])], +from[2], +from[3]) : null;
      const spots = (b.opts || []).map((o) => { const m = o.text.match(/^(\d+),(\d+)\s+(.*)$/); return { xy: at(p, +m[1], +m[2]), label: m[3], right: o.right, reply: o.reply }; });
      const good = spots.find((s) => s.right);
      if (L.fast) { if (src) S.threads.push({ a: src, b: good.xy, k: 1 }); return; }
      unseal(); S.mark = src; L.capHide(); L.bar(b.text);
      await new Promise((res) => {
        const ys = spots.map((s) => s.xy[1]), top = Math.min(...ys), low = Math.max(...ys);
        const rings = spots.map((s) => { const [x, y] = film.screen(s.xy[0], s.xy[1], 1); const side = s.xy[1] === top ? 'up' : s.xy[1] === low ? 'dn' : 'rt'; const r = el('button', { class: 'ring small', 'aria-label': s.label, style: { left: x - 28 + 'px', top: y - 28 + 'px', width: '56px', height: '56px' }, onclick: async () => {
          log('answer', { lesson: L.id, beat: 'story-map', ok: s.right ? 1 : 0, pick: s.label });
          if (!s.right) { sfx.dim?.(); r.remove(); L.bar(s.reply || 'Look again.'); setLive(hand); return; }
          sfx.tap(); rings.forEach((x) => x.remove()); S.mark = null;
          if (src) { const th = { a: src, b: s.xy, k: 0 }; S.threads.push(th); await L.tw(th, { k: 1 }, 0.8, 'soft'); }
          sfx.line?.(); reward(); res();
        } }, el('span', { class: 'tag ' + side, text: s.label })); L.root().appendChild(r); return r; });
        const hand = (ok) => { setLive(hand); const i = spots.findIndex((s) => !!s.right === !!ok && rings[spots.indexOf(s)].isConnected); (rings[i >= 0 ? i : spots.indexOf(good)]).click(); }; setLive(hand);
      });
      setLive(null); L.bar(null);
    },
    // A question about the pictures, asked on the stage: the prompt sits up top, the answers along the bottom,
    // and the pictures and the words stay in view. A wrong answer gets its reason and goes grey.
    async ask(b) {
      const options = b.opts || [], right = options.findIndex((o) => o.right);
      if (L.fast) { L.vars.ok = true; return; }
      unseal(); L.capHide(); L.bar(b.text);
      const box = chips(); box.innerHTML = ''; box.className = 'chips stagechips wide';
      let tries = 0;
      await new Promise((res) => {
        const btns = options.map((o, i) => { const n = el('button', { class: 'chipbtn', html: `<span>${o.text}</span>`, onclick: () => {
          if (n.disabled) return; tries++; sfx.pick();
          log('answer', { lesson: L.id, beat: 'story-ask', line: b.line, ok: o.right ? 1 : 0, pick: i, tries });
          if (o.right) { btns.forEach((x) => { x.disabled = true; }); n.classList.add('picked'); sfx.line?.(); L.vars.ok = tries === 1; reward(); setTimeout(res, 700); return; }
          sfx.dim?.(); n.disabled = true; n.classList.add('tried'); L.bar(o.reply || 'Look again.'); setLive(hand);
        } }); return n; });
        box.append(...btns);
        const hand = (ok) => { setLive(hand); const i = !ok && tries === 0 ? options.findIndex((o) => !o.right) : right; btns[i].click(); };
        setLive(hand);
      });
      setLive(null); box.className = 'chips hide'; box.innerHTML = ''; L.bar(null);
      if (options[right].reply) await L.say(L.mentor || 'sola', options[right].reply, { pose: b.a.yes || 'proud' });
    },
    async glow() { await seal(all()); if (!L.fast) sfx.relight?.(); await L.tw(S, { gold: 1 }, 0.9, 'out'); },
    async seal(b) { await seal(b.a.fits ?? all()); },
    async unseal() { unseal(); },
    async clear() { unseal(); S.threads = []; S.mark = null; L.tw(S, { gold: 0 }, 0.3); S.banner?.remove(); S.banner = null; S.line = []; await Promise.all(S.pics.map((p) => L.tw(p, { drop: 0, alpha: 0 }, 0.45, 'in'))); S.pics = []; },
  };
  const leave = () => { S.banner?.remove(); S.banner = null; };
  return { under, over, steps, leave, state: S };
}

export default { make };
