/* Drawings as HTML / SVG strings; no library. Colours come from style.css. */
"use strict";
const Charts = (() => {
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  /* 3 x 3 strike zone. cells: {main, sub, d}; d from -1 (cold) to 1 (hot), null = no colour. */
  function zone(cells, t) {
    const bg = d => (d == null ? "" : ` style="background:color-mix(in srgb, var(${d > 0 ? "--warm" : "--cool"}) ${Math.round(Math.min(1, Math.abs(d)) * 85)}%, var(--surface2))"`);
    const row = r => `<div class="zl">${esc(r === 0 ? t.z_hi : r === 2 ? t.z_lo : "")}</div>${[0, 1, 2].map(c => { const x = cells[r * 3 + c]; return `<div class="zc"${bg(x.d)}><b>${esc(x.main)}</b><small>${esc(x.sub)}</small></div>`; }).join("")}`;
    return `<div class="zone">${[0, 1, 2].map(row).join("")}<div></div><div class="zl">${esc(t.z_in)}</div><div class="zl">${esc(t.z_mid)}</div><div class="zl">${esc(t.z_out)}</div></div>`;
  }
  /* Where balls landed: Savant's hc_x / hc_y, home plate at (125.4, 198.3). */
  function spray(dots, hits, label) {
    const arc = r => { const s = r * Math.SQRT1_2; return `M${125.4 - s} ${198.3 - s}A${r} ${r} 0 0 1 ${125.4 + s} ${198.3 - s}`; };
    const order = [0, 1, 2, 3], R = [1.5, 1.9, 2.3, 2.9];
    return `<svg class="spray" viewBox="0 0 250 214" role="img" aria-label="${esc(label)}"><path class="fd" d="M125.4 198.3L${125.4 - 125} ${198.3 - 125}M125.4 198.3L${125.4 + 124} ${198.3 - 124}"/><path class="fd" d="${arc(60)}"/><path class="fd" d="${arc(160)}"/>
      ${order.filter(k => !hits || k).map(k => dots.filter(d => d[2] === k).map(d => `<circle class="k${k}" cx="${d[0]}" cy="${d[1]}" r="${R[k]}"/>`).join("")).join("")}</svg>`;
  }
  /* Average movement of each pitch, seen by the catcher. rows: {t, x, y} in inches; f = shown units per inch. */
  function movement(rows, f, unit, xl, yl) {
    const S = 340, C = S / 2, m = 24, k = (C - 26) / m, X = v => C + v * k, Y = v => C - v * k;
    const step = f > 2 ? 20 : 10, ticks = [-2, -1, 1, 2].map(i => (i * step) / f).filter(v => Math.abs(v) <= m);
    const boxes = [];
    const lab = rows.map(r => {   // the first free place of four around the dot
      const w = [...r.t].reduce((a, c) => a + (c.charCodeAt(0) > 255 ? 12.5 : 7), 0), x = X(r.x), y = Y(r.y);
      const opt = [[x + 10, y + 4], [x - 10 - w, y + 4], [x - w / 2, y - 12], [x - w / 2, y + 22], [x + 10, y - 12], [x - 10 - w, y + 22]];
      const free = opt.find(([a, b]) => a > 2 && a + w < S - 2 && !boxes.some(q => a < q[0] + q[2] && q[0] < a + w && Math.abs(b - q[1]) < 14) && !rows.some(o => o !== r && X(o.x) > a - 8 && X(o.x) < a + w + 8 && Math.abs(Y(o.y) - b + 4) < 12)) || opt[0];
      boxes.push([free[0], free[1], w]);
      return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="6"/><text class="nm" x="${free[0].toFixed(1)}" y="${free[1].toFixed(1)}">${esc(r.t)}</text>`;
    });
    return `<svg class="mv" viewBox="0 0 ${S} ${S}" role="img" aria-label="${esc(rows.map(r => `${r.t} ${xl} ${Math.round(r.x * f)}${unit} ${yl} ${Math.round(r.y * f)}${unit}`).join(", "))}"><path class="ax" d="M${C} 14V${S - 14}M14 ${C}H${S - 14}"/>
      ${ticks.map(v => `<path class="g" d="M${X(v)} 14V${S - 14}M14 ${Y(v)}H${S - 14}"/><text x="${X(v)}" y="${S - 2}" text-anchor="middle">${Math.round(v * f)}</text><text x="2" y="${Y(v) - 3}">${Math.round(v * f)}</text>`).join("")}${lab.join("")}</svg>`;
  }
  const share = (v, top = 1) => `<i class="sh"><b style="width:${(100 * v / (top || 1)).toFixed(1)}%"></b></i>`;
  return { esc, zone, spray, movement, share };
})();
