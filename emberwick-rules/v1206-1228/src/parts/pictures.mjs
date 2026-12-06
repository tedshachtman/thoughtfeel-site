// Pictures of fractions, drawn as SVG so they stay sharp and can move.
// A bar is one whole. Shaded cells are the amount. "Recut" draws every piece cut smaller,
// which is what renaming a fraction is.

const NS = 'http://www.w3.org/2000/svg';
const TONE = { a: ['#f2a03d', '#fbe2b4'], b: ['#8a63c9', '#e7dcf6'], c: ['#2f8f6b', '#d5efe2'] };

function node(tag, attrs = {}) {
  const n = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  return n;
}

// rows: [{ n, d, tone, recut }]; opts.recut: show the finer cut now (false = draw it later with recut())
export function bars(rows, { recut = false, width = 760, height = 46 } = {}) {
  const gap = 16, pad = 4, labelW = 86;
  const svg = node('svg', { viewBox: `0 0 ${width + labelW} ${rows.length * (height + gap)}`, role: 'img' });
  const fine = [];
  rows.forEach((r, i) => {
    const y = i * (height + gap) + 2, [full, pale] = TONE[r.tone || 'a'];
    svg.appendChild(node('rect', { x: pad, y, width: width - pad * 2, height, rx: 10, fill: pale, stroke: '#2a2140', 'stroke-width': 2.5 }));
    const cw = (width - pad * 2) / r.d;
    for (let k = 0; k < r.n; k++) {
      svg.appendChild(node('rect', { x: pad + k * cw + 1.5, y: y + 1.5, width: cw - 3, height: height - 3, rx: k === 0 ? 8 : 3, fill: full, opacity: 0.95 }));
    }
    for (let k = 1; k < r.d; k++) svg.appendChild(node('line', { x1: pad + k * cw, x2: pad + k * cw, y1: y, y2: y + height, stroke: '#2a2140', 'stroke-width': 2.5 }));
    if (r.recut && r.recut !== r.d) {
      const fw = (width - pad * 2) / r.recut;
      for (let k = 1; k < r.recut; k++) {
        if ((k * r.d) % r.recut === 0) continue;
        const ln = node('line', { x1: pad + k * fw, x2: pad + k * fw, y1: y + 3, y2: y + height - 3, stroke: '#2a2140', 'stroke-width': 1.6, 'stroke-dasharray': '5 5', opacity: recut ? 0.7 : 0 });
        ln.style.transition = `opacity .5s ease ${0.02 * k}s`;
        svg.appendChild(ln); fine.push(ln);
      }
    }
    const t = node('text', { x: width + 10, y: y + height / 2 + 8 });
    t.textContent = `${r.n}/${r.d}`;
    t.dataset.plain = `${r.n}/${r.d}`; t.dataset.fine = r.recut ? `${r.n * (r.recut / r.d)}/${r.recut}` : '';
    if (recut && t.dataset.fine) t.textContent = t.dataset.fine;
    svg.appendChild(t);
  });
  const wrap = document.createElement('div');
  wrap.className = 'pic';
  wrap.appendChild(svg);
  wrap.recut = () => { fine.forEach((l) => l.setAttribute('opacity', 0.7)); svg.querySelectorAll('text').forEach((t) => { if (t.dataset.fine) t.textContent = t.dataset.fine; }); };
  return wrap;
}

export function picture(spec, opts) {
  if (!spec) return null;
  if (spec.kind === 'bars') return bars(spec.rows, opts);
  return null;
}
