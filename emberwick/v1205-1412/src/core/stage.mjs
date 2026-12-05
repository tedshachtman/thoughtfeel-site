// The stage: a 1600 x 900 canvas and a DOM layer on top, scaled together to fit the window.
// One scene is live at a time. Scenes draw the painted world and its light on the canvas;
// words, buttons and problems live in the DOM so they stay sharp and can be read aloud.
import { endTalk } from './talk.mjs';
import { getLive, setLive } from './robot.mjs';

export const W = 1600, H = 900;

const cv = document.getElementById('cv');
const g = cv.getContext('2d');
const stageEl = document.getElementById('stage');
const ui = document.getElementById('ui');
const veil = document.getElementById('veil');

let scale = 1, fullH = 0, fullS = 1;
function fit() {
  const fr = stageEl.parentElement;
  let s = Math.min(fr.clientWidth / W, fr.clientHeight / H) || 1, dy = 0;
  // A phone's keyboard opening can shrink the window. While a text box has focus, the picture keeps its size and
  // its top edge stays in view (answer cards sit at the top), in place of shrinking to fit what is left.
  const typing = document.activeElement?.tagName === 'TEXTAREA';
  if (typing && fullH && fr.clientHeight < fullH * 0.82) { s = fullS; dy = (H * s - fr.clientHeight) / 2; }
  else { fullH = fr.clientHeight; fullS = s; }
  scale = s;
  stageEl.style.transform = `translateY(${dy}px) scale(${s})`;
  // keep the canvas backing store near the real pixels, capped so a weak Chromebook isn't asked for 4K
  const px = Math.min(1.5, Math.max(0.75, s * (devicePixelRatio || 1)));
  const bw = Math.round(W * px), bh = Math.round(H * px);
  if (cv.width !== bw) { cv.width = bw; cv.height = bh; }
  g.setTransform(px, 0, 0, px, 0, 0);
}
addEventListener('resize', fit);
addEventListener('focusout', () => setTimeout(fit, 60));
new ResizeObserver(fit).observe(stageEl.parentElement);
fit();

// ---------- pictures ----------
const pics = new Map();
export function pic(name) {
  let p = pics.get(name);
  if (!p) {
    const im = new Image();
    im.decoding = 'async';
    p = { im, ready: false, promise: null };
    p.promise = new Promise((res) => { im.onload = () => { p.ready = true; res(im); }; im.onerror = () => res(null); });
    im.src = `../art/${name}.webp`;
    pics.set(name, p);
  }
  return p;
}
export const load = (names) => Promise.all(names.map((n) => pic(n).promise));
export const image = (name) => { const p = pic(name); return p.ready ? p.im : null; };

// ---------- scenes ----------
let scene = null, last = 0, clock = 0, busy = false;
export const stage = { g, ui, get scene() { return scene; }, get t() { return clock; }, get scale() { return scale; } };

export function layer(cls = '') {
  const el = document.createElement('div');
  el.className = 'layer ' + cls;
  ui.appendChild(el);
  return el;
}

export async function go(make, { fade = true } = {}) {
  if (busy) return;
  busy = true;
  if (fade && scene) { veil.classList.add('on'); await wait(260); }
  endTalk();
  if (scene) { scene.leave?.(); scene.root?.remove(); }
  const next = typeof make === 'function' ? make() : make;
  next.root = layer('scene');
  if (next.needs) await load(next.needs);
  await next.enter?.(next.root);
  scene = next;
  veil.classList.remove('on');
  busy = false;
}

// A scene on top of the one that is playing (a strategy's own lesson, opened from the light bulb in the middle of
// another lesson). The scene underneath is put to sleep where it stands: nothing of it is drawn, updated or sent
// keys, and it wakes exactly as it was when the top scene is popped.
const below = [];
export const nested = () => below.length > 0;
export async function push(make) {
  if (busy || !scene) return false;
  busy = true;
  veil.classList.add('on'); await wait(260);
  endTalk();
  scene.root.classList.add('asleep'); scene.sleep?.(); scene.liveWas = getLive(); below.push(scene);
  ui.querySelectorAll('.layer.asking').forEach((n) => n.classList.add('asleep'));
  const next = typeof make === 'function' ? make() : make;
  next.root = layer('scene');
  if (next.needs) await load(next.needs);
  scene = next;
  await next.enter?.(next.root);
  veil.classList.remove('on');
  busy = false;
  return true;
}
export async function pop() {
  if (!below.length) return false;
  busy = true;
  veil.classList.add('on'); await wait(260);
  endTalk();
  scene.leave?.(); scene.root?.remove();
  scene = below.pop(); scene.root.classList.remove('asleep'); setLive(scene.liveWas || null); scene.wake?.();
  ui.querySelectorAll('.layer.asleep').forEach((n) => n.classList.remove('asleep'));
  veil.classList.remove('on');
  busy = false;
  return true;
}

function frame(ts) {
  const dt = Math.min(0.05, (ts - last) / 1000 || 0);
  last = ts; clock += dt;
  g.clearRect(0, 0, W, H);
  if (scene) { scene.update?.(dt, clock); scene.draw?.(g, clock); }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

addEventListener('keydown', (e) => { scene?.key?.(e); });

// ---------- small helpers every scene uses ----------
export const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export function el(tag, attrs = {}, ...kids) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k === 'class') n.className = v;
    else if (k === 'html') n.innerHTML = v;
    else if (k === 'text') n.textContent = v;
    else if (k === 'style' && typeof v === 'object') Object.assign(n.style, v);
    else if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else n.setAttribute(k, v);
  }
  for (const kid of kids.flat()) if (kid != null && kid !== false) n.append(kid.nodeType ? kid : document.createTextNode(kid));
  return n;
}

// a hotspot on a painting: a real button, so keyboard and touch both work
export function spot(root, { x, y, r = 70, label, sub, on, show = false }) {
  const b = el('button', { class: 'spot' + (show ? ' show' : ''), 'aria-label': label, style: { left: x - r + 'px', top: y - r + 'px', width: r * 2 + 'px', height: r * 2 + 'px' }, onclick: on },
    el('span', { class: 'tag', html: label + (sub ? `<small>${sub}</small>` : '') }));
  root.appendChild(b);
  return b;
}

export function toast(text) {
  ui.querySelectorAll('.toast').forEach((n) => n.remove());
  const t = el('div', { class: 'toast', text });
  ui.appendChild(t);
  // long enough to read at a fifth grader's slow pace: about half a second a word, and never under three seconds
  const ms = Math.max(3000, 1400 + text.split(' ').length * 520);
  t.style.animationDuration = ms + 'ms';
  setTimeout(() => t.remove(), ms + 100);
  return ms;
}

// cover-fit draw of a 16:9 painting, with a slow breathing drift so a still picture feels alive
export function paint(g, name, t, drift = 6) {
  const im = image(name);
  if (!im) return;
  const k = 1 + drift / 800;
  const dx = Math.sin(t * 0.05) * drift, dy = Math.cos(t * 0.04) * drift * 0.5;
  g.drawImage(im, -((k - 1) * W) / 2 + dx, -((k - 1) * H) / 2 + dy, W * k, H * k);
}
