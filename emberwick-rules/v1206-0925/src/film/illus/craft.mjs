// The kit the strategy lessons are filmed with. Not one world but a box of living things a script can put
// into any painted place and move: pictures hung on a line, words that write themselves, a rope number line
// with lanterns on it, an idea bubble that swallows parts, a jar of oil, a row of lamps, slips of paper,
// a thought cloud. Every thing has a name; DO <step> <name> moves it.
//
//   DO pic coins img=st-coins at=520,330 w=520 rot=-2 | Monday        a painted card, dropped in on its pin
//   DO write sum at=300,200 size=72 color=chalk w=900 | 1/2 + 1/3      words that write themselves
//   DO thread a b                                                      a gold thread drawn from one thing to another
//   DO orb idea at=800,360 r=130 | the nests                           an idea bubble
//   DO part idea from=420,560 | made to someone                        the words go into it, dissolve, and the bubble changes
//   DO pass idea from=420,560 | made to someone                        the words go past it: it was not being looked at
//   DO gaze idea       DO gaze past idea       DO gaze off             where attention is (four corner marks)
//   DO link a b | builds                                               a link between two bubbles, with its words (snap: it lets go like a rubber band)
//   DO loose a b c     DO tight a b c                                  bubbles that are not linked drift apart
//   DO way w1 n=1 at=640,290 tag=shape,_size;and_color | A picture        one of the four ways of thinking about your best friend
//   DO rope line at=300,560 w=1000 parts=4 cut=12 mid=1                a rope between two posts, knotted in parts
//   DO pin line f=3/4 | 3/4                                            a lantern hung on the rope
//   DO jar oil at=800,700 h=380 w=230 parts=4 level=3/4                a jar of lamp oil
//   DO pour oil to=5/12 in=2.4        DO marks oil parts=12
//   DO lamps row at=500,420 n=3 gap=300     DO lamp row 2 | I could say it
//   DO slip s1 at=700,300 rot=3 | The floor is wet.                    a slip of paper, pinned
//   DO cloud mind at=800,330 w=640 h=420 tail=1400,760                 a thought cloud
//   DO waves voice at=1180,300                                         the rings of a voice
//   DO model m ...                                                     the causal model: lamps, threads, light (model.mjs)
//   DO glow name   DO dim name   DO shake name   DO move name to=x,y   DO spark name   DO off name   DO clear
import { image } from '../../core/stage.mjs';
import { glow, flick, AMBER, GOLD } from '../film.mjs';
import { sfx } from '../../core/audio.mjs';
import { modelKit } from './model.mjs';
import { drawIdea, drawWay, drawGaze } from './idea.mjs';

const SERIF = 'Fraunces, Georgia, serif';
const INK = { chalk: '246,241,226', ink: '62,42,24', gold: '255,226,150', moon: '214,222,255', red: '196,66,44', green: '176,226,150' };
const frac = (s) => { const [n, d] = String(s).split('/').map(Number); return d ? n / d : Number(s) || 0; };
const rr = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
let meter = null;
const measure = (font) => { meter = meter || document.createElement('canvas').getContext('2d'); meter.font = font; return meter; };

function wrap(text, font, width) {
  const m = measure(font), out = [];
  for (const para of String(text).split(' // ')) {
    let line = '';
    for (const w of para.split(' ')) { const t = line ? line + ' ' + w : w; if (line && m.measureText(t).width > width) { out.push(line); line = w; } else line = t; }
    out.push(line);
  }
  return out;
}

function make(L) {
  const film = L.film, T = [], by = {};
  const S = { t: 0 };
  const tw = (o, to, d, e) => L.tw(o, to, d, e), fast = () => L.fast;
  const add = (o) => { o.a = o.a ?? 1; o.s = o.s ?? 1; o.lit = o.lit ?? 0; o.dx = 0; o.dy = 0; o.seed = T.length * 1.37 + 0.4; if (by[o.id]) drop(by[o.id]); T.push(o); by[o.id] = o; return o; };
  const drop = (o) => { const i = T.indexOf(o); if (i >= 0) T.splice(i, 1); if (by[o.id] === o) delete by[o.id]; };
  const at = (b, d) => b.a.at || d;
  // where a thread ties on to a thing
  const center = (o) => (o.kind === 'jar' ? [o.x, o.y - o.h / 2] : o.kind === 'text' ? [o.x + (o.align === 'center' ? 0 : o.tw / 2), o.y + o.th / 2] : [o.x + o.dx, o.y + o.dy]);
  const halfW = (o) => (o.kind === 'pic' ? (o.w / 2 + 13) * o.s : o.kind === 'slip' ? o.w / 2 * o.s : o.kind === 'orb' ? o.r + 8 : o.kind === 'jar' ? o.w / 2 : o.kind === 'text' ? o.tw / 2 + 14 : 0);
  const halfH = (o) => (o.kind === 'pic' ? (o.h / 2 + 13) * o.s : o.kind === 'slip' ? o.h / 2 * o.s : o.kind === 'orb' ? o.r : o.kind === 'jar' ? o.h / 2 : o.kind === 'text' ? o.th / 2 : 0);
  // a thread ties on at the edge that faces the other thing (or at the top, for a thread that arches over)
  const anchor = (o, other, arch) => { const c = center(o); if (!other) return c; if (arch) return [c[0], c[1] - halfH(o)]; const dx = center(other)[0] - c[0]; return Math.abs(dx) > 80 ? [c[0] + Math.sign(dx) * halfW(o), c[1]] : [c[0], c[1] + Math.sign(center(other)[1] - c[1]) * halfH(o)]; };

  // ---------------------------------------------------------------- drawing, one kind at a time
  const D = {
    pic(g, o, t) {
      const im = image(o.img); if (!im) return;
      const w = o.w, h = o.h, m = 13, foot = o.label ? 54 : m;
      g.rotate(o.rot + Math.sin(t * 0.8 + o.seed) * 0.008 + o.swing);
      if (o.hang) { g.strokeStyle = 'rgba(40,28,20,.8)'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(-w * 0.3, -h / 2 - m); g.lineTo(-w * 0.34, -h / 2 - 900); g.moveTo(w * 0.3, -h / 2 - m); g.lineTo(w * 0.34, -h / 2 - 900); g.stroke(); }
      g.shadowColor = 'rgba(0,0,10,.55)'; g.shadowBlur = 26; g.shadowOffsetY = 12;
      g.fillStyle = '#f3e7cc'; rr(g, -w / 2 - m, -h / 2 - m, w + 2 * m, h + m + foot, 10); g.fill();
      g.shadowColor = 'transparent';
      // the painting, cropped to cover its window
      const k = Math.max(w / im.width, h / im.height), sw = w / k, sh = h / k;
      g.save(); rr(g, -w / 2, -h / 2, w, h, 5); g.clip();
      g.drawImage(im, (im.width - sw) * (o.cx ?? 0.5), (im.height - sh) * (o.cy ?? 0.5), sw, sh, -w / 2, -h / 2, w, h);
      if (o.lit > 0.01) { g.globalCompositeOperation = 'lighter'; g.fillStyle = `rgba(255,200,110,${0.16 * o.lit})`; g.fillRect(-w / 2, -h / 2, w, h); g.globalCompositeOperation = 'source-over'; }
      if (o.shade > 0.01) { g.fillStyle = `rgba(8,10,34,${0.62 * o.shade})`; g.fillRect(-w / 2, -h / 2, w, h); }
      g.restore();
      g.strokeStyle = 'rgba(70,48,24,.35)'; g.lineWidth = 1.5; rr(g, -w / 2, -h / 2, w, h, 5); g.stroke();
      if (o.label) { g.fillStyle = `rgba(${INK.ink},.92)`; g.font = `italic 600 30px ${SERIF}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(o.label, 0, h / 2 + foot / 2 + 1); }
      if (!o.hang) { g.fillStyle = '#b8862e'; g.beginPath(); g.arc(0, -h / 2 - m + 9, 7, 0, 6.28); g.fill(); g.fillStyle = 'rgba(255,240,190,.8)'; g.beginPath(); g.arc(-2, -h / 2 - m + 7, 2.4, 0, 6.28); g.fill(); }
      if (o.lit > 0.01) { g.strokeStyle = `rgba(255,222,150,${0.9 * o.lit})`; g.lineWidth = 5; g.shadowColor = `rgba(255,200,110,${o.lit})`; g.shadowBlur = 30; rr(g, -w / 2 - m, -h / 2 - m, w + 2 * m, h + m + foot, 10); g.stroke(); g.shadowColor = 'transparent'; }
    },
    text(g, o, t) {
      g.font = o.font; g.textBaseline = 'top'; g.textAlign = o.align;
      const col = INK[o.color] || INK.chalk, chalk = o.color === 'chalk' || !o.color;
      let left = Math.floor(o.n), part = o.n - left;
      o.lines.forEach((ln, i) => {
        if (left <= 0 && part <= 0) return;
        const y = i * o.lh, shown = ln.slice(0, left), next = ln[left];
        const x0 = o.align === 'center' ? -measure(o.font).measureText(ln).width / 2 : 0;
        g.textAlign = 'left';
        const put = (s, x, a) => {
          if (o.back) { g.strokeStyle = `rgba(6,8,26,${0.72 * a})`; g.lineWidth = o.size * 0.16; g.lineJoin = 'round'; g.strokeText(s, x, y); }
          g.fillStyle = `rgba(${col},${a})`; g.fillText(s, x, y);
          if (chalk) { g.fillStyle = `rgba(${col},${0.28 * a})`; g.fillText(s, x + 1.2, y + 1.4); }
        };
        if (o.glow > 0.01) { g.shadowColor = `rgba(255,214,130,${o.glow})`; g.shadowBlur = 26; }
        put(shown, x0, 1);
        if (next && left < ln.length) put(next, x0 + measure(o.font).measureText(shown).width, part);
        g.shadowColor = 'transparent';
        left -= ln.length; if (left < 0) { left = 0; part = 0; }
      });
      if (o.under > 0.01) { const w = o.tw * o.under; g.strokeStyle = `rgba(${INK.gold},.95)`; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); const x0 = o.align === 'center' ? -o.tw / 2 : 0; g.moveTo(x0, o.th + 8); g.quadraticCurveTo(x0 + w / 2, o.th + 20, x0 + w, o.th + 6); g.stroke(); }
      if (o.strike > 0.01) { const x0 = o.align === 'center' ? -o.tw / 2 : 0; g.strokeStyle = `rgba(${INK.red},.95)`; g.lineWidth = 8; g.lineCap = 'round'; g.beginPath(); g.moveTo(x0 - 10, o.th * 0.62); g.lineTo(x0 - 10 + (o.tw + 20) * o.strike, o.th * 0.38); g.stroke(); }
    },
    // a concept bubble (illus/idea.mjs): nothing is listed inside it; each part changes the whole bubble
    orb(g, o, t) { drawIdea(g, t, o.r, { name: o.label, parts: o.parts, pulse: o.pulse, focus: o.focus || 0, seed: o.seed }); },
    way(g, o, t) { drawWay(g, t, o); },
    gaze(g, o, t) { drawGaze(g, t, o.r, 1); },
    // words that were said while nobody was looking at the bubble: they go by
    drift(g, o) { g.font = `italic 600 ${o.fs}px ${SERIF}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = 'rgba(8,10,40,.95)'; g.shadowBlur = 10; g.fillStyle = 'rgba(255,240,205,1)'; g.fillText(o.text, 0, 0); g.shadowColor = 'transparent'; },
    rope(g, o, t) {
      const w = o.w, p = o.p, sag = 14;
      const yAt = (f) => sag * 4 * f * (1 - f) + Math.sin(t * 0.9 + f * 5 + o.seed) * 1.2;
      // posts
      for (const f of [0, 1]) { if (p < f * 0.98) continue; const x = f * w; g.fillStyle = '#5a3d22'; rr(g, x - 9, -70, 18, 150, 6); g.fill(); g.fillStyle = '#7a5630'; rr(g, x - 9, -70, 7, 150, 6); g.fill(); g.fillStyle = '#b8862e'; g.beginPath(); g.arc(x, -70, 12, 0, 6.28); g.fill(); }
      // the rope
      g.lineCap = 'round'; g.lineWidth = 9; g.strokeStyle = '#3d2a14'; g.beginPath(); for (let i = 0; i <= 60; i++) { const f = i / 60 * p; i ? g.lineTo(f * w, yAt(f) + 2) : g.moveTo(0, 2); } g.stroke();
      g.lineWidth = 6; g.strokeStyle = '#d9b77a'; g.beginPath(); for (let i = 0; i <= 60; i++) { const f = i / 60 * p; i ? g.lineTo(f * w, yAt(f)) : g.moveTo(0, 0); } g.stroke();
      g.textAlign = 'center'; g.textBaseline = 'top';
      // the fine cuts, then the knots
      if (o.cut && o.cutK > 0.01) for (let i = 1; i < o.cut; i++) { const f = i / o.cut; if (f > p) break; g.strokeStyle = `rgba(255,236,190,${0.85 * o.cutK})`; g.lineWidth = 3; g.beginPath(); g.moveTo(f * w, yAt(f) - 13 * o.cutK); g.lineTo(f * w, yAt(f) + 13 * o.cutK); g.stroke(); }
      for (let i = 0; i <= o.parts; i++) {
        const f = i / o.parts; if (f > p + 0.001) break;
        const x = f * w, y = yAt(f);
        if (i > 0 && i < o.parts) { g.fillStyle = '#3d2a14'; g.beginPath(); g.ellipse(x, y + 1, 9, 11, 0, 0, 6.28); g.fill(); g.fillStyle = '#e6c88e'; g.beginPath(); g.ellipse(x - 1, y - 1, 6.5, 8.5, 0, 0, 6.28); g.fill(); }
        const lab = i === 0 ? '0' : i === o.parts ? '1' : o.names && !o.pins.some((q) => Math.abs(q.f - f) < 0.03) ? `${i}/${o.parts}` : '';
        if (lab) { g.font = `600 ${i === 0 || i === o.parts ? 44 : 30}px ${SERIF}`; g.fillStyle = o.ink ? 'rgba(62,42,24,.95)' : 'rgba(255,244,214,.96)'; g.shadowColor = o.ink ? 'transparent' : 'rgba(4,6,24,.95)'; g.shadowBlur = 8; g.fillText(lab, x, (i === 0 || i === o.parts ? 92 : y + 22)); g.shadowColor = 'transparent'; }
      }
      if (o.mid > 0.01 && p > 0.5) { const x = w / 2, y = yAt(0.5); g.globalAlpha *= o.mid; g.strokeStyle = o.ink ? 'rgba(120,60,30,.9)' : 'rgba(200,214,255,.9)'; g.lineWidth = 3; g.setLineDash([7, 7]); g.beginPath(); g.moveTo(x, y - 120); g.lineTo(x, y + 60); g.stroke(); g.setLineDash([]); g.font = `italic 600 28px ${SERIF}`; g.fillStyle = o.ink ? 'rgba(120,60,30,.98)' : 'rgba(214,222,255,.98)'; g.shadowColor = o.ink ? 'transparent' : 'rgba(4,6,24,.95)'; g.shadowBlur = 8; g.textBaseline = 'bottom'; g.fillText('the middle', x, y - 126); g.textBaseline = 'top'; g.shadowColor = 'transparent'; g.globalAlpha /= o.mid; }
      // the lanterns hung on it
      for (const pin of o.pins) {
        const x = pin.f * w, y = yAt(pin.f), k = pin.k, sw = Math.sin(t * 1.6 + pin.f * 9) * 0.05 * (0.4 + pin.swing), dropY = (1 - k) * -260;
        g.save(); g.translate(x, y + dropY); g.rotate(sw); g.globalAlpha *= Math.min(1, k * 1.5);
        g.strokeStyle = '#2a1c10'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 22); g.stroke();
        const f = flick(t, pin.f * 7, 0.12), c = pin.color || AMBER;
        glow(g, 0, 52, 90, 0.55 * f, c); glow(g, 0, 52, 36, 0.9 * f, GOLD);
        g.fillStyle = '#3a2812'; rr(g, -15, 20, 30, 9, 3); g.fill(); rr(g, -13, 76, 26, 8, 3); g.fill();
        g.fillStyle = `rgba(${GOLD},.95)`; rr(g, -12, 29, 24, 47, 8); g.fill();
        g.fillStyle = 'rgba(255,255,255,.9)'; g.beginPath(); g.ellipse(0, 54, 5, 11, 0, 0, 6.28); g.fill();
        g.strokeStyle = '#3a2812'; g.lineWidth = 2; rr(g, -12, 29, 24, 47, 8); g.stroke();
        if (pin.label) { g.rotate(-sw); g.font = `700 34px ${SERIF}`; const tw2 = g.measureText(pin.label).width + 26; g.fillStyle = 'rgba(12,16,46,.88)'; rr(g, -tw2 / 2, -64, tw2, 46, 23); g.fill(); g.strokeStyle = `rgba(${c},.9)`; g.lineWidth = 2; g.stroke(); g.fillStyle = 'rgba(255,240,205,1)'; g.textBaseline = 'middle'; g.fillText(pin.label, 0, -40); g.textBaseline = 'top'; }
        g.restore();
      }
    },
    jar(g, o, t) {
      const w = o.w, h = o.h, x0 = -w / 2, lv = Math.max(0, Math.min(1, o.level)), inner = h - 26, top = -inner * lv - 8;
      glow(g, 0, -h * 0.4, w * 1.6, 0.34 * lv * flick(t, o.seed, 0.08));
      // the oil
      g.save(); rr(g, x0 + 8, -h + 8, w - 16, h - 14, 24); g.clip();
      const og = g.createLinearGradient(0, top, 0, 0); og.addColorStop(0, 'rgba(255,214,120,.96)'); og.addColorStop(1, 'rgba(226,128,36,.96)');
      g.fillStyle = og; g.beginPath(); g.moveTo(x0, 0); g.lineTo(x0, top);
      for (let i = 0; i <= 24; i++) { const f = i / 24; g.lineTo(x0 + f * w, top + Math.sin(t * 2.2 + f * 9) * (2 + o.slosh * 9) * Math.sin(f * 3.14)); }
      g.lineTo(x0 + w, 0); g.closePath(); g.fill();
      g.fillStyle = 'rgba(255,246,210,.5)'; g.fillRect(x0, top - 2, w, 5);
      g.restore();
      // the marks
      if (o.parts && o.markK > 0.01) for (let i = 1; i < o.parts; i++) { const y = -8 - inner * i / o.parts; g.strokeStyle = `rgba(40,26,12,${0.7 * o.markK})`; g.lineWidth = 2.5; g.beginPath(); g.moveTo(x0 + 10, y); g.lineTo(x0 + 10 + (w - 20) * o.markK, y); g.stroke(); }
      // the glass
      g.strokeStyle = 'rgba(214,230,255,.85)'; g.lineWidth = 5; rr(g, x0 + 4, -h + 4, w - 8, h - 6, 26); g.stroke();
      g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(x0 + 24, -h + 40); g.lineTo(x0 + 24, -h * 0.35); g.stroke();
      g.fillStyle = '#8a6a36'; rr(g, x0 - 6, -h - 14, w + 12, 20, 8); g.fill(); g.fillStyle = '#c79a4a'; rr(g, x0 - 6, -h - 14, w + 12, 8, 6); g.fill();
      if (o.tag) { g.font = `700 46px ${SERIF}`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = 'rgba(255,240,205,1)'; g.shadowColor = 'rgba(4,6,24,.95)'; g.shadowBlur = 10; g.fillText(o.tag, w / 2 + 22, top + 4); g.shadowColor = 'transparent'; g.strokeStyle = 'rgba(255,240,205,.8)'; g.lineWidth = 3; g.beginPath(); g.moveTo(w / 2 + 2, top + 4); g.lineTo(w / 2 + 16, top + 4); g.stroke(); }
    },
    lamps(g, o, t) {
      const lm = image('lantern'); if (!lm) return;
      const h = o.h, w = h * lm.width / lm.height;
      for (let i = 0; i < o.n; i++) {
        const x = (i - (o.n - 1) / 2) * o.gap, k = o.lit_[i], f = flick(t, i * 2.1, k < 0.5 ? 0.5 : 0.1), sw = Math.sin(t * 0.9 + i) * 0.02;
        g.save(); g.translate(x, 0); g.rotate(sw);
        if (k > 0.02) { glow(g, 0, h * 0.58, h * 2.2, 0.5 * k * f); glow(g, 0, h * 0.58, h * 0.9, 0.75 * k * f, GOLD); }
        g.filter = 'brightness(.34) saturate(.4)'; g.drawImage(lm, -w / 2, 0, w, h); g.filter = 'none';
        if (k > 0.01) { g.globalAlpha *= Math.min(1, k); g.drawImage(lm, -w / 2, 0, w, h); g.globalAlpha /= Math.min(1, k); }
        g.restore();
        const lab = o.labels[i]; if (lab) { g.font = `600 30px ${SERIF}`; g.textAlign = 'center'; g.textBaseline = 'top'; const ls = wrap(lab, g.font, o.gap - 30); g.shadowColor = 'rgba(4,6,24,.95)'; g.shadowBlur = 8; g.fillStyle = `rgba(255,244,214,${0.5 + 0.5 * k})`; ls.forEach((s, j) => g.fillText(s, x, h + 16 + j * 36)); g.shadowColor = 'transparent'; }
      }
    },
    slip(g, o, t) {
      g.rotate(o.rot + Math.sin(t * 0.7 + o.seed) * 0.006);
      const w = o.w, h = o.h;
      g.shadowColor = 'rgba(0,0,10,.5)'; g.shadowBlur = 16; g.shadowOffsetY = 7;
      g.fillStyle = o.tint || '#f6ecd2'; rr(g, -w / 2, -h / 2, w, h, 6); g.fill(); g.shadowColor = 'transparent';
      if (o.lit > 0.01) { g.strokeStyle = `rgba(255,214,130,${o.lit})`; g.lineWidth = 5; g.shadowColor = `rgba(255,200,110,${o.lit})`; g.shadowBlur = 24; rr(g, -w / 2, -h / 2, w, h, 6); g.stroke(); g.shadowColor = 'transparent'; }
      g.fillStyle = `rgba(${INK.ink},.95)`; g.font = o.font; g.textAlign = 'center'; g.textBaseline = 'middle';
      o.lines.forEach((s, j) => g.fillText(s, 0, (j - (o.lines.length - 1) / 2) * o.lh + 6));
      g.fillStyle = o.pin || '#c0392b'; g.beginPath(); g.arc(0, -h / 2 + 12, 8, 0, 6.28); g.fill(); g.fillStyle = 'rgba(255,255,255,.7)'; g.beginPath(); g.arc(-2.5, -h / 2 + 9.5, 2.6, 0, 6.28); g.fill();
    },
    cloud(g, o, t) {
      const w = o.w, h = o.h, puff = (x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, 6.28); g.fill(); };
      const body = (grow) => { rr(g, -w / 2 + 40 - grow, -h / 2 + 40 - grow, w - 80 + 2 * grow, h - 80 + 2 * grow, 90); g.fill(); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.28, bx = Math.cos(a) * (w / 2 - 50), by2 = Math.sin(a) * (h / 2 - 50), r = 62 + 14 * Math.sin(i * 2.3) + 4 * Math.sin(t * 0.9 + i) + grow; puff(bx, by2, r); } };
      g.fillStyle = 'rgba(190,205,255,.5)'; body(7);
      g.fillStyle = 'rgba(16,22,62,.93)'; body(0);
      if (o.tail) { const dx = o.tail[0] - o.x, dy = o.tail[1] - o.y; [[0.56, 26], [0.7, 18], [0.82, 12]].forEach(([f, r], i) => { const bob = Math.sin(t * 1.4 + i) * 4; g.fillStyle = 'rgba(190,205,255,.5)'; puff(dx * f, dy * f + bob, r + 4); g.fillStyle = 'rgba(16,22,62,.93)'; puff(dx * f, dy * f + bob, r); }); }
      if (o.label) { g.font = `italic 600 30px ${SERIF}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = 'rgba(200,214,255,.95)'; g.fillText(o.label, 0, -h / 2 + 34); }
    },
    waves(g, o, t) {
      for (let i = 0; i < 4; i++) { const k = ((t * 0.7 + i / 4) % 1), r = 30 + k * o.r; g.strokeStyle = `rgba(${INK.gold},${(1 - k) * 0.8})`; g.lineWidth = 5 * (1 - k) + 1; g.beginPath(); g.arc(0, 0, r, -0.9 + o.dir, 0.9 + o.dir); g.stroke(); }
    },
    thread(g, o, t, f) {
      const A = by[o.from], B2 = by[o.to]; if (!A || !B2) return;
      const [ax, ay] = f.screen(...anchor(A, B2, o.arch), 1), [bx, by3, z] = f.screen(...anchor(B2, A, o.arch), 1), mx = (ax + bx) / 2, my = o.arch ? Math.min(ay, by3) - o.arch * z : Math.max(ay, by3) + (o.sag ?? 90) * z;
      const pt = (u) => [(1 - u) * (1 - u) * ax + 2 * (1 - u) * u * mx + u * u * bx, (1 - u) * (1 - u) * ay + 2 * (1 - u) * u * my + u * u * by3];
      g.lineCap = 'round'; g.shadowColor = `rgba(${o.color},.9)`; g.shadowBlur = 16; g.strokeStyle = `rgba(${o.color},.95)`; g.lineWidth = 5 * z;
      g.beginPath(); for (let i = 0; i <= 40; i++) { const [x, y] = pt(i / 40 * o.p); i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); g.shadowColor = 'transparent';
      if (o.p > 0.98 && !o.still) for (let i = 0; i < 3; i++) { const [x, y] = pt((t * 0.35 + i / 3) % 1); glow(g, x, y, 18 * z, 0.9, GOLD); }
      if (o.label && o.p > 0.5) { const [x, y] = pt(0.5), a = Math.min(1, (o.p - 0.5) * 2); g.font = `italic 600 ${30 * z}px ${SERIF}`; g.textAlign = 'center'; g.textBaseline = 'middle'; const tw2 = g.measureText(o.label).width + 30 * z; g.fillStyle = `rgba(12,16,46,${0.9 * a})`; rr(g, x - tw2 / 2, y - 24 * z, tw2, 48 * z, 24 * z); g.fill(); g.strokeStyle = `rgba(${o.color},${0.9 * a})`; g.lineWidth = 2 * z; g.stroke(); g.fillStyle = `rgba(255,240,205,${a})`; g.fillText(o.label, x, y + 1); }
    },
  };

  function draw(g, t, f, lights) {
    for (const o of T) {
      if (o.a < 0.02) continue;
      if (o.kind === 'orb' || o.kind === 'jar' || (o.kind === 'pic' && o.lit > 0.05)) { const [x, y, z] = f.screen(o.x, o.y - (o.kind === 'jar' ? o.h * 0.4 : 0), 1); lights.push({ x, y, r: (o.kind === 'orb' ? o.r * 3 : 330) * z, power: (o.kind === 'jar' ? 0.5 * o.level : 0.35 + 0.4 * o.lit) * o.a, color: AMBER, core: 0, veilOnly: true }); }
      if (o.kind === 'lamps') for (let i = 0; i < o.n; i++) if (o.lit_[i] > 0.05) { const [x, y, z] = f.screen(o.x + (i - (o.n - 1) / 2) * o.gap, o.y + o.h * 0.6, 1); lights.push({ x, y, r: 420 * z, power: o.lit_[i] * o.a, color: AMBER, core: 0, veilOnly: true }); }
      if (o.kind === 'model') M.lights(o, f, lights);
      if (o.kind === 'rope') for (const p of o.pins) if (p.k > 0.5) { const [x, y, z] = f.screen(o.x + p.f * o.w, o.y + 50, 1); lights.push({ x, y, r: 260 * z, power: 0.7 * o.a, color: AMBER, core: 0, veilOnly: true }); }
    }
  }
  function over(g, t, f) {
    for (const o of T) {
      if (o.a < 0.01) continue;
      g.save(); g.globalAlpha = Math.min(1, o.a);
      if (o.kind === 'thread') D.thread(g, o, t, f);
      else { const [sx, sy, z] = f.screen(o.x + o.dx + (o.shake ? Math.sin(t * 46) * 9 * o.shake : 0), o.y + o.dy, 1); g.translate(sx, sy); g.scale(z * o.s, z * o.s); D[o.kind](g, o, t, f); }
      g.restore();
    }
  }
  function update(dt) { S.t += dt; for (const o of T) { if (o.kind === 'pic') { o.swingV += (-o.swing * 30 - o.swingV * 3.2) * dt; o.swing += o.swingV * dt; } if (o.kind === 'jar' && o.slosh > 0) o.slosh = Math.max(0, o.slosh - dt * 0.5); if (o.kind === 'orb') { if (o.pulse > 0) o.pulse = Math.max(0, o.pulse - dt * 1.6); if (o.loose > 0.001) { o.dx = Math.sin(S.t * 0.7 + o.seed * 3) * 26 * o.loose; o.dy = Math.cos(S.t * 0.9 + o.seed * 5) * 18 * o.loose - 12 * o.loose; } else if (o.loose != null) { o.dx *= 0.9; o.dy *= 0.9; } } if (o.kind === 'rope') for (const p of o.pins) p.swing = Math.max(0, p.swing - dt * 0.7); if (o.kind === 'model') M.update(o, dt); } }

  const need = (b) => { const o = by[b.pos[1]]; if (!o) console.warn(`craft: nothing called ${b.pos[1]} (line ${b.line})`); return o; };
  const burst = (o, n = 26) => { const [x, y] = film.screen(...anchor(o), 1); film.sparks.burst(x, y, n, GOLD); };

  const steps = {
    async pic(b) {
      const im = image(b.a.img), w = b.a.w ?? 460, h = b.a.h ?? Math.round(w * (b.a.tall ? 1.15 : 0.62)), p = at(b, [800, 380]);
      const o = add({ id: b.pos[1], kind: 'pic', img: b.a.img, x: p[0], y: p[1], w, h, rot: (b.a.rot ?? 0) * Math.PI / 180, label: b.text || '', hang: b.pos.includes('hang'), swing: 0, swingV: 0, cx: b.a.cx, cy: b.a.cy, shade: 0 });
      if (!im) console.warn(`craft: no picture ${b.a.img}`);
      if (fast()) return;
      if (b.pos.includes('pop')) { o.s = 0.2; o.a = 0; sfx.pick?.(); tw(o, { a: 1 }, 0.25); await tw(o, { s: 1 }, 0.55, 'back'); }
      else { o.dy = -760; o.swing = 0.16; sfx.page?.(); await tw(o, { dy: 0 }, 0.7, 'back'); }
      if (!b.pos.includes('nowait')) await L.wait(0.15);
    },
    async write(b) {
      const size = b.a.size ?? 60, font = `${b.a.weight ?? 600} ${size}px ${SERIF}`, p = at(b, [300, 200]), width = b.a.w ?? 1000, lines = wrap(b.text, font, width), m = measure(font);
      const o = add({ id: b.pos[1], kind: 'text', text: b.text, x: p[0], y: p[1], size, font, lines, lh: size * 1.22, color: b.a.color || 'chalk', align: b.pos.includes('center') ? 'center' : 'left', n: 0, back: b.pos.includes('back'), under: 0, strike: 0, glow: 0, tw: Math.max(...lines.map((s) => m.measureText(s).width)), th: lines.length * size * 1.22 });
      const total = lines.join('').length;
      if (fast() || b.pos.includes('now')) { o.n = total; return; }
      const p2 = tw(o, { n: total }, Math.max(0.35, total / (b.a.speed ?? 30)), 'lin'); sfx.line?.();
      if (!b.pos.includes('nowait')) await p2;
    },
    async under(b) { const o = need(b); if (o) await tw(o, { under: 1 }, 0.45, 'out'); },
    async strike(b) { const o = need(b); if (o) { sfx.dim?.(); await tw(o, { strike: 1 }, 0.4, 'out'); } },
    async thread(b) {
      const o = add({ id: b.a.id || `th${T.length}`, kind: 'thread', from: b.pos[1], to: b.pos[2], p: 0, color: INK[b.a.color] || INK.gold, sag: b.a.sag, arch: b.a.arch });
      if (!fast()) sfx.chirp?.();
      await tw(o, { p: 1 }, b.a.in ?? 0.8, 'io');
    },
    async orb(b) {
      const p = at(b, [800, 360]);
      const o = add({ id: b.pos[1], kind: 'orb', x: p[0], y: p[1], r: b.a.r ?? 130, label: b.text || '', parts: [], pulse: 0, focus: 0, loose: 0 });
      if (fast()) return;
      o.s = 0.1; o.a = 0; sfx.kindle?.(); tw(o, { a: 1 }, 0.4); await tw(o, { s: 1 }, 0.8, 'back');
    },
    // the words of one part go into the bubble, dissolve, and the bubble is a different bubble
    async part(b) {
      const o = need(b); if (!o) return;
      const from = b.a.from || [420, 560], p = { text: b.text, k: 0, fx: from[0] - o.x, fy: from[1] - o.y, fs: b.a.size ?? 32 };
      o.parts.push(p);
      if (fast()) { p.k = 1; return; }
      sfx.pick?.(); tw(o, { focus: 1 }, 0.3);
      await tw(p, { k: 0.72 }, b.a.in ?? 1.3, 'io');
      o.pulse = 1; sfx.relight?.(); burst(o, 14);
      await tw(p, { k: 1 }, 0.6, 'out'); if (!by.gaze) tw(o, { focus: 0 }, 0.5);
    },
    // the same words, said while looking past the bubble: they go by and nothing changes
    async pass(b) {
      const o = need(b); if (!o || fast()) return;
      const from = b.a.from || [420, 560], d = add({ id: `drift${T.length}`, kind: 'drift', x: from[0], y: from[1], text: b.text, fs: b.a.size ?? 32, a: 0 });
      sfx.talk?.(3); tw(d, { a: 1 }, 0.25);
      await tw(d, { x: o.x + (o.x - from[0]) * 0.25, y: o.y - o.r - 70 }, 1.0, 'io');
      tw(d, { a: 0 }, 0.6); await tw(d, { x: o.x + 380, y: o.y - o.r - 190 }, 0.9, 'in'); drop(d);
    },
    // attention: DO gaze name (go to it and hold), DO gaze past name (slide off it), DO gaze off
    async gaze(b) {
      if (b.pos[1] === 'off') { const q = by.gaze; if (q) { await tw(q, { a: 0 }, 0.3); drop(q); } for (const o of T) if (o.kind === 'orb') tw(o, { focus: 0 }, 0.3); return; }
      const past = b.pos[1] === 'past', o = by[past ? b.pos[2] : b.pos[1]]; if (!o) return;
      let q = by.gaze; const fresh = !q;
      if (fresh) { q = add({ id: 'gaze', kind: 'gaze', x: o.x, y: o.y, r: o.r, a: 0 }); T.splice(T.indexOf(q), 1); T.push(q); }
      if (fast()) { q.x = o.x; q.y = o.y; q.r = o.r; q.a = past ? 0 : 1; return; }
      if (past) { tw(o, { focus: 0 }, 0.4); tw(q, { a: 0.35 }, 0.8); await tw(q, { x: o.x + o.r * 2.3, y: o.y - o.r * 1.5, r: o.r * 0.5 }, 0.8, 'io'); return; }
      for (const x of T) if (x.kind === 'orb' && x !== o) tw(x, { focus: 0 }, 0.3);
      if (fresh) { q.r = o.r * 1.8; tw(q, { a: 1 }, 0.3); await tw(q, { r: o.r }, 0.45, 'out'); }
      else { tw(q, { a: 1 }, 0.2); await tw(q, { x: o.x, y: o.y, r: o.r }, b.a.in ?? 0.28, 'out'); }
      tw(o, { focus: 1 }, 0.3); sfx.tap?.();
    },
    // a link between two bubbles, with the words that carried you across. snap: it was charged, and it lets go.
    async link(b) {
      const A = by[b.pos[1]], B2 = by[b.pos[2]]; if (!A || !B2) return;
      const o = add({ id: b.a.id || `ln-${b.pos[1]}-${b.pos[2]}`, kind: 'thread', from: b.pos[1], to: b.pos[2], p: 0, color: INK.gold, sag: b.a.sag ?? 0, arch: b.a.arch, label: b.text || '', still: !b.pos.includes('live') });
      if (fast()) { o.p = 1; return; }
      if (b.pos.includes('snap')) { A.pulse = 1; sfx.line?.(); await tw(o, { p: 1 }, 0.22, 'in'); B2.pulse = 1; burst(B2, 20); sfx.relight?.(); await L.wait(0.25); }
      else { sfx.chirp?.(); await tw(o, { p: 1 }, b.a.in ?? 0.8, 'io'); }
    },
    async loose(b) { for (const id of b.pos.slice(1)) { const o = by[id]; if (o) tw(o, { loose: 1 }, 0.9, 'io'); } await L.wait(0.5); },
    async tight(b) { for (const id of b.pos.slice(1)) { const o = by[id]; if (o) tw(o, { loose: 0 }, 0.6, 'io'); } await L.wait(0.4); },
    async way(b) {
      const p = at(b, [800, 300]), o = add({ id: b.pos[1], kind: 'way', x: p[0], y: p[1], w: b.a.w ?? 262, h: b.a.h ?? 384, n: b.a.n ?? 1, title: b.text || '', tag: String(b.a.tag ?? '').split(';').map((x) => x.replace(/_/g, ' ').trim()).filter(Boolean), pick: 0 });
      if (fast()) return;
      o.dy = 40; o.a = 0; sfx.page?.(); tw(o, { a: 1 }, 0.35); await tw(o, { dy: 0 }, 0.55, 'back');
    },
    async pick(b) { const o = need(b); if (o) { if (!fast()) sfx.relight?.(); await tw(o, { pick: b.a.to ?? 1 }, 0.4); } },
    async rope(b) {
      const p = at(b, [300, 560]);
      const o = add({ id: b.pos[1], kind: 'rope', x: p[0], y: p[1], w: b.a.w ?? 1000, parts: b.a.parts ?? 1, cut: b.a.cut ?? 0, cutK: 0, names: b.pos.includes('names'), ink: b.pos.includes('ink'), mid: 0, pins: [], p: 0 });
      if (!fast()) sfx.line?.();
      await tw(o, { p: 1 }, b.a.in ?? 1.3, 'io');
      if (b.a.mid) await tw(o, { mid: 1 }, 0.5);
    },
    async knots(b) { const o = need(b); if (!o) return; if (b.a.parts) { o.parts = b.a.parts; o.names = b.pos.includes('names') || o.names; } if (b.a.cut) { o.cut = b.a.cut; if (!fast()) sfx.tap?.(); await tw(o, { cutK: 1 }, 0.7, 'back'); } if (b.a.mid != null) await tw(o, { mid: b.a.mid }, 0.5); },
    async pin(b) {
      const o = need(b); if (!o) return;
      const pin = { f: frac(b.a.f), label: b.text || '', k: 0, swing: 1, color: INK[b.a.color] };
      o.pins.push(pin);
      if (!fast()) sfx.pick?.();
      await tw(pin, { k: 1 }, 0.7, 'back');
      if (!fast()) sfx.relight?.();
    },
    async slide(b) { const o = need(b); if (!o) return; const pin = o.pins[(b.a.n ?? o.pins.length) - 1]; if (!pin) return; pin.swing = 1.4; if (b.text) pin.label = b.text; await tw(pin, { f: frac(b.a.to) }, b.a.in ?? 1.2, 'io'); },
    async unpin(b) { const o = need(b); if (o) o.pins.length = 0; },
    async jar(b) {
      const p = at(b, [800, 720]);
      const o = add({ id: b.pos[1], kind: 'jar', x: p[0], y: p[1], w: b.a.w ?? 220, h: b.a.h ?? 360, level: 0, parts: b.a.parts ?? 0, markK: b.a.parts ? 1 : 0, slosh: 0, tag: b.text || '' });
      if (fast()) { o.level = frac(b.a.level ?? 0); return; }
      o.a = 0; o.dy = 40; tw(o, { dy: 0 }, 0.5, 'out'); await tw(o, { a: 1 }, 0.5);
      if (b.a.level != null) { o.slosh = 1; await tw(o, { level: frac(b.a.level) }, 1.1, 'out'); }
    },
    async pour(b) { const o = need(b); if (!o) return; o.slosh = 1; if (b.text) o.tag = ''; if (!fast()) sfx.dim?.(); await tw(o, { level: frac(b.a.to) }, b.a.in ?? 2, 'io'); if (b.text) o.tag = b.text; },
    async marks(b) { const o = need(b); if (!o) return; o.markK = 0; o.parts = b.a.parts ?? o.parts; if (!fast()) sfx.tap?.(); await tw(o, { markK: 1 }, 0.8, 'out'); },
    async tag(b) { const o = need(b); if (o) { if (o.kind === 'pic') o.label = b.text; else o.tag = b.text; } },
    async lamps(b) {
      const p = at(b, [800, 380]), n = b.a.n ?? 3;
      const o = add({ id: b.pos[1], kind: 'lamps', x: p[0], y: p[1], n, gap: b.a.gap ?? 300, h: b.a.h ?? 210, lit_: Array(n).fill(0), labels: Array(n).fill('') });
      if (fast()) return; o.a = 0; await tw(o, { a: 1 }, 0.7);
    },
    async lamp(b) {
      const o = need(b); if (!o) return; const i = Number(b.pos[2]) - 1; if (b.text) o.labels[i] = b.text;
      if (b.pos.includes('out')) { await L.tw(o.lit_, { [i]: 0 }, 0.5); return; }
      if (!fast()) { sfx.relight?.(); const [x, y] = film.screen(o.x + (i - (o.n - 1) / 2) * o.gap, o.y + o.h * 0.6, 1); film.sparks.burst(x, y, 20, GOLD); }
      await L.tw(o.lit_, { [i]: 1 }, 0.7, 'out');
    },
    async slip(b) {
      const p = at(b, [800, 300]), fs = b.a.size ?? 32, font = `600 ${fs}px ${SERIF}`, w = b.a.w ?? 380, lines = wrap(b.text, font, w - 50);
      const o = add({ id: b.pos[1], kind: 'slip', x: p[0], y: p[1], w, h: lines.length * fs * 1.25 + 62, font, lines, lh: fs * 1.25, rot: (b.a.rot ?? 0) * Math.PI / 180, tint: b.a.tint === 'blue' ? '#dfe8ff' : b.a.tint === 'gold' ? '#ffe9ae' : null, pin: b.a.tint === 'gold' ? '#b8862e' : null });
      if (fast()) return;
      o.s = 1.5; o.a = 0; tw(o, { a: 1 }, 0.18); await tw(o, { s: 1 }, 0.32, 'in'); sfx.tap?.(); o.shake = 0.3; tw(o, { shake: 0 }, 0.25);
    },
    async cloud(b) {
      const p = at(b, [800, 330]);
      const o = add({ id: b.pos[1], kind: 'cloud', x: p[0], y: p[1], w: b.a.w ?? 640, h: b.a.h ?? 420, tail: b.a.tail, label: b.text || '' });
      if (fast()) return; o.s = 0.6; o.a = 0; tw(o, { a: 1 }, 0.5); await tw(o, { s: 1 }, 0.7, 'back');
    },
    async waves(b) { const p = at(b, [1200, 300]); add({ id: b.pos[1], kind: 'waves', x: p[0], y: p[1], r: b.a.r ?? 110, dir: b.pos.includes('left') ? Math.PI : 0 }); },
    async glow(b) { const o = need(b); if (!o) return; if (!fast()) { sfx.relight?.(); burst(o); } if (o.kind === 'text') await tw(o, { glow: 1 }, 0.5); else await tw(o, { lit: 1 }, 0.5); },
    async unglow(b) { const o = need(b); if (o) await tw(o, { lit: 0, glow: 0 }, 0.4); },
    async dim(b) { const o = need(b); if (o) await tw(o, o.kind === 'pic' ? { shade: b.a.to ?? 1 } : { a: b.a.to ?? 0.35 }, 0.5); },
    async undim(b) { const o = need(b); if (o) await tw(o, o.kind === 'pic' ? { shade: 0 } : { a: 1 }, 0.5); },
    async shake(b) { const o = need(b); if (!o) return; if (!fast()) sfx.dim?.(); o.shake = 1; await tw(o, { shake: 0 }, 0.5, 'out'); },
    async spark(b) { const o = need(b); if (o && !fast()) { burst(o, b.a.n ?? 40); sfx.owned?.(); } },
    async move(b) { const o = need(b); if (!o) return; const to = {}; if (b.a.to) { to.x = b.a.to[0]; to.y = b.a.to[1]; } for (const k of ['s', 'a', 'w', 'h', 'r']) if (b.a[k] != null) to[k] = b.a[k]; if (b.a.rot != null) to.rot = b.a.rot * Math.PI / 180; const p = tw(o, to, b.a.in ?? 0.9, b.a.e || 'io'); if (!b.pos.includes('nowait')) await p; },
    async off(b) { for (const id of b.pos.slice(1)) { const o = by[id]; if (!o) continue; tw(o, { a: 0, dy: o.kind === 'thread' ? 0 : -30 }, 0.4).then(() => drop(o)); } await L.wait(0.3); },
    async clear() { const all = T.slice(); all.forEach((o) => tw(o, { a: 0 }, 0.4)); await L.wait(0.42); all.forEach(drop); },
  };

  const M = modelKit({ L, film, add, by, wrap, measure });
  D.model = M.draw; Object.assign(steps, M.steps);

  return { update, draw, over, steps, modelWidget: M.widget, leave() { T.length = 0; } };
}

export default { make };
