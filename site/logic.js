/* Numbers and orders of the WBC site, without the page (tested by tests/site_front_check.js). */
"use strict";
const WBC = (() => {
  const obp = l => { const d = l.AB + l.BB + l.HBP + l.SF; return d ? (l.H + l.BB + l.HBP) / d : null; };
  const slg = l => (l.AB ? (l.H + l["2B"] + 2 * l["3B"] + 3 * l.HR) / l.AB : null);
  const avg = l => (l.AB ? l.H / l.AB : null);
  // the official OPS adds the two printed (rounded) numbers
  const r3 = v => Math.floor(v * 1000 + 0.5 + 1e-9) / 1000;
  const ops = l => { const o = obp(l), s = slg(l); return o == null ? null : r3(o) + r3(s || 0); };
  const era = l => (l.outs ? (l.ER * 27) / l.outs : null);   // earned runs without an out: no number
  const whip = l => (l.outs ? ((l.H + l.BB) * 3) / l.outs : null);
  const rate = (a, b) => (b ? a / b : null);
  // one side of a left / right split, from its counts
  const sideOps = s => { const d = s.ab + s.bb + s.hbp + s.sf; return s.ab && d ? r3((s.h + s.bb + s.hbp) / d) + r3(s.tb / s.ab) : null; };
  const ORDER = { pool: 0, qf: 1, sf: 2, final: 3 };

  const won = (g, t) => (g.away === t ? g.score[0] > g.score[1] : g.score[1] > g.score[0]);
  const plays = (g, t) => g.away === t || g.home === t;
  const other = (g, t) => (g.away === t ? g.home : g.away);
  const own = (g, t) => (g.away === t ? g.score : [g.score[1], g.score[0]]);
  const games = (gs, t) => gs.filter(g => plays(g, t));
  const record = (gs, t) => { const a = games(gs, t), w = a.filter(g => won(g, t)).length; return [w, a.length - w]; };
  /* How far a team went: "win", "second", "sf", "qf" or "pool". */
  function finish(gs, t) {
    const last = games(gs, t).reduce((a, g) => (ORDER[g.round] >= ORDER[a.round] ? g : a));
    return last.round === "final" ? (won(last, t) ? "win" : "second") : last.round;
  }
  /* Teams of one pool: wins, then those that went through (the tie-breaks decided that). */
  function pool(teams, gs, id) {
    const pg = gs.filter(g => g.round === "pool" && g.pool === id);
    return Object.keys(teams).filter(t => teams[t].pool === id)
      .map(t => ({ t, rec: record(pg, t), up: gs.some(g => g.round === "qf" && plays(g, t)) }))
      .sort((a, b) => b.rec[0] - a.rec[0] || b.up - a.up || (a.t < b.t ? -1 : 1));
  }
  const FLOOR = { pa: 15, outs: 18, mpa: 200, mbf: 200 };
  const LEADERS = [
    { k: "hr", role: "bat", v: l => l.HR, tie: l => -l.PA, ok: l => l.HR > 0 },
    { k: "ops", role: "bat", v: ops, tie: l => l.PA, ok: l => l.PA >= FLOOR.pa },
    { k: "k", role: "pit", v: l => l.K, tie: l => -l.outs, ok: l => l.K > 0 },
    { k: "era", role: "pit", v: l => -era(l), tie: l => l.outs, ok: l => l.outs >= FLOOR.outs }];
  /* The first n; players level with the one who just misses are left out too (at least one stays). */
  function top(players, c, n) {
    const l = players.filter(p => p.w[c.role] && c.ok(p.w[c.role]))
      .sort((a, b) => c.v(b.w[c.role]) - c.v(a.w[c.role]) || c.tie(b.w[c.role]) - c.tie(a.w[c.role]) || a.id - b.id);
    const next = l[n] && c.v(l[n].w[c.role]), cut = l.slice(0, n).filter(p => next == null || c.v(p.w[c.role]) > next);
    return cut.length ? cut : l.slice(0, n);
  }

  /* Orders of the player list. Rates without enough play go last. */
  const SORTS = { bat: ["hr", "h", "wbc", "mlb"], pit: ["k", "ip", "wbc", "mlb"] };
  function key(role, sort, p) {
    const w = p.w[role], m = p.l && p.l[role];
    if (role === "bat") {
      if (sort === "mlb") return m && m.PA >= FLOOR.mpa ? ops(m) : -1;
      if (sort === "wbc") return w && w.PA >= FLOOR.pa ? ops(w) : -1;
      return w ? (sort === "hr" ? w.HR : w.H) : -1;
    }
    if (sort === "mlb") return m && m.BF >= FLOOR.mbf ? -era(m) : -1e3;
    if (sort === "wbc") return w && w.outs >= FLOOR.outs ? -era(w) : -1e3;
    return w ? (sort === "k" ? w.K : w.outs) : -1;
  }
  const has = (role, p) => !!((p.w[role] && (role === "pit" || p.w.bat.PA > 0)) || (p.l && p.l[role]));
  const sorted = (role, ps, sort) => ps.filter(p => has(role, p))
    .sort((a, b) => key(role, sort, b) - key(role, sort, a) || ((b.w[role] || {}).PA || (b.w[role] || {}).outs || 0) - ((a.w[role] || {}).PA || (a.w[role] || {}).outs || 0) || a.id - b.id);
  const fold = s => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").normalize("NFC").toLowerCase().replace(/[\s・･.\-']/g, "");
  /* The half inning in which the winner took the lead it never gave back. k: first = first runs of the game for a lead, ahead = from level, turn = from behind. */
  function decided(g) {
    const w = g.score[0] > g.score[1] ? 0 : 1, r = [0, 0]; let d = null;
    g.innings.forEach((q, i) => [0, 1].forEach(s => {
      const n = q[s] || 0, was = r[w] - r[1 - w]; r[s] += n; const now = r[w] - r[1 - w];
      if (s === w && was <= 0 && now > 0) d = { i, s, n, k: was < 0 ? "turn" : r[1 - w] ? "ahead" : "first", walk: s === 1 && i === g.innings.length - 1 && i >= 8 };
      if (now <= 0) d = null;
    }));
    return d;
  }
  /* The biggest lead a team had at the end of a half inning, as [own runs, the other's]; null when it never led. */
  function lead(g, t) {
    const m = g.home === t ? 1 : 0, r = [0, 0]; let d = null;
    g.innings.forEach(q => [0, 1].forEach(s => { r[s] += q[s] || 0; if (r[m] > r[1 - m] && (!d || r[m] - r[1 - m] > d[0] - d[1])) d = [r[m], r[1 - m]]; }));
    return d;
  }
  return { decided, lead, obp, slg, avg, ops, era, whip, rate, sideOps, won, plays, other, own, games, record, finish, pool, LEADERS, FLOOR, top, SORTS, sorted, has, fold };
})();
if (typeof module !== "undefined") module.exports = WBC;
