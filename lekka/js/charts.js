// Anjana Lekka charts: small, dependency-free charts drawn as HTML/SVG strings.
// Every mark carries data-tip (shown by the tooltip below) and, where it makes sense,
// data-act="openload" so tapping a bar opens that trip.
const LC = (() => {
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const inrS = (v) => { const a = Math.abs(Math.round(v)); const t = a >= 1e7 ? (a / 1e7).toFixed(1) + ' Cr' : a >= 1e5 ? (a / 1e5).toFixed(1) + ' L' : a >= 1e3 ? (a / 1e3).toFixed(0) + 'k' : String(a); return (v < 0 ? '−₹' : '₹') + t; };

  // Profit (or any signed value) per item, one bar each, around a zero line.
  // pts: [{ label, v, tip, no }]
  function signedBars(pts) {
    if (!pts.length) return '<p class="muted">No trips yet.</p>';
    const max = Math.max(0, ...pts.map((p) => p.v)), min = Math.min(0, ...pts.map((p) => p.v));
    const span = max - min || 1, zero = (max / span) * 100;
    const bars = pts.map((p) => {
      const h = (Math.abs(p.v) / span) * 100, pos = p.v >= 0;
      const bar = `<span class="lc-bar ${pos ? 'pos' : 'neg'}" style="${pos ? `bottom:${100 - zero}%` : `top:${zero}%`};height:${Math.max(h, 0.8)}%"></span>`;
      return `<button class="lc-col" data-tip="${esc(p.tip)}" ${p.no != null ? `data-act="openload" data-no="${esc(p.no)}"` : ''} aria-label="${esc(p.tip)}">${bar}</button>`;
    }).join('');
    const every = Math.ceil(pts.length / 10);
    const ticks = pts.map((p, i) => `<span>${i % every === 0 ? esc(p.label) : ''}</span>`).join('');
    return `<div class="lc-plot"><div class="lc-y"><span>${inrS(max)}</span><span style="top:${zero}%">₹0</span><span style="top:100%">${inrS(min)}</span></div>
      <div class="lc-bars"><span class="lc-zero" style="top:${zero}%"></span>${bars}</div></div><div class="lc-x" style="grid-template-columns:repeat(${pts.length},1fr)">${ticks}</div>`;
  }

  // Lines on one ₹ axis. xs: [label], series: [{ name, cls, vals:[number|null] }], tips: [string] per x
  function lines(xs, series, tips) {
    const all = series.flatMap((s) => s.vals).filter((v) => v != null);
    if (!all.length) return '<p class="muted">Not enough rates yet.</p>';
    let lo = Math.min(...all), hi = Math.max(...all); const pad = (hi - lo) * 0.1 || 50; lo = Math.floor((lo - pad) / 50) * 50; hi = Math.ceil((hi + pad) / 50) * 50;
    const X = (i) => (xs.length === 1 ? 50 : (i / (xs.length - 1)) * 100), Y = (v) => 100 - ((v - lo) / (hi - lo)) * 100;
    const paths = series.map((s) => {
      let d = '', pen = false;
      s.vals.forEach((v, i) => { if (v == null) { pen = false; return; } d += (pen ? 'L' : 'M') + X(i).toFixed(2) + ' ' + Y(v).toFixed(2); pen = true; });
      const dots = s.vals.map((v, i) => (v == null ? '' : `<span class="lc-dot ${s.cls}" style="left:${X(i)}%;top:${Y(v)}%"></span>`)).join('');
      return { svg: `<path d="${d}" class="lc-line ${s.cls}" vector-effect="non-scaling-stroke"/>`, dots };
    });
    const hits = xs.map((x, i) => `<span class="lc-hit" data-tip="${esc(tips[i])}" style="left:${X(i)}%;width:${100 / Math.max(xs.length, 1)}%"></span>`).join('');
    const every = Math.ceil(xs.length / 8);
    const ticks = xs.map((x, i) => (i % every === 0 || i === xs.length - 1 ? `<span style="left:${X(i)}%">${esc(x)}</span>` : '')).join('');
    const grid = [0, 0.5, 1].map((f) => { const v = lo + (hi - lo) * f; return `<span class="lc-grid" style="top:${Y(v)}%"></span><span class="lc-yl" style="top:${Y(v)}%">₹${Math.round(v).toLocaleString('en-IN')}</span>`; }).join('');
    const legend = series.map((s) => `<span class="lc-key"><i class="${s.cls}"></i>${esc(s.name)}</span>`).join('');
    return `<div class="lc-legend">${legend}</div><div class="lc-lplot">${grid}<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${paths.map((p) => p.svg).join('')}</svg>${paths.map((p) => p.dots).join('')}${hits}</div><div class="lc-lx">${ticks}</div>`;
  }

  // Donut with a legend. slices: [{ label, v, cls, tip }]
  function donut(slices, centre) {
    const tot = slices.reduce((s, x) => s + x.v, 0);
    if (!tot) return '<p class="muted">No data yet.</p>';
    const R = 42, C = 2 * Math.PI * R, gap = slices.length > 1 ? 1.2 : 0; let off = 0;
    const arcs = slices.map((x) => { const len = (x.v / tot) * C; const a = `<circle r="${R}" cx="50" cy="50" class="lc-arc ${x.cls}" stroke-dasharray="${Math.max(len - gap, 0.1)} ${C}" stroke-dashoffset="${-off}" data-tip="${esc(x.tip)}"><title>${esc(x.tip)}</title></circle>`; off += len; return a; }).join('');
    const legend = slices.map((x) => `<div class="lc-key" data-tip="${esc(x.tip)}"><i class="${x.cls}"></i><span class="sp">${esc(x.label)}</span><b>${Math.round((x.v / tot) * 100)}%</b></div>`).join('');
    return `<div class="lc-donut"><svg viewBox="0 0 100 100" role="img" aria-label="${esc(centre)}"><g transform="rotate(-90 50 50)">${arcs}</g><text x="50" y="48" text-anchor="middle" class="lc-c1">${esc(centre.split('|')[0])}</text><text x="50" y="60" text-anchor="middle" class="lc-c2">${esc(centre.split('|')[1] || '')}</text></svg><div class="lc-dlegend">${legend}</div></div>`;
  }

  // Horizontal bars for a ranked list. rows: [{ label, v, text, tip }]
  function hbars(rows) {
    const max = Math.max(1, ...rows.map((r) => r.v));
    return `<div class="lc-hb">${rows.map((r) => `<div class="lc-hrow" data-tip="${esc(r.tip)}"><span class="lc-hl">${esc(r.label)}</span><span class="lc-ht"><span style="width:${(r.v / max) * 100}%"></span></span><span class="n">${esc(r.text)}</span></div>`).join('')}</div>`;
  }

  // One floating tooltip for every [data-tip]: hover on a computer, tap on a phone.
  const tip = document.createElement('div'); tip.className = 'lc-tip'; tip.setAttribute('role', 'status'); document.body.appendChild(tip);
  const show = (el, x, y) => { tip.textContent = el.dataset.tip; tip.style.display = 'block'; const w = tip.offsetWidth, h = tip.offsetHeight; tip.style.left = Math.min(Math.max(8, x - w / 2), innerWidth - w - 8) + 'px'; tip.style.top = Math.max(8, y - h - 14) + 'px'; };
  document.addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse') return; const el = e.target.closest && e.target.closest('[data-tip]'); if (el) show(el, e.clientX, e.clientY); else tip.style.display = 'none'; });
  document.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse') return; const el = e.target.closest && e.target.closest('[data-tip]'); if (el) show(el, e.clientX, e.clientY); else tip.style.display = 'none'; });
  addEventListener('scroll', () => { tip.style.display = 'none'; }, { passive: true });

  return { signedBars, lines, donut, hbars, inrS };
})();
