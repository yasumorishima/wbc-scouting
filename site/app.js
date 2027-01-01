/* WBC 2026: results, and the players' MLB data from before the tournament (static, GitHub Pages).
 * Data: data/site.json, data/g/<pk>.json (plays for the 3D view) and data/p/<id>.json, written by site_build/build.py.
 * 3D: replay.js (player) and scene.js (ballpark), loaded when a page needs them; play.js and story.js do the numbers and the words.
 * Address: #home, #teams, #team/<code>, #players/<bat|pit>?q=&team=&sort=, #player/<id>?s=&z=&b=, #game/<pk>?p=<plate appearance>&v=all, #stars, #rank, #how. */
"use strict";
const L = WBC, GH = "https://github.com/yasumorishima/wbc-scouting", { esc } = Charts;
let D = null, LANG = "ja", SHOWN = 30, BY = Object.create(null), TICK = 0;
const shotAt = f => `shots/${document.documentElement.dataset.theme === "light" ? "day/" : ""}${f}.jpg`; // the pictures follow the page: day game on the light one
addEventListener("themechange", () => document.querySelectorAll('img[src^="shots/"]').forEach(i => { i.src = shotAt(i.getAttribute("src").split("/").pop().replace(".jpg", "")); }));
const PAGES = {}, GAMES = {};
try { if (localStorage.getItem("wbc_site_lang") === "en") LANG = "en"; } catch (e) { /* storage blocked */ }
const X = () => TXT[LANG], $ = s => document.querySelector(s), ja = () => LANG === "ja", sp = () => (ja() ? "" : " ");
const NEXT = '<svg class="nx" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>', PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5l12 7-12 7z"/></svg>';
const link = (h, t, c) => `<a href="${esc(h)}"${c ? ` class="${c}"` : ""}>${esc(t)}</a>`;
const tn = t => D.teams[t][ja() ? "ja" : "en"], pn = p => (ja() && p.j) || p.n, pitch = k => (PITCHES[k] ? PITCHES[k][ja() ? 0 : 1] : ja() ? "その他" : "other");
const r3 = v => (v == null ? "–" : v.toFixed(3).replace(/^0/, "")), r2 = v => (v == null ? "–" : v.toFixed(2)), pct = v => (v == null ? "–" : `${Math.round(100 * v)}%`), pct1 = v => (v == null ? "–" : `${(100 * v).toFixed(1)}%`);
const ip = o => (ja() ? `${Math.floor(o / 3) || (o % 3 ? "" : 0)}${o >= 3 || !(o % 3) ? "回" : ""}${o % 3 ? `${o % 3}/3` : ""}` : `${Math.floor(o / 3)}.${o % 3}`);
const kmh = v => (v == null ? "–" : ja() ? `${Math.round(v * 1.609344)}km/h` : `${v.toFixed(1)} mph`);
const day = g => { const d = ja() ? new Date(Date.parse(g.utc) + 9 * 3600e3).toISOString().slice(5, 10) : g.date.slice(5); const [m, n] = d.split("-").map(Number); return ja() ? `${m}月${n}日` : `Mar ${n}`; };
const pHref = p => `#player/${p.id}`, stars = p => (p.m ? `<i class="mk" title="${esc(X().mark)}"></i>` : "");
const table = (head, rows, cls) => `<div class="wide"><table class="t ${cls || ""}"><thead><tr>${head.map(h => `<th scope="col">${esc(h)}</th>`).join("")}</tr></thead><tbody>${rows.map(r => `<tr>${r.map((c, i) => (i ? `<td>${c}</td>` : `<th scope="row">${c}</th>`)).join("")}</tr>`).join("")}</tbody></table></div>`;
const flag = t => `<img class="fl" src="flags/${t}.svg" alt="" width="32" height="24">`, ft = t => `${flag(t)}${esc(tn(t))}`;
const short = id => { const n = pn(BY[id]), a = n.split(ja() ? /[・ ]/ : " "); return a.length > 1 && /^(Jr\.?|II|III)$/.test(a[a.length - 1]) ? a[a.length - 2] : a[a.length - 1]; };
// shirt, pants and cap of each team in the 3D view
const KIT = { JPN: ["#f4f5f8", "#e9ebf0", "#14213d"], USA: ["#1f3b75", "#e9ebf0", "#b3202c"], VEN: ["#8c1c2e", "#ece7dc", "#1d2a5c"], KOR: ["#2b57a5", "#eef0f4", "#1b2f5e"], AUS: ["#f2c230", "#1f5a3a", "#1f5a3a"], CZE: ["#d8232f", "#eef0f4", "#1c3f7a"], DOM: ["#1e4fa3", "#eef0f4", "#c8202f"], PUR: ["#d23440", "#eef0f4", "#22509c"], MEX: ["#0f6b4a", "#eef0f4", "#b5232e"], ITA: ["#2f7fd0", "#eef0f4", "#163f73"], NED: ["#f07a1f", "#eef0f4", "#26407c"], CUB: ["#c4202e", "#eef0f4", "#1f3f86"], CAN: ["#d42a30", "#eef0f4", "#2a2a2e"], COL: ["#f3c51f", "#eef0f4", "#1f3f86"], BRA: ["#f3d22b", "#2a6b3d", "#22508f"], GBR: ["#26407c", "#eef0f4", "#c4202e"], ISR: ["#4a86d8", "#eef0f4", "#1f3f7a"], NCA: ["#3a78c8", "#eef0f4", "#234a86"], PAN: ["#c4202e", "#eef0f4", "#1f3f86"], TPE: ["#2456b0", "#eef0f4", "#152f66"] };
const plays = async pk => { if (!GAMES[pk]) { const r = await fetch(`data/g/${pk}.json`); if (!r.ok) throw new Error(`game ${pk}: ${r.status}`); const d = await r.json(), f = d.v && await Parks.get(d.v[0], 2026, d.v[1]); if (f) d.f = f; GAMES[pk] = d; } return GAMES[pk]; };
const say = (g, pl) => { const s = [g.away, g.home]; return Story.of(pl, { ja: ja(), team: tn(s[pl.b]), other: tn(s[1 - pl.b]), player: id => pn(BY[id]), pitchName: pitch }); };
/* The 3D player for one game in a box of the page. */
async function stage(host, g, o) {
  const my = TICK, [R, d] = await Promise.all([import("./replay.js"), plays(g.pk)]); CLOSE = R.close; if (my !== TICK || !host.isConnected) return null;
  const s = [g.away, g.home], kit = pl => { const a = KIT[s[pl.b]], b = KIT[s[1 - pl.b]], light = c => parseInt(c.slice(1, 3), 16) * 0.3 + parseInt(c.slice(3, 5), 16) * 0.6 + parseInt(c.slice(5), 16) * 0.1; return { bat: a, field: Math.abs(light(a[0]) - light(b[0])) < 35 ? ["#f1f2f5", "#dfe3ea", b[0]] : b }; };
  return R.mount(host, { plays: d.p, field: d.f, game: g, x: X().v, team: t => tn(t), flag, short, colors: kit, say: pl => say(g, pl), onScene: () => {}, ...o });
}
const line = (cols, vals) => Object.fromEntries(cols.map((c, i) => [c, vals[i]]));

// ---------- tournament ----------
function gameRow(g, t) {
  const x = X(), a = t || g.away, o = L.other(g, a), s = L.own(g, a), w = L.won(g, a);
  return `<a class="gm${t ? " by" : ""}" href="#game/${g.pk}"><span class="muted">${esc(day(g))}${t ? ` <span class="nw">${esc(x.round[g.round])}</span>` : ""}</span><span>${t ? `<b class="${w ? "w" : "l"}">${esc(w ? x.win : x.lose)}</b> <span class="nb">${ft(o)}</span>` : `<span class="nb">${flag(a)}${w ? `<b>${esc(tn(a))}</b>` : esc(tn(a))}</span> <i class="vs">–</i> <span class="nb">${flag(o)}${w ? esc(tn(o)) : `<b>${esc(tn(o))}</b>`}</span>`}${g.early ? ` <small class="muted">${esc(x.early)}</small>` : ""}</span>${t ? `<span class="rd"><span class="bl r">${dots(s[1], "a")}</span><span class="bl">${dots(s[0], "g")}</span></span>` : ""}<strong>${s[0]}–${s[1]}</strong></a>`;
}
/* One game of the knockout round, the winner on top. */
const tie = g => `<a class="tie${L.plays(g, "JPN") ? " jp" : ""}" href="#game/${g.pk}">${[g.away, g.home].map((t, i) => [t, g.score[i]]).sort((a, b) => b[1] - a[1]).map(([t, n]) => `<span class="${L.won(g, t) ? "won" : ""}">${flag(t)}<span>${esc(tn(t))}</span><strong>${n}</strong></span>`).join("")}</a>`;
const wall = line => `<div class="wall${line ? " line" : ""}">${Object.keys(D.teams).map(t => ({ t, k: ["win", "second", "sf", "qf", "pool"].indexOf(L.finish(D.games, t)) })).sort((a, b) => (b.t === "JPN" && ja()) - (a.t === "JPN" && ja()) || a.k - b.k || (a.t < b.t ? -1 : 1)).map(({ t }) => `<a href="#team/${t}">${flag(t)}<b>${esc(tn(t))}</b>${line ? "" : `<small>${esc(X().fin[L.finish(D.games, t)])}</small>`}</a>`).join("")}</div>`;
const sceneHref = s => `#game/${s.pk}?p=${s.i}`;
let ALLSC = false; // all ten plays opened: stays so when the reader comes back from one
async function pageHome(h) {
  const x = X(), k2 = ja() ? "ja" : "en", by = r => D.games.filter(g => g.round === r), f = by("final")[0], c = L.won(f, f.away) ? f.away : f.home, o = L.other(f, c), s = L.own(f, c), semi = by("sf");
  const hero = D.scenes[0], hit = D.pas[D.first[D.games.indexOf(f)] + hero.i], how = L.decided(f).k; // the play that decided the final
  const jg = L.games(D.games, "JPN"), q = jg.find(g => g.round === "qf"), foe = L.other(q, "JPN"), scenes = [...D.scenes].sort((a, b) => !!b.top - !!a.top), top = scenes.filter(e => e.top).length;
  h.innerHTML = `<div class="home"><div><h1>${x.home_h(tn(c), tn(o), s[0], s[1], x.round[L.finish(D.games, "JPN")]).map(t => `<span>${esc(t)}</span>`).join(ja() ? "" : " ")}</h1><p class="ink2 sub">${esc(x.home_p(Object.keys(D.teams).length, D.games.length))}</p></div>
    <div class="first"><section class="hero"><div class="stage" id="stage"><div class="view"><img class="poster" src="${shotAt(`${hero.pk}-${hero.i}`)}" alt="${esc(hero[k2])}"></div></div><p class="told"><b>${esc(x.home_s(short(hit[3]), hit[1], hit[2], EVENTS[hit[5]][ja() ? 0 : 1], how))}</b>${sp()}${esc(x.home_w(tn(c), tn(o), s[0], s[1]))}</p><p class="acts"><button type="button" class="b pri" id="hit">${PLAY}${esc(x.home_go)}</button>${link(`#game/${f.pk}`, x.hero_go, "b")}</p></section>
      <section class="card jpg"><h2>${flag("JPN")}${esc(x.jp_h(jg.length))}</h2><p class="ink2">${esc(x.jp_t(L.record(by("pool"), "JPN")[0], tn(foe), ...L.lead(q, "JPN"), L.decided(q).i + 1))}</p><ol>${jg.map(g => { const t = L.other(g, "JPN"), w = L.won(g, "JPN"), n = L.own(g, "JPN"); return `<li><a href="#game/${g.pk}">${flag(t)}<span><small>${esc(x.round[g.round])}</small> ${esc(tn(t))}</span><span class="nw"><b class="${w ? "good" : "hot"}">${esc(w ? x.win : x.lose)}</b> <strong>${n[0]}-${n[1]}</strong></span>${NEXT}</a></li>`; }).join("")}</ol></section></div>
    <section class="road"><h2>${esc(x.br_h)}</h2><div class="cup"><div><p class="rds"><span>${esc(x.round.qf)}</span><span>${esc(x.round.sf)}</span></p>${semi.map(g => `<div class="half"><div class="qs">${[g.away, g.home].sort((a, b) => L.won(g, b) - L.won(g, a)).map(t => tie(by("qf").find(e => L.plays(e, t)))).join("")}</div><i class="arm"></i>${tie(g)}</div>`).join("")}</div><div class="fin"><p>${esc(x.round.final)}</p>${tie(f)}</div></div></section>
    <section class="best"><h2>${esc(x.sc_h)}</h2><p class="ink2">${esc(x.sc_t)}</p><div class="shots">${scenes.map((e, i) => `<a href="${sceneHref(e)}"${i < top || ALLSC ? "" : " hidden"}><span class="im"><img src="${shotAt(`${e.pk}-${e.i}`)}" alt="" loading="lazy" width="640" height="360"><i></i></span><b>${esc(e[k2])}</b><small>${esc(e[`${k2}2`])}</small></a>`).join("")}</div>${ALLSC ? "" : `<p class="acts"><button type="button" class="b" id="allsc">${esc(x.sc_all(scenes.length))}</button></p>`}</section>
    <div class="ways">${[["stars", x.star_h], ["rank", x.rank_h]].map(([k, t]) => `<a href="#${k}">${esc(t)}${NEXT}</a>`).join("")}</div>
    <section><h2>${esc(x.team_h)}</h2>${wall(true)}<p class="ink2 gap">${esc(x.wbc)}</p></section>
    <section class="card"><h2>${esc(x.find_h)}</h2><label class="small ink2" for="find">${esc(x.find_t)}</label><input type="search" id="find" placeholder="${esc(x.find_ph)}" autocomplete="off"><ul class="lst" id="found"></ul></section></div>`;
  let st = null, want = false; const move = () => { if (!st) { want = true; return; } st.show(hero.i); if (innerWidth < 1000) $("#stage").scrollIntoView({ block: "nearest", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); };
  $("#hit").addEventListener("click", move);
  if ($("#allsc")) $("#allsc").addEventListener("click", e => { ALLSC = true; const a = h.querySelectorAll(".shots a"); a.forEach(b => { b.hidden = false; }); e.target.parentElement.remove(); a[top].focus({ preventScroll: true }); });
  const inp = $("#find"), out = $("#found");
  inp.addEventListener("input", () => {
    const k = L.fold(inp.value), hit = k ? D.players.filter(p => L.fold(p.n).includes(k) || L.fold(p.j).includes(k)).sort((a, b) => !!b.m - !!a.m || a.id - b.id).slice(0, 6) : [];
    out.innerHTML = !k ? "" : hit.length ? hit.map(p => `<li><span>${flag(p.t)}${link(pHref(p), pn(p))}</span><small class="muted">${esc(tn(p.t))}</small></li>`).join("") : `<li>${esc(x.find_0)}</li>`;
  });
  const my = TICK;
  try {
    const d = await plays(f.pk); if (my !== TICK) return;
    st = await stage($("#stage"), f, { at: hero.i, list: scoring(d.p), play: false, poster: shotAt(`${hero.pk}-${hero.i}`) });
  } catch (e) { lost(my, e); if (my === TICK) $("#hit").remove(); return; }
  if (st && want) move();
}
const lead = k => L.top(D.players, k, 5), away = (h, t) => `<p class="acts gap">${link(h, t, "b")}</p>`;
function pageStars(h) {
  const x = X();
  h.innerHTML = `<p class="small">${link("#home", `← ${x.nav.home}`)}</p><h1>${esc(x.star_h)}</h1><section class="two">${[["hr", "HR"], ["k", "K"]].map(([k, v]) => { const e = L.LEADERS.find(l => l.k === k), l = lead(e), m = l[0].w[e.role][v]; return `<div class="card"><h2>${esc(x.star[k])}</h2>${l.map(p => `<a class="rk" href="${pHref(p)}">${flag(p.t)}<span><b>${esc(pn(p))}</b><i><b style="width:${100 * p.w[e.role][v] / m}%"></b></i></span><strong>${p.w[e.role][v]}<small>${esc(x.u[k])}</small></strong></a>`).join("")}</div>`; }).join("")}</section>${away("#rank", x.rank_h)}`;
}
function pageRank(h) {
  const x = X();
  h.innerHTML = `<p class="small">${link("#home", `← ${x.nav.home}`)}</p><h1>${esc(x.rank_h)}</h1><p class="lead">${esc(x.ops_is)}</p><section class="two">${L.LEADERS.filter(l => l.k === "ops" || l.k === "era").map(e => `<div class="card"><h2>${esc(x.lead[e.k](L.FLOOR))}</h2><ul class="lst">${lead(e).map(p => `<li><span>${flag(p.t)}${link(pHref(p), pn(p))} <small class="muted">${esc(tn(p.t))}</small></span><strong>${e.k === "ops" ? r3(L.ops(p.w.bat)) : r2(L.era(p.w.pit))}</strong></li>`).join("")}</ul>${away(`#players/${e.role}`, x.rank_l[e.role])}</div>`).join("")}</section>${away("#stars", x.star_h)}`;
}
/* The plays did not come: say so where the picture would be; the rest of the page stays. */
const lost = (my, e) => { console.error(e); const s = $("#stage"); if (my !== TICK || !s) return; if (!s.querySelector(".poster")) s.innerHTML = ""; s.insertAdjacentHTML("beforeend", `<p class="alert">${esc(X().no3)}</p>`); };
const scoring = ps => ps.map((p, i) => i).filter(i => Play.runsIn(ps[i]));
const pools = row => `<div class="two">${Object.keys(D.venues).map(id => `<div class="card"><h3>${esc(X().pool(id, D.venues[id][ja() ? 0 : 1]))}</h3><ul class="lst">${L.pool(D.teams, D.games, id).map(r => `<li>${row(r)}</li>`).join("")}</ul></div>`).join("")}</div>`;

// ---------- teams ----------
function pageTeams(h) {
  const x = X();
  h.innerHTML = `<h1>${esc(x.t_h)}</h1><p class="lead">${esc(x.team_t)}</p>${wall()}<section><h2>${esc(x.pools_h)}</h2>${pools(r => `<span><a href="#team/${r.t}">${flag(r.t)}${esc(tn(r.t))}</a>${r.up ? ` <small class="up">${esc(x.up)}</small>` : ""}</span><strong>${esc(x.wl(...r.rec))}</strong>`)}</section><section><h2>${esc(x.tg_all(D.games.length))}</h2><div class="card">${[...D.games].reverse().map(g => gameRow(g)).join("")}</div></section>`;
}
const nm = p => `${link(pHref(p), pn(p))}${stars(p)}`;
const batRow = (p, l) => [nm(p), l.PA, r3(L.avg(l)), r3(L.ops(l)), l.HR, l.RBI, l.H, l.AB, l.BB, l.K];
const pitRow = (p, l) => [nm(p), l.G, ip(l.outs), r2(L.era(l)), l.K, l.ER, l.R, l.H, l.BB, l.HR, l.NP];
function pageTeam(h, t) {
  if (!Object.hasOwn(D.teams, t || "")) return nothing(h);
  const x = X(), ps = D.players.filter(p => p.t === t), rec = L.record(D.games, t), bat = ps.filter(p => p.w.bat && p.w.bat.PA).sort((a, b) => b.w.bat.PA - a.w.bat.PA || a.id - b.id), pit = ps.filter(p => p.w.pit).sort((a, b) => b.w.pit.outs - a.w.pit.outs || a.id - b.id), abs = ps.filter(p => !p.w.bat && !p.w.pit);
  const best = (l, k) => [...l].sort((a, b) => k(b) - k(a) || a.id - b.id).slice(0, 4), hot = [...best(bat, p => p.w.bat.HR * 3 + p.w.bat.H + p.w.bat.RBI).map(p => [p, "bat"]), ...best(pit, p => p.w.pit.K + p.w.pit.outs / 3).map(p => [p, "pit"])];
  h.innerHTML = `<p class="small">${link("#teams", `← ${x.t_h}`)}</p><h1 class="tt">${flag(t)}${esc(tn(t))}</h1><p class="lead">${esc(x.fin[L.finish(D.games, t)])}（${esc(x.wl(...rec))}）</p>`.replace(/（(.*?)）<\/p>$/, ja() ? "（$1）</p>" : " ($1)</p>") + `
    <section><h2>${esc(x.tg_h)}</h2><p class="bkey small">${[["a", x.why.lost], ["g", x.why.got]].map(([c, t]) => `<span><i class="${c}"></i>${esc(t)}</span>`).join("")}</p><div class="card">${L.games(D.games, t).map(g => gameRow(g, t)).join("")}</div></section>
    <section><h2>${esc(x.t_star)}</h2>${["bat", "pit"].map(r => ballKey(r, x.role[r])).join("")}<div class="faces">${hot.map(([p, r]) => { const l = p.w[r]; return `<a href="${pHref(p)}?r=${r}"><small>${esc(x.role[r])}</small><b>${esc(pn(p))}</b><span>${esc(r === "bat" ? x.say_bat(l.G, l.H, l.HR, l.RBI) : x.say_pit(l.G, ip(l.outs), l.K, l.R))}</span>${balls(r, l)}<em>${esc(x.p_go)} ▶</em></a>`; }).join("")}</div></section>
    <details class="more"><summary>${esc(x.t_all)}</summary><section><h2>${esc(x.bat_h)}</h2><p class="muted small">${esc(x.tm_mark)} <i class="mk"></i></p>${table(Object.values(x.bc), bat.map(p => batRow(p, p.w.bat)))}</section>
    <section><h2>${esc(x.pit_h)}</h2>${table(Object.values(x.pc), pit.map(p => pitRow(p, p.w.pit)))}</section></details>
    ${abs.length ? `<section><h2>${esc(x.abs_h)}</h2><p class="names">${abs.map(nm).join(ja() ? "、" : ", ")}</p><p class="muted small">${esc(x.abs_t)}</p></section>` : ""}`;
}

// ---------- grounds: how a game was decided, what a line consists of ----------
const dots = (n, c) => `<i class="${c}"></i>`.repeat(n);
/* One ball for each at-bat (or each out of a pitcher). */
const balls = (r, l) => (r === "bat" ? `<span class="bl">${dots(l.HR, "g")}${dots(l.H - l.HR, "f")}${dots(l.AB - l.H, "")}</span>` : `<span class="bl">${dots(l.K, "g")}${dots(l.outs - l.K, "f")}</span>`);
const ballKey = (r, name) => `<p class="bkey small">${name ? `<b>${esc(name)}</b>` : ""}${X().why.key[r].map(([c, t]) => `<span><i class="${c}"></i>${esc(t)}</span>`).join("")}</p>`;
function decided(g, lines) {
  const z = X().why, w = L.decided(g), side = [g.away, g.home], inns = g.innings.filter(q => q[0] != null || q[1] != null), big = Math.max(...inns.flat().map(v => v || 0)), n = inns.length;
  const tug = side.map((t, s) => `<div class="tr${L.won(g, t) ? " won" : ""}"><b>${flag(t)}</b>${inns.map((q, i) => `<span class="${q[s] == null ? "np" : w && w.i === i && w.s === s ? "on" : ""}">${q[s] ? dots(q[s], L.won(g, t) ? "g" : "f") : q[s] === 0 ? "<small>0</small>" : ""}</span>`).join("")}</div>`).join("");
  const who = side.map((t, s) => { const l = lines.filter(q => q[2] === s && q[5]).map(q => [q[1], line(D.bat_cols, q[5]).RBI]).filter(q => q[1]).sort((a, b) => b[1] - a[1] || a[0] - b[0]); return `<div><h3>${flag(t)}${esc(tn(t))}</h3>${l.length ? l.map(([i, n]) => `<p><a href="${pHref(BY[i])}">${esc(pn(BY[i]))}</a><span class="bl">${dots(n, L.won(g, t) ? "g" : "f")}</span></p>`).join("") : `<p class="muted">${esc(z.zero)}</p>`}</div>`; }).join("");
  return `<section class="dec1"><h2>${esc(z.h)}</h2>${w ? `<p class="big">${esc(z.say(tn(side[w.s]), w, g.early))}</p>` : ""}<div class="card"><div class="tug" style="--n:${n};--d:${big > 4 ? 2 : 1}"><div class="tr hd"><b></b>${inns.map((_, i) => `<span>${i + 1}</span>`).join("")}</div>${tug}</div><p class="small ink2">${esc(z.tug)}${inns.some(q => q[0] == null || q[1] == null) ? esc(z.np) : ""}${g.early ? esc(z.early(n)) : ""}</p></div><h3>${esc(z.who)}</h3><div class="two rbi">${who}</div><p class="muted small">${esc(z.whoN)}</p></section>`;
}
/* A value next to the average, for the strong and weak points. */
function barsOf(role, d, o, all) {
  const z = X().why, bar = (n, v, a, max, t) => `<div class="cmp"><span>${esc(n)}</span><i><b style="width:${Math.min(100, 100 * v / max).toFixed(1)}%"></b>${a == null ? "" : `<u style="left:${Math.min(100, 100 * a / max).toFixed(1)}%"></u>`}</i><small>${esc(t)}</small></div>`;
  if (o.k === "cell") return `<div class="cellp"><span class="z9" aria-hidden="true">${Array.from({ length: 9 }, (_, i) => `<i class="${i === o.c ? "on" : ""}"></i>`).join("")}</span>${bar(z.hits, o.h / o.ab, o.avg, .5, z.cell(o.h, o.ab))}</div>`;
  if (o.k === "side") return ["L", "R"].map(s => bar(z.side[s], L.sideOps(d.side[s]), null, 1.3, r3(L.sideOps(d.side[s])))).join("");
  return all.filter(q => q.k === o.k).map(q => bar(pitch(q.pt), q.v, q.avg, o.k === "miss" ? .6 : 1, o.k === "miss" ? z.miss(pct(q.v), pct(q.avg), Math.round(q.v * q.n), q.n) : z.slg(r3(q.v), r3(q.avg)))).join("");
}

// ---------- game ----------
async function pageGame(h, pk, q) {
  const gi = D.games.findIndex(g => String(g.pk) === pk), g = D.games[gi]; if (!g) return nothing(h);
  const x = X(), n = Math.max(9, g.innings.length), side = [g.away, g.home], lines = D.lines.filter(l => l[0] === gi), pas = D.pas.filter(p => p[0] === gi);
  const ls = table(["", ...Array.from({ length: n }, (_, i) => i + 1), x.tot], side.map((t, s) => [L.won(g, t) ? `<b>${esc(tn(t))}</b>` : esc(tn(t)), ...Array.from({ length: n }, (_, i) => (g.innings[i] && g.innings[i][s] != null ? g.innings[i][s] : i < g.innings.length && !g.early && s === 1 ? "x" : "")), `<b>${g.score[s]}</b>`]), "ls");
  const box = s => { const mine = lines.filter(l => l[2] === s), b = mine.filter(l => l[5] && l[5][0]).sort((a, c) => a[3] - c[3]), first = i => pas.findIndex(a => a[4] === i), p = mine.filter(l => l[6]).sort((a, c) => first(a[1]) - first(c[1]));
    return `<section><h2>${esc(x.g_box(tn(side[s])))}</h2>${table(Object.values(x.bc), b.map(l => batRow(BY[l[1]], line(D.bat_cols, l[5]))))}${table(Object.values(x.pc), p.map(l => pitRow(BY[l[1]], { G: 1, ...line(D.pit_cols, l[6]) })), "two-t")}</section>`; };
  const head = side.map((t, i) => `<a href="#team/${t}" class="${L.won(g, t) ? "won" : ""}">${flag(t)}<b>${esc(tn(t))}</b><strong>${g.score[i]}</strong></a>`);
  h.innerHTML = `<h1 class="sr">${esc(x.g_h(tn(g.away), g.score[0], g.score[1], tn(g.home)))}</h1><div class="match">${head[0]}<span>–</span>${head[1]}</div><p class="ctr">${esc(`${day(g)} ${x.round[g.round]}${g.pool ? ` ${ja() ? "プール" : "Pool "}${g.pool}` : ""}`)} <span class="muted">${esc(ja() ? VENUES[g.venue] || g.venue : g.venue)}${g.early ? ` · ${esc(x.early)}` : ""}</span></p>
    <div class="play"><div class="stage" id="stage"><div class="view"></div></div><div class="side"><div class="hl"><div class="seg" id="which"><button type="button" data-v="run">${esc(x.gsc)}</button><button type="button" data-v="all">${esc(x.gall)}</button></div><button type="button" class="b" id="auto"></button></div><p class="muted small">${esc(x.g_n)}</p><ol class="scenes" id="scenes"></ol></div></div>
    ${decided(g, lines)}
    <details class="more"><summary>${esc(x.g_more)}</summary>${ls}<p>${["W", "L", "S"].filter(k => g.dec[k]).map(k => `<span class="dec">${esc(x.g_dec[k])} ${link(pHref(BY[g.dec[k]]), pn(BY[g.dec[k]]))}</span>`).join(" ")}</p>${box(0)}${box(1)}</details>`;
  const my = TICK; let d, dead = false;
  try { d = await plays(pk); } catch (e) { lost(my, e); if (my === TICK) h.querySelector(".side").remove(); return; }
  if (my !== TICK) return;
  const run = scoring(d.p), ask = /^\d+$/.test(q.p) && d.p[q.p] ? Number(q.p) : null; let v = q.v === "all" || !run.length || (ask != null && !run.includes(ask)) ? "all" : "run", go = false, at = ask != null ? ask : run.length ? run[0] : 0, st = null;
  const list = () => (v === "run" ? run : d.p.map((_, i) => i));
  const draw = () => {
    let inn = ""; const box = $("#scenes");
    box.innerHTML = list().map(i => { const p = d.p[i], s = say(g, p), k = `${p.i}${p.b}`, top = k !== inn ? `<li class="in">${flag(side[p.b])}${esc(Story.inning(p, ja()))}　${esc(ja() ? `${tn(side[p.b])}の攻撃` : `${tn(side[p.b])} at bat`)}</li>` : ""; inn = k; return `${top}<li><button type="button" data-i="${i}" class="${s.runs ? "run" : ""}">${Charts.mini(p, d.f)}<span><b>${esc(s.result)}</b><small>${esc(s.score || `${Story.outs(p.o, ja())} ${s.bases}`)}</small></span></button></li>`; }).join("") + (v === "run" && !run.length ? `<li>${esc(x.g_no)}</li>` : "");
    $("#which").querySelectorAll("button").forEach(b => { b.classList.toggle("on", b.dataset.v === v); b.setAttribute("aria-pressed", b.dataset.v === v); b.disabled = b.dataset.v === "run" && !run.length; });
    const a = $("#auto"); a.textContent = go ? `■ ${x.g_stop}` : `▶ ${x.g_auto}（${x.g_auto_n(run.length)}）`; if (!ja()) a.textContent = a.textContent.replace("（", " (").replace("）", ")"); a.hidden = !run.length || dead; if (dead) box.querySelectorAll("button").forEach(b => { b.disabled = true; }); mark();
  };
  const mark = () => { const box = $("#scenes"), b = box && box.querySelector(`[data-i="${at}"]`); if (!box) return; box.querySelectorAll(".on").forEach(e => { e.classList.remove("on"); e.removeAttribute("aria-current"); }); if (b) { b.classList.add("on"); b.setAttribute("aria-current", "true"); const y = b.offsetTop; if (y < box.scrollTop || y + b.offsetHeight > box.scrollTop + box.clientHeight) box.scrollTop = y - 60; } };
  draw();
  $("#scenes").addEventListener("click", e => { const b = e.target.closest("button"); if (!b || !st) return; go = false; st.auto(false); st.show(Number(b.dataset.i)); draw(); if (innerWidth < 900) $("#stage").scrollIntoView({ block: "start", behavior: "smooth" }); });
  $("#which").addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; v = b.dataset.v; draw(); addr(); if (st) st.list(list()); });
  $("#auto").addEventListener("click", () => { if (!st) return; go = !go; st.auto(go); if (go) { if (v !== "run") { v = "run"; st.list(run); } st.show(run[0]); if (innerWidth < 900) $("#stage").scrollIntoView({ block: "start", behavior: "smooth" }); } draw(); });
  const addr = () => history.replaceState(null, "", `#game/${pk}?p=${at}${v === "all" ? "&v=all" : ""}`);
  try { st = await stage($("#stage"), g, { at, list: list(), play: ask != null && !matchMedia("(prefers-reduced-motion: reduce)").matches, onScene: (i, started) => { at = i; mark(); if (started) addr(); } }); } catch (e) { lost(my, e); if (my === TICK) { dead = true; draw(); } }
}

// ---------- players ----------
const query = q => Object.keys(q).filter(k => q[k]).map(k => `${k}=${encodeURIComponent(q[k])}`).join("&");
function pagePlayers(h, arg, q) {
  const x = X(), role = arg === "pit" ? "pit" : "bat", st = { q: q.q || "", team: Object.hasOwn(D.teams, q.team || "") ? q.team : "", sort: L.SORTS[role].includes(q.sort) ? q.sort : L.SORTS[role][0] };
  h.innerHTML = `<h1>${esc(x.p_h)}</h1><p class="lead">${esc(x.p_lead)}</p><div class="seg" id="seg">${["bat", "pit"].map(r => `<a href="#players/${r}${st.team ? `?team=${st.team}` : ""}" class="${r === role ? "on" : ""}">${esc(x.role[r])}</a>`).join("")}</div>
    <div class="flt"><label>${esc(x.q)}<input type="search" id="q" value="${esc(st.q)}" autocomplete="off"></label><label>${esc(x.team)}<select id="ft"><option value="">${esc(x.all)}</option>${Object.keys(D.teams).map(t => `<option value="${t}"${t === st.team ? " selected" : ""}>${esc(tn(t))}</option>`).join("")}</select></label>
      <label>${esc(x.sort)}<select id="fs">${L.SORTS[role].map(s => `<option value="${s}"${s === st.sort ? " selected" : ""}>${esc(x.sorts[role][s])}</option>`).join("")}</select></label></div><p class="muted small" id="pool"></p><div id="list"></div>`;
  const k3 = () => (role === "bat" ? ["HR", "H", st.sort === "wbc" ? "OPS" : st.sort === "mlb" ? "MOPS" : "PA"] : ["K", "IP", st.sort === "mlb" ? "MERA" : "ERA"]);
  const cell = (p, k) => { const w = p.w[role], m = p.l && p.l[role]; return k[0] === "M" ? (m ? (k === "MOPS" ? r3(L.ops(m)) : r2(L.era(m))) : "–") : !w || (role === "bat" && !w.PA) ? "–" : k === "OPS" ? r3(L.ops(w)) : k === "ERA" ? r2(L.era(w)) : k === "IP" ? ip(w.outs) : w[k]; };
  function draw() {
    const k = L.fold(st.q), rows = L.sorted(role, D.players.filter(p => (!st.team || p.t === st.team) && (!k || L.fold(p.n).includes(k) || L.fold(p.j).includes(k))), st.sort), s = query({ q: st.q, team: st.team, sort: st.sort === L.SORTS[role][0] ? "" : st.sort });
    history.replaceState(null, "", `#players/${role}${s ? `?${s}` : ""}`);
    $("#pool").textContent = rows.length ? x.count(rows.length, Math.min(SHOWN, rows.length)) : "";
    $("#list").innerHTML = !rows.length ? `<p>${esc(x.none)}</p>` : `<div class="pl hd small muted"><span></span>${k3().map(t => `<span>${esc(x.pl_k[t])}</span>`).join("")}</div>${rows.slice(0, SHOWN).map(p => `<a class="pl" href="${pHref(p)}"><span>${flag(p.t)}<b>${esc(pn(p))}</b> <small class="muted">${esc(tn(p.t))}</small></span>${k3().map(k => `<strong>${cell(p, k)}</strong>`).join("")}</a>`).join("")}${rows.length > SHOWN ? `<p><button class="b" id="more" type="button">${esc(x.more)}</button></p>` : ""}`;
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
  const ftm = v => (v == null ? null : ja() ? Math.round(v * 0.3048) : Math.round(v)), gs = [...new Set(mine.map(a => a[0]))];
  return `<section><h2>${esc(x.log_h[role])}</h2>${gs.map(gi => { const g = D.games[gi], ls = D.lines.find(l => l[0] === gi && l[1] === p.id), l = role === "bat" ? line(D.bat_cols, ls[5]) : line(D.pit_cols, ls[6]), o = L.other(g, p.t);
    return `<details${gs.length === 1 ? " open" : ""}><summary><span>${esc(day(g))}　${esc(x.vs(tn(o)))}</span> <b>${esc(role === "bat" ? x.w_bat(1, l.AB, l.H, l.HR, l.RBI).replace(/^1試合 | in 1 game/, "") : x.w_pit(1, ip(l.outs), l.ER, l.K).replace(/^1試合 |^1 game, /, ""))}</b></summary>${table([...x.log_c[role], ""], D.pas.map((a, k) => [a, k]).filter(([a]) => a[0] === gi && a[i] === p.id).map(([a, k]) => { const q = BY[a[role === "bat" ? 4 : 3]]; return [esc(x.inn(a[1], a[2])), link(pHref(q), pn(q)), `<b class="${["single", "double", "triple", "home_run"].includes(a[5]) ? "w" : ""}">${esc(EVENTS[a[5]][ja() ? 0 : 1])}</b>${a[6] ? ` <small>${esc(x.rbi(a[6]))}</small>` : ""}`, a[7] ? `${esc(pitch(a[7]))} ${esc(kmh(a[8]))}` : "–", a[9] ? esc(x.hitb(ja() ? Math.round(a[9] * 1.609344) : a[9], ftm(a[11]))) : "–", `<a class="b" href="#game/${g.pk}?p=${k - D.first[gi]}">▶ 3D</a>`]; }), "log")}<p class="small">${link(`#game/${g.pk}`, x.g_h(tn(g.away), g.score[0], g.score[1], tn(g.home)))}</p></details>`; }).join("")}</section>`;
}
/* Every pitch or batted ball of a player in one ballpark. */
async function all3d(r, p) {
  const x = X(), my = ++SHOW, gs = [...new Set(D.pas.filter(a => a[r === "bat" ? 3 : 4] === p.id).map(a => a[0]))], [R, ...ds] = await Promise.all([import("./replay.js"), ...gs.map(i => plays(D.games[i].pk))]); CLOSE = R.close; if (my !== SHOW || !$("#stage")) return;
  const mine = ds.flatMap(d => d.p.filter(q => q[r === "bat" ? "bt" : "p"] === p.id).map(q => ({ q, f: d.f }))), f = ds[ds.length - 1].f, v = x.v, HIT = ["single", "double", "triple"], C = { h: "#ffd23f", s: "#54b4ff", o: "#9aa6ba" };
  const items = r === "bat" ? mine.filter(e => e.q.h).map(({ q, f: g }) => { const k = q.e === "home_run" ? "h" : HIT.includes(q.e) ? "s" : "o"; return { k, v: [Play.ball(q, g), C[k]] }; }) : mine.flatMap(({ q }) => q.ps).map(q => ({ k: q[0], v: [q, R.COLORS[q[0]] || "#fff"], s: q[1] }));
  if (!items.length) { $("#d3").remove(); return; }
  const kinds = r === "bat" ? ["h", "s", "o"] : [...new Set(items.map(e => e.k))], n = k => items.filter(e => e.k === k).length; if (r === "pit") kinds.sort((a, b) => n(b) - n(a));
  $("#d3t").textContent = x.d3_t[r](items.length);
  const left = mine.filter(e => e.q.bs === "L").length > mine.length / 2, view = R.paths($("#stage"), { kind: r === "bat" ? "balls" : "pitches", list: items.map(e => e.v), field: f, side: left ? 1 : -1, x: v, cams: r === "bat" ? [["auto", v.c_auto], ["top", v.c_top]] : [["catcher", v.c_cat], ["batter", v.c_bat], ["side", v.c_side], ["top", v.c_top]] });
  if (!view) { $("#d3").remove(); return; }
  const pick = on => {
    $("#d3k").innerHTML = [["", x.d3_all, items.length, ""], ...kinds.filter(n).map(k => [k, r === "bat" ? x.d3_k[k] : pitch(k), n(k), r === "bat" ? C[k] : R.COLORS[k] || "#fff"])].map(([k, t, c, col]) => `<button type="button" data-k3="${k}" class="b ${k === on ? "on" : ""}" aria-pressed="${k === on}">${col ? `<i class="dot" style="background:${col}"></i>` : ""}${esc(t)} ${c}</button>`).join("");
    const s = items.filter(e => e.k === on), mph = s.reduce((a, e) => a + (e.s || 0), 0) / (s.length || 1); $("#d3n").textContent = r === "pit" && on ? `${pitch(on)}${ja() ? "：" : ": "}${x.ptype[on] || ""}${ja() ? "。" : ", "}${x.mph(ja() ? Math.round(mph * 1.609344) : Math.round(mph))}` : "";
  };
  pick(""); $("#d3k").onclick = e => { const b = e.target.closest("button"); if (!b) return; const k = b.dataset.k3; pick(k); view.set(items.filter(q => !k || q.k === k).map(q => q.v)); };
}
let SHOW = 0, CLOSE = null;
async function pagePlayer(h, id, q) {
  const p = BY[id]; if (!p) return nothing(h);
  const x = X(), my = TICK, roles = ["bat", "pit"].filter(r => (r === "bat" ? p.w.bat && p.w.bat.PA : p.w.pit) || (p.m && p.m.includes(r)));
  if (!roles.length) roles.push(p.pos === "P" ? "pit" : "bat");
  roles.sort((a, b) => (p.m ? p.m.includes(b) - p.m.includes(a) : 0) || (p.pos === "P" ? (a === "pit" ? -1 : 1) : 0));
  let m = null;
  if (p.m) { if (!PAGES[id]) { const r = await fetch(`data/p/${id}.json`); if (!r.ok) throw new Error(`player ${id}: ${r.status}`); PAGES[id] = await r.json(); } if (my !== TICK) return; m = PAGES[id]; }
  const st = { r: roles.includes(q.r) ? q.r : roles[0], s: q.s, z: q.z, b: q.b };
  let open = !!(q.s || q.z || q.b);
  function draw() {
    const r = st.r, w = p.w[r], a = m && m[r], pts = a ? a.all.points : [], hand = [r === "bat" && x.hand.b[p.b], x.hand.h[p.h]].filter(Boolean), list = g => { const l = pts.filter(o => o.good === g); return l.length ? `<div><h3 class="${g ? "good" : "hot"}">${esc((g ? x.good : x.bad)[r])}</h3><ul class="pts${g ? "" : " wk"}">${l.map(o => [pointText(r, a.all, o, l), o]).filter(q => q[0]).map(([t, o]) => `<li>${esc(t)}${barsOf(r, a.all, o, l)}</li>`).join("")}</ul></div>` : ""; };
    const n = D.players.filter(o => o.m && o.m.includes(r)).length, played = p.w.bat || p.w.pit;
    h.innerHTML = `<p class="small">${link(`#team/${p.t}`, `← ${tn(p.t)}`)}</p><h1 class="tt">${flag(p.t)}${esc(pn(p))}</h1><p class="lead">${ja() && p.j ? `<span class="muted">${esc(p.n)}</span>　` : ""}${esc([...hand, p.club].filter(Boolean).join(ja() ? "・" : ", "))}</p>
      ${roles.length > 1 ? `<div class="seg" data-k="r">${roles.map(k => `<button type="button" data-v="${k}" class="${k === r ? "on" : ""}" aria-pressed="${k === r}">${esc(x.role[k])}</button>`).join("")}</div>` : ""}
      <div class="card ans"><h2>${esc(x.w_h)}</h2><p class="big">${w && (r === "pit" || w.PA) ? esc(r === "bat" ? x.say_bat(w.G, w.H, w.HR, w.RBI) : x.say_pit(w.G, ip(w.outs), w.K, w.R)) : esc(played ? "–" : x.w_no)}</p>${w && (r === "pit" || w.PA) ? balls(r, w) + ballKey(r) : ""}</div>
      ${w && (r === "pit" || w.PA) ? `<section id="d3"><h2>${esc(x.d3[r])}</h2><p class="ink2" id="d3t"></p><div class="key pick" id="d3k"></div><div class="stage" id="stage"><div class="view"></div></div><p class="small ink2" id="d3n"></p></section>${log(r, p)}` : ""}
      ${a ? `<section><h2>${esc(x.pt_h)}</h2><div class="card">${pts.length ? `<div class="${pts.some(o => o.good) && pts.some(o => !o.good) ? "two" : ""}">${list(true)}${list(false)}</div>` : `<p>${esc(x.pt_none)}</p>`}<p class="muted small gap">${pts.length ? esc(x.why.tick) : ""}${esc(x.pt_n[r](n))}</p></div></section>` : ""}
      <details class="more" id="num"${open ? " open" : ""}><summary>${esc(x.num)}</summary><div class="two top2">${w && (r === "pit" || w.PA) ? `<div class="card"><h3>${esc(x.w_h)}</h3><p>${esc(r === "bat" ? x.w_bat(w.G, w.AB, w.H, w.HR, w.RBI) : x.w_pit(w.G, ip(w.outs), w.ER, w.K))}</p>${lineStats(r, w)}<p class="muted small gap">${esc(x.few)}</p></div>` : ""}<div class="card"><h3>${esc(x.m_h)}</h3>${a ? lineStats(r, a.all.line, true) : `<p>${esc(p.m ? x.m_no_role[r] : x.m_no)}</p>`}</div></div>${a ? `<section>${details(r, st, a)}</section>` : ""}</details>`;
    if ($("#num")) $("#num").addEventListener("toggle", e => { open = e.target.open; });
    if ($("#d3")) all3d(r, p).catch(e => { console.error(e); if ($("#d3")) $("#d3").remove(); });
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
  const cards = l => `<div class="two">${l.map(([a, b]) => `<div class="card"><h3>${esc(a)}</h3><p>${esc(b)}</p></div>`).join("")}</div>`;
  h.innerHTML = `<h1>${esc(x.how_h)}</h1><p class="lead">${esc(x.wbc)}</p><section><h2>${esc(x.rule_h)}</h2>${cards(x.rules)}</section><section><h2>${esc(x.d3h)}</h2>${cards(x.d3how)}</section>
    <details class="more"><summary>${esc(x.how_d)}</summary>${x.how.map(([a, b]) => `<section><h2>${esc(a)}</h2><p>${esc(b)}</p></section>`).join("")}</details><section><h2>${esc(x.how_src)}</h2><p>${esc(x.how_src_t)}</p><p>${esc(x.lib)}</p><p>${link(GH, x.src)}</p></section>`;
}
function nothing(h) { h.innerHTML = `<h1>${esc(X().nf)}</h1><p>${link("#home", X().nf_go)}</p>`; }
const ROUTES = { home: pageHome, stars: pageStars, rank: pageRank, teams: pageTeams, team: pageTeam, players: pagePlayers, player: pagePlayer, game: pageGame, how: pageHow };
const TAB = { team: "teams", player: "players", game: "home", stars: "home", rank: "home" };
async function route(keep) {
  const x = X(), [path, qs] = (location.hash.slice(1) || "home").split("?"), [page, arg] = path.split("/"), q = Object.fromEntries(new URLSearchParams(qs || "")), h = $("#app");
  document.documentElement.lang = LANG; document.title = x.title; $("#footer").textContent = x.foot;
  $("#nav").innerHTML = Object.keys(x.nav).map(k => `<a href="#${k}" class="${k === (TAB[page] || page) ? "on" : ""}"${k === (TAB[page] || page) ? ' aria-current="page"' : ""}>${esc(x.nav[k])}</a>`).join("");
  document.querySelectorAll(".lang button").forEach(b => { b.classList.toggle("on", b.dataset.lang === LANG); }); // only the other language shows
  TICK++; SHOW++; if (CLOSE) CLOSE();
  if (!keep) SHOWN = 30; const my = TICK;
  try { await (Object.hasOwn(ROUTES, page) ? ROUTES[page] : nothing)(h, arg, q); if (my === TICK && page === "team" && Object.hasOwn(D.teams, arg || "")) document.title = `${tn(arg)} | ${x.title}`; } catch (e) { console.error(e); if (my === TICK) h.innerHTML = `<p class="alert">${esc(x.err)}</p>`; }
  if (!keep) scrollTo(0, 0);
}
document.querySelectorAll(".lang button").forEach(b => b.addEventListener("click", () => { LANG = b.dataset.lang; try { localStorage.setItem("wbc_site_lang", LANG); } catch (e) { /* storage blocked */ } if (D) { route(true); $(".lang button:not(.on)").focus(); } }));
addEventListener("hashchange", () => { if (D) route(); });
(async () => {
  $("#app").innerHTML = `<p>${esc(X().load)}</p>`;
  try { const r = await fetch("data/site.json"); if (!r.ok) throw new Error(r.status); D = await r.json(); } catch (e) { console.error(e); $("#app").innerHTML = `<p class="alert">${esc(X().err)}</p>`; return; }
  D.players.forEach(p => { BY[p.id] = p; }); D.first = D.games.map((_, i) => D.pas.findIndex(a => a[0] === i)); route();
})();
