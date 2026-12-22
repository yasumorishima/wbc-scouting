/* WBC 2026: results, and the players' MLB data from before the tournament (static, GitHub Pages).
 * Data: data/site.json and data/p/<id>.json, written by site_build/build.py.
 * Address: #home, #teams, #team/<code>, #players/<bat|pit>?q=&team=&sort=, #player/<id>?s=&z=&b=, #game/<pk>, #how. */
"use strict";
const L = WBC, GH = "https://github.com/yasumorishima/wbc-scouting", { esc } = Charts;
let D = null, LANG = "ja", SHOWN = 30, BY = {}, TICK = 0;
const PAGES = {};
try { if (localStorage.getItem("wbc_site_lang") === "en") LANG = "en"; } catch (e) { /* storage blocked */ }
const X = () => TXT[LANG], $ = s => document.querySelector(s), ja = () => LANG === "ja", sp = () => (ja() ? "" : " ");
const link = (h, t, c) => `<a href="${esc(h)}"${c ? ` class="${c}"` : ""}>${esc(t)}</a>`;
const tn = t => D.teams[t][ja() ? "ja" : "en"], pn = p => (ja() && p.j) || p.n, pitch = k => (PITCHES[k] ? PITCHES[k][ja() ? 0 : 1] : ja() ? "その他" : "other");
const r3 = v => (v == null ? "–" : v.toFixed(3).replace(/^0/, "")), r2 = v => (v == null ? "–" : v.toFixed(2)), pct = v => (v == null ? "–" : `${Math.round(100 * v)}%`), pct1 = v => (v == null ? "–" : `${(100 * v).toFixed(1)}%`);
const ip = o => (ja() ? `${Math.floor(o / 3) || (o % 3 ? "" : 0)}${o >= 3 || !(o % 3) ? "回" : ""}${o % 3 ? `${o % 3}/3` : ""}` : `${Math.floor(o / 3)}.${o % 3}`);
const kmh = v => (v == null ? "–" : ja() ? `${Math.round(v * 1.609344)}km/h` : `${v.toFixed(1)} mph`);
const day = g => { const d = ja() ? new Date(Date.parse(g.utc) + 9 * 3600e3).toISOString().slice(5, 10) : g.date.slice(5); const [m, n] = d.split("-").map(Number); return ja() ? `${m}月${n}日` : `Mar ${n}`; };
const pHref = p => `#player/${p.id}`, stars = p => (p.m ? `<i class="mk" title="${esc(X().mark)}"></i>` : "");
const table = (head, rows, cls) => `<div class="wide"><table class="t ${cls || ""}"><thead><tr>${head.map(h => `<th scope="col">${esc(h)}</th>`).join("")}</tr></thead><tbody>${rows.map(r => `<tr>${r.map((c, i) => (i ? `<td>${c}</td>` : `<th scope="row">${c}</th>`)).join("")}</tr>`).join("")}</tbody></table></div>`;
const line = (cols, vals) => Object.fromEntries(cols.map((c, i) => [c, vals[i]]));

// ---------- tournament ----------
function gameRow(g, t) {
  const x = X(), a = t || g.away, o = L.other(g, a), s = L.own(g, a), w = L.won(g, a);
  return `<a class="gm" href="#game/${g.pk}"><span class="muted">${esc(day(g))}${t ? ` <span class="nw">${esc(x.round[g.round])}</span>` : ""}</span><span>${t ? `<b class="${w ? "w" : "l"}">${esc(w ? x.win : x.lose)}</b> ${esc(tn(o))}` : `${w ? `<b>${esc(tn(a))}</b>` : esc(tn(a))} – ${w ? esc(tn(o)) : `<b>${esc(tn(o))}</b>`}`}${g.early ? ` <small class="muted">${esc(x.early)}</small>` : ""}</span><strong>${s[0]}–${s[1]}</strong></a>`;
}
function pageHome(h) {
  const x = X(), f = D.games.find(g => g.round === "final"), c = L.won(f, f.away) ? f.away : f.home, s = L.own(f, c), q = D.games.find(g => g.round === "qf" && L.plays(g, "JPN"));
  const pr = L.record(D.games.filter(g => g.round === "pool"), "JPN"), js = L.own(q, "JPN");
  const lead = L.LEADERS.map(k => `<div class="card"><h3>${esc(typeof x.lead[k.k] === "function" ? x.lead[k.k](L.FLOOR) : x.lead[k.k])}</h3><ul class="lst">${L.top(D.players, k, 5).map(p => { const l = p.w[k.role]; return `<li><span>${link(pHref(p), pn(p))} <small class="muted">${esc(tn(p.t))}</small></span><strong>${k.k === "ops" ? r3(L.ops(l)) : k.k === "era" ? r2(L.era(l)) : k.v(l)}</strong></li>`; }).join("")}</ul></div>`).join("");
  h.innerHTML = `<h1>${esc(x.h_h(tn(c), tn(L.other(f, c)), s[0], s[1]))}</h1><p class="lead">${esc(x.h_lead)}</p>
    <div class="two"><div class="card ans"><h2>${esc(x.jp_h)}</h2><p class="big">${esc(x.fin[L.finish(D.games, "JPN")])}</p><p>${esc(x.jp_t(pr[0], pr[1], tn(L.other(q, "JPN")), js[0], js[1]))}</p><p class="acts">${link("#team/JPN", x.jp_go, "b")} ${link(`#game/${q.pk}`, x.jp_g, "b")}</p></div>
      <div class="card"><h2>${esc(x.find_h)}</h2><label class="small ink2" for="find">${esc(x.find_t)}</label><input type="search" id="find" placeholder="${esc(x.find_ph)}" autocomplete="off"><ul class="lst" id="found"></ul></div></div>
    <section><h2>${esc(x.br_h)}</h2><div class="three">${["qf", "sf", "final"].map(r => `<div class="card"><h3>${esc(x.round[r])}</h3>${D.games.filter(g => g.round === r).map(g => gameRow(g)).join("")}</div>`).join("")}</div><p class="muted small">${esc(x.br_n)}</p></section>
    <section><h2>${esc(x.lead_h)}</h2><div class="two">${lead}</div><p class="muted small">${esc(x.ops_is)}</p></section>
    <section><h2>${esc(x.pools_h)}</h2>${pools(r => `<span>${link(`#team/${r.t}`, tn(r.t))}${r.up ? ` <small class="up">${esc(x.up)}</small>` : ""}</span><strong>${esc(x.wl(...r.rec))}</strong>`)}</section>`;
  const inp = $("#find"), out = $("#found");
  inp.addEventListener("input", () => {
    const k = L.fold(inp.value), hit = k ? D.players.filter(p => L.fold(p.n).includes(k) || L.fold(p.j).includes(k)).sort((a, b) => !!b.m - !!a.m || a.id - b.id).slice(0, 6) : [];
    out.innerHTML = !k ? "" : hit.length ? hit.map(p => `<li><span>${link(pHref(p), pn(p))}${stars(p)}</span><small class="muted">${esc(tn(p.t))}</small></li>`).join("") : `<li>${esc(x.find_0)}</li>`;
  });
}
const pools = row => `<div class="two">${Object.keys(D.venues).map(id => `<div class="card"><h3>${esc(X().pool(id, D.venues[id][ja() ? 0 : 1]))}</h3><ul class="lst">${L.pool(D.teams, D.games, id).map(r => `<li>${row(r)}</li>`).join("")}</ul></div>`).join("")}</div>`;

// ---------- teams ----------
function pageTeams(h) {
  const x = X(), n = t => D.players.filter(p => p.t === t && p.m).length;
  h.innerHTML = `<h1>${esc(x.t_h)}</h1><p class="lead">${esc(x.t_lead)}</p>${pools(r => `<span>${link(`#team/${r.t}`, tn(r.t))} <small class="muted">${esc(x.fin[L.finish(D.games, r.t)])}</small></span><small class="ink2">${esc(x.t_m(n(r.t)))}</small>`)}`;
}
const nm = p => `${link(pHref(p), pn(p))}${stars(p)}`;
const batRow = (p, l) => [nm(p), l.PA, r3(L.avg(l)), r3(L.ops(l)), l.HR, l.RBI, l.H, l.AB, l.BB, l.K];
const pitRow = (p, l) => [nm(p), l.G, ip(l.outs), r2(L.era(l)), l.K, l.ER, l.R, l.H, l.BB, l.HR, l.NP];
function pageTeam(h, t) {
  if (!D.teams[t]) return nothing(h);
  const x = X(), ps = D.players.filter(p => p.t === t), rec = L.record(D.games, t), bat = ps.filter(p => p.w.bat && p.w.bat.PA).sort((a, b) => b.w.bat.PA - a.w.bat.PA || a.id - b.id), pit = ps.filter(p => p.w.pit).sort((a, b) => b.w.pit.outs - a.w.pit.outs || a.id - b.id), abs = ps.filter(p => !p.w.bat && !p.w.pit);
  h.innerHTML = `<p class="small">${link("#teams", `← ${x.t_h}`)}</p><h1>${esc(tn(t))}</h1><p class="lead">${esc(x.fin[L.finish(D.games, t)])}（${esc(x.wl(...rec))}）</p>`.replace(/（(.*?)）<\/p>$/, ja() ? "（$1）</p>" : " ($1)</p>") + `
    <section><h2>${esc(x.tg_h)}</h2><div class="card">${L.games(D.games, t).map(g => gameRow(g, t)).join("")}</div></section>
    <section><h2>${esc(x.bat_h)}</h2><p class="muted small">${esc(x.tm_mark)} <i class="mk"></i></p>${table(Object.values(x.bc), bat.map(p => batRow(p, p.w.bat)))}</section>
    <section><h2>${esc(x.pit_h)}</h2>${table(Object.values(x.pc), pit.map(p => pitRow(p, p.w.pit)))}</section>
    ${abs.length ? `<section><h2>${esc(x.abs_h)}</h2><p class="names">${abs.map(nm).join(ja() ? "、" : ", ")}</p><p class="muted small">${esc(x.abs_t)}</p></section>` : ""}`;
}

// ---------- game ----------
function pageGame(h, pk) {
  const gi = D.games.findIndex(g => String(g.pk) === pk), g = D.games[gi]; if (!g) return nothing(h);
  const x = X(), n = Math.max(9, g.innings.length), side = [g.away, g.home], lines = D.lines.filter(l => l[0] === gi), pas = D.pas.filter(p => p[0] === gi), rb = pas.filter(p => p[6] > 0);
  const ls = table(["", ...Array.from({ length: n }, (_, i) => i + 1), x.tot], side.map((t, s) => [L.won(g, t) ? `<b>${esc(tn(t))}</b>` : esc(tn(t)), ...Array.from({ length: n }, (_, i) => (g.innings[i] && g.innings[i][s] != null ? g.innings[i][s] : i < g.innings.length && !g.early && s === 1 ? "x" : "")), `<b>${g.score[s]}</b>`]), "ls");
  const box = s => { const mine = lines.filter(l => l[2] === s), b = mine.filter(l => l[5] && l[5][0]).sort((a, c) => a[3] - c[3]), first = i => pas.findIndex(a => a[4] === i), p = mine.filter(l => l[6]).sort((a, c) => first(a[1]) - first(c[1]));
    return `<section><h2>${esc(x.g_box(tn(side[s])))}</h2>${table(Object.values(x.bc), b.map(l => batRow(BY[l[1]], line(D.bat_cols, l[5]))))}${table(Object.values(x.pc), p.map(l => pitRow(BY[l[1]], { G: 1, ...line(D.pit_cols, l[6]) })), "two-t")}</section>`; };
  h.innerHTML = `<h1>${esc(x.g_h(tn(g.away), g.score[0], g.score[1], tn(g.home)))}</h1><p class="lead">${esc(`${day(g)} ${x.round[g.round]}${g.pool ? ` ${ja() ? "プール" : "Pool "}${g.pool}` : ""}`)} <span class="muted">${esc(ja() ? VENUES[g.venue] || g.venue : g.venue)}${g.early ? ` · ${esc(x.early)}` : ""}</span></p>
    <p class="acts">${side.map(t => link(`#team/${t}`, tn(t), "b")).join(" ")}</p>${ls}<p>${["W", "L", "S"].filter(k => g.dec[k]).map(k => `<span class="dec">${esc(x.g_dec[k])} ${link(pHref(BY[g.dec[k]]), pn(BY[g.dec[k]]))}</span>`).join(" ")}</p>
    <section><h2>${esc(x.g_sc)}</h2><div class="card">${rb.length ? `<ul class="lst sc">${rb.map(p => `<li><span class="muted">${esc(x.inn(p[1], p[2]))}</span><span>${esc(tn(side[p[2]]))}　${link(pHref(BY[p[3]]), pn(BY[p[3]]))}　${esc(EVENTS[p[5]][ja() ? 0 : 1])}</span><strong>${esc(x.rbi(p[6]))}</strong></li>`).join("")}</ul>` : esc(x.g_none)}</div><p class="muted small">${esc(x.g_sc_n)}</p></section>${box(0)}${box(1)}`;
}

// ---------- players ----------
const query = q => Object.keys(q).filter(k => q[k]).map(k => `${k}=${encodeURIComponent(q[k])}`).join("&");
function pagePlayers(h, arg, q) {
  const x = X(), role = arg === "pit" ? "pit" : "bat", st = { q: q.q || "", team: D.teams[q.team] ? q.team : "", sort: L.SORTS[role].includes(q.sort) ? q.sort : "mlb" };
  h.innerHTML = `<h1>${esc(x.p_h)}</h1><p class="lead">${esc(x.p_lead)}</p><div class="seg" id="seg">${["bat", "pit"].map(r => `<a href="#players/${r}${st.team ? `?team=${st.team}` : ""}" class="${r === role ? "on" : ""}">${esc(x.role[r])}</a>`).join("")}</div>
    <div class="flt"><label>${esc(x.q)}<input type="search" id="q" value="${esc(st.q)}" autocomplete="off"></label><label>${esc(x.team)}<select id="ft"><option value="">${esc(x.all)}</option>${Object.keys(D.teams).map(t => `<option value="${t}"${t === st.team ? " selected" : ""}>${esc(tn(t))}</option>`).join("")}</select></label>
      <label>${esc(x.sort)}<select id="fs">${L.SORTS[role].map(s => `<option value="${s}"${s === st.sort ? " selected" : ""}>${esc(x.sorts[role][s])}</option>`).join("")}</select></label></div><p class="muted small" id="pool"></p><div id="list"></div><p class="muted small">${esc(x.rank_n[role](L.FLOOR))}</p>`;
  const cells = p => { const w = p.w[role], m = p.l && p.l[role]; return role === "bat" ? [w && w.PA ? r3(L.ops(w)) : "–", w && w.PA ? w.HR : "–", m ? r3(L.ops(m)) : "–"] : [w ? r2(L.era(w)) : "–", w ? w.K : "–", m ? r2(L.era(m)) : "–"]; };
  function draw() {
    const k = L.fold(st.q), rows = L.sorted(role, D.players.filter(p => (!st.team || p.t === st.team) && (!k || L.fold(p.n).includes(k) || L.fold(p.j).includes(k))), st.sort), s = query({ q: st.q, team: st.team, sort: st.sort === "mlb" ? "" : st.sort });
    history.replaceState(null, "", `#players/${role}${s ? `?${s}` : ""}`);
    $("#pool").textContent = rows.length ? x.count(rows.length, Math.min(SHOWN, rows.length)) : "";
    $("#list").innerHTML = !rows.length ? `<p>${esc(x.none)}</p>` : `<div class="pl hd small muted"><span></span>${x.lh[role].map(t => `<span>${esc(t)}</span>`).join("")}</div>${rows.slice(0, SHOWN).map(p => `<a class="pl" href="${pHref(p)}"><span><b>${esc(pn(p))}</b> <small class="muted">${esc(tn(p.t))}</small></span>${cells(p).map(c => `<strong>${c}</strong>`).join("")}</a>`).join("")}${rows.length > SHOWN ? `<p><button class="b" id="more" type="button">${esc(x.more)}</button></p>` : ""}`;
    if ($("#more")) $("#more").addEventListener("click", () => { SHOWN += 60; draw(); });
  }
  $("#q").addEventListener("input", e => { st.q = e.target.value; SHOWN = 30; draw(); }); $("#ft").addEventListener("change", e => { st.team = e.target.value; SHOWN = 30; draw(); }); $("#fs").addEventListener("change", e => { st.sort = e.target.value; draw(); });
  draw();
}
const stat = rows => `<dl class="st">${rows.map(([k, v, n]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd>${n ? `<small>${esc(n)}</small>` : ""}</div>`).join("")}</dl>`;
const league = role => { const a = D.league[role === "bat" ? "hitting" : "pitching"], o = {}; for (const y in a) for (const k in a[y]) o[k] = (o[k] || 0) + a[y][k]; return o; };
function lineStats(role, l, avg) {
  const x = X(), s = x.st, m = avg && league(role), n = v => (m ? x.mlbavg(v) : "");
  return role === "bat" ? stat([[s.ops, r3(L.ops(l)), m && n(r3(L.ops(m)))], [s.avg, r3(L.avg(l)), m && n(r3(L.avg(m)))], [s.obp, r3(L.obp(l)), m && n(r3(L.obp(m)))], [s.slg, r3(L.slg(l)), m && n(r3(L.slg(m)))], [s.hr, l.HR], [s.kp, pct1(L.rate(l.K, l.PA)), m && n(pct1(m.K / m.PA))], [s.bp, pct1(L.rate(l.BB, l.PA)), m && n(pct1(m.BB / m.PA))], [s.pa, l.PA]])
    : stat([[s.era, r2(L.era(l)), m && n(r2(L.era(m)))], [s.whip, r2(L.whip(l)), m && n(r2(L.whip(m)))], [s.kp, pct1(L.rate(l.K, l.BF)), m && n(pct1(m.K / m.BF))], [s.bp, pct1(L.rate(l.BB, l.BF)), m && n(pct1(m.BB / m.BF))], [s.ip, ip(l.outs)], [s.bf, l.BF]]);
}
/* The first point of a pitch kind carries all of that kind. */
function pointText(role, d, o, all) {
  const t = X().pt[role];
  if (o.k === "cell") return t.cell(X().cells[o.c], o.good, r3(o.h / o.ab), r3(o.avg), o.h, o.ab);
  if (o.k === "side") return t.side(o.s, r3(L.sideOps(d.side[o.s])), r3(L.sideOps(d.side[o.s === "L" ? "R" : "L"])));
  const same = all.filter(q => q.k === o.k), f = o.k === "miss" ? pct : r3;
  return same[0] === o ? t[o.k](same.map(q => [pitch(q.pt), f(q.v), f(q.avg)]), o.good) : "";
}
function zoneCells(role, d, m) {
  const x = X(), all = d.cell.reduce((a, c) => a + c.n, 0);
  return d.cell.map((c, i) => {
    const p = D.pool[role].cell[i], good = (v, a, s) => Math.max(-1, Math.min(1, (v - a) / s));
    if (m === "avg") return { main: r3(L.rate(c.h, c.ab)), sub: x.z_ab(c.h, c.ab), d: c.ab < 10 ? null : good(c.h / c.ab, p.h / p.ab, 0.15) };
    if (m === "miss") return { main: pct(L.rate(c.miss, c.sw)), sub: x.z_sw(c.miss, c.sw), d: c.sw < 10 ? null : good(c.miss / c.sw, p.miss / p.sw, 0.15) };
    return { main: pct(L.rate(c.n, all)), sub: x.z_n(c.n), d: all < 10 ? null : good(c.n / all, 1 / 9, 0.09) };
  });
}
function details(role, st, all) {
  const x = X(), ys = ["all", "2025", "2024"].filter(s => all[s]), s = ys.includes(st.s) ? st.s : "all", d = all[s], zm = ["avg", "miss", "n"].includes(st.z) ? st.z : "avg", seg = (k, opts, on) => `<div class="seg" data-k="${k}">${opts.map(([v, t]) => `<button type="button" data-v="${v}" class="${v === on ? "on" : ""}" aria-pressed="${v === on}">${esc(t)}</button>`).join("")}</div>`;
  const y = x.y, ten = (a, n) => (n >= 10 ? r3(a / n) : "–"), rows = Object.entries(d.pitch), f = ja() ? 2.54 : 1, sh = r => `<span class="shw">${Charts.share(r.share, Math.max(...rows.map(q => q[1].share)))}${pct(r.share)}</span>`;
  const pt = role === "bat" ? table([y.p, y.sh, y.avg, y.slg, y.miss, y.chase], rows.map(([k, r]) => [esc(pitch(k)), sh(r), ten(r.h, r.ab), ten(r.tb, r.ab), pct(L.rate(r.miss, r.sw)), pct(L.rate(r.chase, r.out))]))
    : table([y.p, y.sh, y.v, y.max, y.miss, y.avg, y.slg, y.vl, y.vr, y.two], rows.map(([k, r]) => [esc(pitch(k)), sh(r), kmh(r.mph), kmh(r.max), pct(L.rate(r.miss, r.sw)), ten(r.h, r.ab), ten(r.tb, r.ab), pct(r.vL), pct(r.vR), pct(r.two)]));
  const sd = ["L", "R"].map(k => { const v = d.side[k]; return [esc(x.s_n[role][k]), v.pa, r3(L.rate(v.h, v.ab)), r3(L.sideOps(v)), pct(L.rate(v.k, v.pa)), pct(L.rate(v.bb, v.pa)), v.hr]; });
  const b = d.ball, ty = Object.values(b.types).reduce((a, v) => a + v, 0), bars = (rs, n) => `<div class="bars">${rs.map(([t, v]) => `<div><span>${esc(t)}</span><i><b style="width:${(100 * v / (n || 1)).toFixed(1)}%"></b></i><strong>${pct(L.rate(v, n))}</strong></div>`).join("")}</div>`;
  const dots = all.all.ball.dots && all.all.ball.dots.filter(q => s === "all" || q[3] === Number(s)), hit = st.b === "hit";
  const mv = role === "pit" ? rows.filter(([, r]) => r.mx != null) : [];
  return `<div class="hl"><h2>${esc(x.det_h)}</h2>${seg("s", ys.map(v => [v, x.season[v]]), s)}</div>
    <div class="two"><div class="card"><h3>${esc(x.z_h[role])}</h3>${seg("z", ["avg", "miss", "n"].map(v => [v, x.z_m[v][role]]), zm)}${Charts.zone(zoneCells(role, d, zm), x)}<p class="key small"><span><i class="k warm"></i>${esc(x.z_hot[zm])}</span><span><i class="k cool"></i>${esc(x.z_cold[zm])}</span></p><p class="muted small">${esc(zm === "n" ? x.z_nt : x.z_t[role] + sp() + x.z_few)}</p></div>
      <div class="card"><h3>${esc(x.s_h[role])}</h3>${table(x.s_c, sd)}<h3 class="gap">${esc(x.b_h[role])}</h3>${b.dir ? bars(b.dir.map((v, i) => [x.b_dir[i], v]), b.n) : ""}${bars(Object.entries(b.types).map(([k, v]) => [x.b_ty[k], v]), ty)}<p class="small ink2">${esc(x.b_ev)} ${esc(kmh(b.ev))}　${esc(x.b_hard)} ${pct(L.rate(b.hard[0], b.hard[1]))}</p></div></div>
    <section><h2>${esc(x.y_h[role])}</h2>${pt}<p class="muted small">${esc(x.y_n)}</p></section>
    ${mv.length ? `<section><h2>${esc(x.mv_h)}</h2><div class="card mvc">${Charts.movement(mv.map(([k, r]) => ({ t: pitch(k), x: r.mx, y: r.mz })), f, x.unit, x.mv_x, x.mv_y)}<div><p>${esc(x.mv_t)}</p>${table([y.p, x.mv_x, x.mv_y], mv.map(([k, r]) => [esc(pitch(k)), `${Math.round(r.mx * f)}${sp()}${x.unit}`, `${Math.round(r.mz * f)}${sp()}${x.unit}`]))}</div></div></section>` : ""}
    ${dots && dots.length ? `<section><h2>${esc(x.b_dots)}</h2><div class="card">${seg("b", [["all", x.b_f.all], ["hit", x.b_f.hit]], hit ? "hit" : "all")}${Charts.spray(dots, hit, `${x.b_dots} ${x.b_n(dots.length)}`)}<p class="key small">${x.b_k.map((t, i) => (hit && !i ? "" : `<span><i class="k d${i}"></i>${esc(t)} ${dots.filter(q => q[2] === i).length}</span>`)).join("")}</p></div></section>` : ""}`;
}
function log(role, p) {
  const x = X(), i = role === "bat" ? 3 : 4, mine = D.pas.filter(a => a[i] === p.id); if (!mine.length) return "";
  const ft = v => (v == null ? null : ja() ? Math.round(v * 0.3048) : Math.round(v)), gs = [...new Set(mine.map(a => a[0]))];
  return `<section><h2>${esc(x.log_h[role])}</h2>${gs.map(gi => { const g = D.games[gi], ls = D.lines.find(l => l[0] === gi && l[1] === p.id), l = role === "bat" ? line(D.bat_cols, ls[5]) : line(D.pit_cols, ls[6]), o = L.other(g, p.t);
    return `<details${gs.length === 1 ? " open" : ""}><summary><span>${esc(day(g))}　${esc(x.vs(tn(o)))}</span> <b>${esc(role === "bat" ? x.w_bat(1, l.AB, l.H, l.HR, l.RBI).replace(/^1試合 | in 1 game/, "") : x.w_pit(1, ip(l.outs), l.ER, l.K).replace(/^1試合 |^1 game, /, ""))}</b></summary>${table(x.log_c[role], mine.filter(a => a[0] === gi).map(a => { const q = BY[a[role === "bat" ? 4 : 3]]; return [esc(x.inn(a[1], a[2])), link(pHref(q), pn(q)), `<b class="${["single", "double", "triple", "home_run"].includes(a[5]) ? "w" : ""}">${esc(EVENTS[a[5]][ja() ? 0 : 1])}</b>${a[6] ? ` <small>${esc(x.rbi(a[6]))}</small>` : ""}`, a[7] ? `${esc(pitch(a[7]))} ${esc(kmh(a[8]))}` : "–", a[9] ? esc(x.hitb(ja() ? Math.round(a[9] * 1.609344) : a[9], ft(a[11]))) : "–"]; }), "log")}<p class="small">${link(`#game/${g.pk}`, x.g_h(tn(g.away), g.score[0], g.score[1], tn(g.home)))}</p></details>`; }).join("")}</section>`;
}
async function pagePlayer(h, id, q) {
  const p = BY[id]; if (!p) return nothing(h);
  const x = X(), my = ++TICK, roles = ["bat", "pit"].filter(r => (r === "bat" ? p.w.bat && p.w.bat.PA : p.w.pit) || (p.m && p.m.includes(r)));
  if (!roles.length) roles.push(p.pos === "P" ? "pit" : "bat");
  roles.sort((a, b) => (p.m ? p.m.includes(b) - p.m.includes(a) : 0) || (p.pos === "P" ? (a === "pit" ? -1 : 1) : 0));
  let m = null;
  if (p.m) { if (!PAGES[id]) { const r = await fetch(`data/p/${id}.json`); if (!r.ok) throw new Error(`player ${id}: ${r.status}`); PAGES[id] = await r.json(); } if (my !== TICK) return; m = PAGES[id]; }
  const st = { r: roles.includes(q.r) ? q.r : roles[0], s: q.s, z: q.z, b: q.b };
  function draw() {
    const r = st.r, w = p.w[r], a = m && m[r], pts = a ? a.all.points : [], hand = [r === "bat" && x.hand.b[p.b], x.hand.h[p.h]].filter(Boolean), list = g => { const l = pts.filter(o => o.good === g); return l.length ? `<div><h3 class="${g ? "good" : "hot"}">${esc((g ? x.good : x.bad)[r])}</h3><ul class="pts">${l.map(o => pointText(r, a.all, o, l)).filter(Boolean).map(t => `<li>${esc(t)}</li>`).join("")}</ul></div>` : ""; };
    const n = D.players.filter(o => o.m && o.m.includes(r)).length, played = p.w.bat || p.w.pit;
    h.innerHTML = `<p class="small">${link(`#team/${p.t}`, `← ${tn(p.t)}`)}</p><h1>${esc(pn(p))}</h1><p class="lead">${ja() && p.j ? `<span class="muted">${esc(p.n)}</span>　` : ""}${esc([...hand, p.club].filter(Boolean).join(ja() ? "・" : ", "))}</p>
      ${roles.length > 1 ? `<div class="seg" data-k="r">${roles.map(k => `<button type="button" data-v="${k}" class="${k === r ? "on" : ""}" aria-pressed="${k === r}">${esc(x.role[k])}</button>`).join("")}</div>` : ""}
      <div class="two top2"><div class="card ans"><h2>${esc(x.w_h)}</h2>${w && (r === "pit" || w.PA) ? `<p class="big">${esc(r === "bat" ? x.w_bat(w.G, w.AB, w.H, w.HR, w.RBI) : x.w_pit(w.G, ip(w.outs), w.ER, w.K))}</p>${lineStats(r, w)}<p class="muted small gap">${esc(x.few)}</p>` : `<p>${esc(played ? "–" : x.w_no)}</p>`}</div>
        <div class="card"><h2>${esc(x.m_h)}</h2>${a ? lineStats(r, a.all.line, true) : `<p>${esc(p.m ? x.m_no_role[r] : x.m_no)}</p>`}</div></div>
      ${a ? `<section><h2>${esc(x.pt_h)}</h2><div class="card">${pts.length ? `<div class="${pts.some(o => o.good) && pts.some(o => !o.good) ? "two" : ""}">${list(true)}${list(false)}</div>` : `<p>${esc(x.pt_none)}</p>`}<p class="muted small gap">${esc(x.pt_n[r](n))}</p></div></section><section>${details(r, st, a)}</section>` : ""}${log(r, p)}`;
    h.querySelectorAll("[data-k] button").forEach(b => b.addEventListener("click", () => {
      const k = b.parentElement.dataset.k, v = b.dataset.v, y = scrollY; st[k] = v;
      const s = query({ r: st.r === roles[0] ? "" : st.r, s: st.s === "all" ? "" : st.s, z: st.z === "avg" ? "" : st.z, b: st.b === "all" ? "" : st.b });
      history.replaceState(null, "", `#player/${id}${s ? `?${s}` : ""}`); draw(); scrollTo(0, y);
      const again = h.querySelector(`[data-k="${k}"] [data-v="${v}"]`); if (again) again.focus({ preventScroll: true });
    }));
  }
  draw(); document.title = `${pn(p)} | ${x.title}`;
}

// ---------- about, frame ----------
function pageHow(h) {
  const x = X();
  h.innerHTML = `<h1>${esc(x.how_h)}</h1>${x.how.map(([a, b]) => `<section><h2>${esc(a)}</h2><p>${esc(b)}</p></section>`).join("")}<section><h2>${esc(x.how_src)}</h2><p>${esc(x.how_src_t)}</p><p>${link(GH, x.src)}</p></section>`;
}
function nothing(h) { h.innerHTML = `<h1>${esc(X().nf)}</h1><p>${link("#home", X().nf_go)}</p>`; }
const ROUTES = { home: pageHome, teams: pageTeams, team: pageTeam, players: pagePlayers, player: pagePlayer, game: pageGame, how: pageHow };
const TAB = { team: "teams", player: "players", game: "home" };
async function route(keep) {
  const x = X(), [path, qs] = (location.hash.slice(1) || "home").split("?"), [page, arg] = path.split("/"), q = Object.fromEntries(new URLSearchParams(qs || "")), h = $("#app");
  document.documentElement.lang = LANG; document.title = x.title; $("#title").textContent = x.title; $("#footer").textContent = x.foot;
  $("#nav").innerHTML = Object.keys(x.nav).map(k => `<a href="#${k}" class="${k === (TAB[page] || page) ? "on" : ""}"${k === (TAB[page] || page) ? ' aria-current="page"' : ""}>${esc(x.nav[k])}</a>`).join("");
  document.querySelectorAll(".lang button").forEach(b => { b.classList.toggle("on", b.dataset.lang === LANG); b.setAttribute("aria-pressed", b.dataset.lang === LANG); });
  if (page !== "player") TICK++;
  if (!keep) SHOWN = 30;
  try { await (ROUTES[page] || nothing)(h, arg, q); if (page === "team" && D.teams[arg]) document.title = `${tn(arg)} | ${x.title}`; } catch (e) { console.error(e); h.innerHTML = `<p class="alert">${esc(x.err)}</p>`; }
  if (!keep) scrollTo(0, 0);
}
document.querySelectorAll(".lang button").forEach(b => b.addEventListener("click", () => { LANG = b.dataset.lang; try { localStorage.setItem("wbc_site_lang", LANG); } catch (e) { /* storage blocked */ } if (D) route(true); }));
addEventListener("hashchange", () => { if (D) route(); });
(async () => {
  $("#app").innerHTML = `<p>${esc(X().load)}</p>`;
  try { const r = await fetch("data/site.json"); if (!r.ok) throw new Error(r.status); D = await r.json(); } catch (e) { console.error(e); $("#app").innerHTML = `<p class="alert">${esc(X().err)}</p>`; return; }
  D.players.forEach(p => { BY[p.id] = p; }); route();
})();
