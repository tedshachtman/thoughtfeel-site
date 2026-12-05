// A concept bubble, drawn. The bubble on the screen is only a pointer to the one in the kid's head, which has
// no shape, size or color (Ted's four-ways question; thoughtfeel.net/concept-bubbles: "The lessons show bubbles
// on screen only to point at which concept is meant").
//
// What it has to show is the one thing Ted says matters when a property is added: the concept CHANGES, "like
// I'm looking at a different thing". So nothing is listed inside it. The words of a new part fly in, dissolve,
// and the whole bubble becomes a different bubble: a new current of color joins the ones already turning in it.
import { glow, GOLD } from '../film.mjs';

const SERIF = 'Fraunces, Georgia, serif';
const TINTS = ['255,206,120', '150,196,255', '196,160,255', '140,226,190', '255,160,150', '236,236,160'];

// o: { name, parts: [{ text, k (0..1 arriving), fx, fy (where its words fly from, relative to the bubble) }], pulse, lit, focus }
export function drawIdea(g, t, r, o) {
  const n = o.parts.filter((p) => p.k > 0.6).length, breathe = 1 + 0.02 * Math.sin(t * 1.3 + (o.seed || 0)) + (o.pulse || 0) * 0.1, R = r * breathe;
  const focus = o.focus || 0;
  // the glow around it grows with what it holds, and with attention
  glow(g, 0, 0, R * (1.7 + 0.5 * focus), 0.16 + 0.05 * n + 0.3 * focus, '170,190,255');
  // the body
  g.save(); g.beginPath(); g.arc(0, 0, R, 0, 6.28); g.clip();
  const body = g.createRadialGradient(-R * 0.3, -R * 0.35, R * 0.1, 0, 0, R);
  body.addColorStop(0, 'rgba(236,240,255,.34)'); body.addColorStop(0.6, 'rgba(120,150,240,.2)'); body.addColorStop(1, 'rgba(60,80,190,.12)');
  g.fillStyle = body; g.fillRect(-R, -R, 2 * R, 2 * R);
  // one slow current of color for each part it has taken in; each part changes the whole
  g.globalCompositeOperation = 'lighter';
  o.parts.forEach((p, i) => {
    if (p.k < 0.6) return;
    const a = (p.k - 0.6) / 0.4, c = TINTS[i % TINTS.length], w = t * (0.25 + 0.07 * i) * (i % 2 ? -1 : 1) + i * 2.1;
    for (let j = 0; j < 3; j++) {
      const ang = w + j * 2.09, d = R * (0.28 + 0.12 * Math.sin(t * 0.6 + i + j)), x = Math.cos(ang) * d, y = Math.sin(ang) * d * 0.8;
      const gr = g.createRadialGradient(x, y, 0, x, y, R * 0.62);
      gr.addColorStop(0, `rgba(${c},${0.3 * a})`); gr.addColorStop(1, `rgba(${c},0)`);
      g.fillStyle = gr; g.fillRect(-R, -R, 2 * R, 2 * R);
    }
  });
  g.globalCompositeOperation = 'source-over';
  g.restore();
  // the skin
  g.strokeStyle = `rgba(228,236,255,${0.7 + 0.3 * focus})`; g.lineWidth = 3 + 2 * focus; g.beginPath(); g.arc(0, 0, R, 0, 6.28); g.stroke();
  g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.arc(0, 0, R * 0.86, -2.5, -1.9); g.stroke();
  g.fillStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.ellipse(-R * 0.42, -R * 0.5, R * 0.13, R * 0.07, -0.7, 0, 6.28); g.fill();
  if (o.pulse > 0.02) { g.strokeStyle = `rgba(${GOLD},${o.pulse})`; g.lineWidth = 6 * o.pulse; g.beginPath(); g.arc(0, 0, R * (1.05 + (1 - o.pulse) * 0.5), 0, 6.28); g.stroke(); }
  // the words of a part on their way in: they shrink, fade, and are gone by the time they reach the middle
  g.textAlign = 'center'; g.textBaseline = 'middle';
  for (const p of o.parts) {
    if (p.k <= 0 || p.k >= 0.72) continue;
    const u = p.k / 0.72, e = u * u * (3 - 2 * u), x = p.fx * (1 - e), y = p.fy * (1 - e) - Math.sin(u * 3.14) * 40, fs = (p.fs || 30) * (1 - 0.45 * e);
    g.save(); g.globalAlpha *= 1 - e * e; g.font = `italic 600 ${fs}px ${SERIF}`;
    g.shadowColor = 'rgba(8,10,40,.95)'; g.shadowBlur = 10; g.fillStyle = 'rgba(255,240,205,1)'; g.fillText(p.text, x, y);
    g.restore();
  }
  // its name sits under it, outside: the name is not what is inside the bubble
  if (o.name) {
    g.font = `italic 600 ${Math.round(Math.max(24, Math.min(38, r * 0.3)))}px ${SERIF}`; g.fillStyle = 'rgba(255,248,225,.98)';
    g.shadowColor = 'rgba(8,10,40,.95)'; g.shadowBlur = 10; g.fillText(o.name, 0, r + 30); g.shadowColor = 'transparent';
  }
}

// ---------- the four ways of thinking about your best friend (Ted's one question; thoughtfeel.net/quiz) ----------
// Four small living cards, drawn so each one LOOKS like what its words say: a picture has shape, size and color;
// a voice is sound; just knowing is nothing in front of you while your eyes are on something else; and the
// fourth is a soft glow "with no outline and no edge" (the site's own drawing of it). k: 0..1 arriving.
const rrect = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
export function drawWay(g, t, o) {
  const w = o.w, h = o.h, k = o.k ?? 1, n = o.n, pick = o.pick || 0;
  // the card: dark glass, so the painting behind stays in the scene
  g.shadowColor = 'rgba(0,0,12,.6)'; g.shadowBlur = 24; g.shadowOffsetY = 10;
  g.fillStyle = 'rgba(12,16,48,.9)'; rrect(g, -w / 2, -h / 2, w, h, 22); g.fill(); g.shadowColor = 'transparent'; g.shadowOffsetY = 0;
  g.strokeStyle = `rgba(${pick > 0.01 ? '255,222,150' : '190,205,255'},${0.45 + 0.5 * pick})`; g.lineWidth = 2.5 + 3 * pick; rrect(g, -w / 2, -h / 2, w, h, 22); g.stroke();
  const cy = -h * 0.14, R = Math.min(w, h) * 0.3;
  g.save(); rrect(g, -w / 2 + 8, -h / 2 + 8, w - 16, h * 0.72 - 8, 16); g.clip();
  if (n === 1) {
    // a picture: a small framed portrait. Shape, size and color, and no more of a face than a far-off friend has.
    const fw = R * 1.7, fh = R * 2.1, sway = Math.sin(t * 0.9) * 0.02;
    g.rotate(sway);
    g.fillStyle = '#b8862e'; rrect(g, -fw / 2 - 9, cy - fh / 2 - 9, fw + 18, fh + 18, 8); g.fill();
    const sky = g.createLinearGradient(0, cy - fh / 2, 0, cy + fh / 2); sky.addColorStop(0, '#8fc4e8'); sky.addColorStop(1, '#f2d9a0');
    g.fillStyle = sky; g.fillRect(-fw / 2, cy - fh / 2, fw, fh);
    g.save(); g.beginPath(); g.rect(-fw / 2, cy - fh / 2, fw, fh); g.clip();
    g.fillStyle = '#2f7d5b'; g.beginPath(); g.ellipse(0, cy + fh * 0.62, fw * 0.5, fh * 0.42, 0, 0, 6.28); g.fill();       // a green jumper
    g.fillStyle = '#e8b48c'; g.beginPath(); g.arc(0, cy - fh * 0.06, fw * 0.24, 0, 6.28); g.fill();                         // a head
    g.fillStyle = '#5a3418'; g.beginPath(); g.arc(0, cy - fh * 0.13, fw * 0.255, 3.3, 6.12); g.lineTo(fw * 0.2, cy - fh * 0.02); g.quadraticCurveTo(0, cy - fh * 0.2, -fw * 0.22, cy - fh * 0.0); g.closePath(); g.fill();   // hair
    g.restore();
    g.strokeStyle = 'rgba(60,40,16,.5)'; g.lineWidth = 2; g.strokeRect(-fw / 2, cy - fh / 2, fw, fh);
    g.rotate(-sway);
  } else if (n === 2) {
    // a voice: sound, and nothing to look at. A line that moves the way a spoken word does.
    g.lineCap = 'round';
    for (let j = 0; j < 3; j++) {
      g.strokeStyle = `rgba(255,226,150,${0.9 - j * 0.28})`; g.lineWidth = 5 - j * 1.4; g.beginPath();
      for (let i = 0; i <= 60; i++) { const u = i / 60, x = (u - 0.5) * w * 0.8, env = Math.sin(u * 3.14) * (0.55 + 0.45 * Math.sin(t * 2.1 + u * 5 + j)), y = cy + Math.sin(u * 26 + t * (7 + j) + j * 1.3) * R * 0.62 * env * Math.abs(Math.sin(t * 1.3 + u * 2)); i ? g.lineTo(x, y) : g.moveTo(x, y); }
      g.stroke();
    }
  } else if (n === 3) {
    // just knowing: your eyes are on something near you, and its color. Nothing about the friend is in front of you.
    const bob = Math.sin(t * 1.1) * 3;
    g.fillStyle = 'rgba(0,0,10,.35)'; g.beginPath(); g.ellipse(0, cy + R * 0.95, R * 0.8, R * 0.16, 0, 0, 6.28); g.fill();
    const cup = g.createLinearGradient(-R, 0, R, 0); cup.addColorStop(0, '#e2553d'); cup.addColorStop(1, '#a8301f');
    g.fillStyle = cup; rrect(g, -R * 0.62, cy - R * 0.5 + bob, R * 1.24, R * 1.4, 12); g.fill();
    g.strokeStyle = '#a8301f'; g.lineWidth = R * 0.16; g.beginPath(); g.arc(R * 0.72, cy + R * 0.2 + bob, R * 0.34, -1.3, 1.3); g.stroke();
    g.fillStyle = 'rgba(255,255,255,.35)'; rrect(g, -R * 0.48, cy - R * 0.38 + bob, R * 0.2, R * 1.0, 8); g.fill();
    g.fillStyle = '#5a2a1a'; g.beginPath(); g.ellipse(0, cy - R * 0.5 + bob, R * 0.62, R * 0.12, 0, 0, 6.28); g.fill();
    // the gaze: four corner marks holding the cup
    g.strokeStyle = 'rgba(255,240,205,.85)'; g.lineWidth = 3; const q = R * 1.05 + Math.sin(t * 2) * 2, c = 16;
    for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { g.beginPath(); g.moveTo(sx * q, cy + R * 0.2 + sy * q - sy * c); g.lineTo(sx * q, cy + R * 0.2 + sy * q); g.lineTo(sx * q - sx * c, cy + R * 0.2 + sy * q); g.stroke(); }
  } else {
    // the fourth way: it feels like looking at something, and it has no shape, no size and no color.
    // Drawn as light with no outline and no edge. The screen has to draw something; this is only a pointer.
    g.globalCompositeOperation = 'lighter';
    for (let j = 0; j < 5; j++) {
      const a = t * (0.22 + 0.05 * j) + j * 1.9, x = Math.cos(a) * R * 0.3, y = cy + Math.sin(a * 1.3) * R * 0.24, rr2 = R * (1.5 + 0.25 * Math.sin(t * 0.7 + j));
      const gr = g.createRadialGradient(x, y, 0, x, y, rr2); gr.addColorStop(0, `rgba(226,232,255,${0.2 + 0.05 * Math.sin(t + j)})`); gr.addColorStop(1, 'rgba(226,232,255,0)');
      g.fillStyle = gr; g.fillRect(-w / 2, -h / 2, w, h);
    }
    g.globalCompositeOperation = 'source-over';
  }
  g.restore();
  // the number, the name, and a few words: the whole sentence is spoken and stays in the line below
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = 'rgba(255,226,150,.98)'; g.beginPath(); g.arc(-w / 2 + 30, -h / 2 + 30, 19, 0, 6.28); g.fill();
  g.fillStyle = '#2a1c08'; g.font = `700 24px ${SERIF}`; g.fillText(String(n), -w / 2 + 30, -h / 2 + 31);
  g.fillStyle = 'rgba(255,248,225,1)'; g.font = `600 ${o.title.length > 16 ? 27 : 31}px ${SERIF}`; g.fillText(o.title, 0, h * 0.265);
  g.fillStyle = 'rgba(200,214,255,.95)'; g.font = `italic 500 23px ${SERIF}`; (o.tag || []).forEach((s, i) => g.fillText(s, 0, h * 0.265 + 34 + i * 27));
  void k;
}

// where attention is: four corner marks around a thing. Ted's "focus intently on the bubble", made visible.
export function drawGaze(g, t, r, a = 1) {
  const q = r + 16 + Math.sin(t * 2.4) * 2.5, c = Math.max(18, r * 0.28);
  g.strokeStyle = `rgba(255,240,205,${0.95 * a})`; g.lineWidth = 4.5; g.lineCap = 'round'; g.lineJoin = 'round';
  g.shadowColor = `rgba(255,214,130,${0.8 * a})`; g.shadowBlur = 12;
  for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { g.beginPath(); g.moveTo(sx * q, sy * q - sy * c); g.lineTo(sx * q, sy * q); g.lineTo(sx * q - sx * c, sy * q); g.stroke(); }
  g.shadowColor = 'transparent';
}
