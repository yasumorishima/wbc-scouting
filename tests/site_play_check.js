/* The motion (site/play.js) and the words (site/story.js) of all 3,492 plate appearances against the built data:
 * node tests/site_play_check.js <built site> */
"use strict";
const fs = require("fs"), path = require("path"), assert = require("assert"), root = path.join(__dirname, "..", "site"), out = process.argv[2];
const Parks = require(path.join(root, "parks.js")), P = require(path.join(root, "play.js")); global.Play = P;
const S = require(path.join(root, "story.js")), { PITCHES, EVENTS } = require(path.join(root, "text.js"));
const read = f => JSON.parse(fs.readFileSync(path.join(out, "data", f), "utf8")), D = read("site.json"), by = Object.fromEntries(D.players.map(p => [p.id, p]));
const near = (a, b, d, m) => assert(Math.abs(a - b) <= d, `${m}: ${a} / ${b}`), HIT = { single: 1, double: 2, triple: 3, home_run: 4 };
let n = 0, pitches = 0, balls = 0; const G = {};
D.games.forEach((g, gi) => {
  const { f: f5, v, p: plays } = (G[g.pk] = read(`g/${g.pk}.json`)), f = Parks.of(JSON.parse(fs.readFileSync(path.join(root, "parks", `${v[0]}.json`), "utf8")), 2026, v[1]), pas = D.pas.filter(a => a[0] === gi); let score = [0, 0], half = "", outs = 0;
  [-45, 0, 45].forEach((a, i) => near(P.fence(f, a * Math.PI / 180), f5[i * 2], i === 1 ? 11 : 6, `${g.pk}: not the ballpark of the game`));
  assert.deepStrictEqual(plays.map(q => [q.i, q.b, q.bt, q.p, q.e]), pas.map(a => a.slice(1, 6)), `${g.pk}: not the plate appearances of the results`);
  plays.forEach((pl, i) => {
    const id = `${g.pk}/${i}`; n++;
    // score and outs run through the game
    assert.deepStrictEqual(pl.s0, score, `${id} score`); score = pl.s; if (half !== `${pl.i}${pl.b}`) { half = `${pl.i}${pl.b}`; outs = 0; assert.strictEqual(pl.o, 0, `${id}: new half with outs`); }
    assert(pl.o >= outs && pl.o <= 2, `${id} outs`); const made = pl.r.filter(r => r[2] === 0).length; assert(pl.o + made <= 3, `${id} too many outs`); outs = pl.o + made;
    // nobody shares a base, before or after
    for (const k of [1, 2]) { const b = pl.r.map(r => r[k]).filter(v => v > 0 && v < 4); assert.strictEqual(new Set(b).size, b.length, `${id} two on a base`); }
    if (HIT[pl.e] && !(pl.r.find(r => r[0] === pl.bt)[2] === 0)) assert(pl.r.find(r => r[0] === pl.bt)[2] >= HIT[pl.e], `${id} batter's base`);
    assert(P.early(pl) >= 0, `${id} early runs`);
    // pitches: thrown from the mound, arrive at the front of the plate, in the time a pitch takes, at the measured speed
    for (const q of pl.ps) { const t = P.pitch(q), a = t.pos(0), z = t.pos(t.T), v = Math.hypot(q[4], q[5], q[6]) / P.pitch.MPH; pitches++; near(a[1], 60.5 - q[12], 0.01, `${id} release`); near(z[1], 17 / 12, 0.01, `${id} plate`); assert(t.T > 0.33 && t.T < 0.85, `${id} time ${t.T}`); near(v, q[1], 2, `${id} speed`); assert(PITCHES[q[0]], `pitch ${q[0]}`); assert(S.call(q[13], true)); }
    const F = P.field(pl, f); assert(F.T > 0.3 && F.T < 16, `${id} length ${F.T}`);
    for (const r of F.runs) { assert(r.T > 0 && Number.isFinite(r.t + r.T), id); if (!r.out && pl.e !== "home_run" && pl.h) assert(r.t + r.T <= F.T + 0.01, `${id}: ends before a runner arrives`); }
    if (pl.h) {
      balls++; const b = F.ball, e = b.pos(b.T), r = Math.hypot(e[0], e[1]), [mph, angle, feet, cx, cy, kind] = pl.h, flat = b.pts.every((q, j) => !j || q[0] >= b.pts[j - 1][0]);
      assert(flat && b.pts.flat().every(Number.isFinite), `${id} path`);
      if (pl.e === "home_run") { assert(r > b.wall && b.how === "hr", `${id} home run stays in`); const over = b.pts.find(q => Math.hypot(q[1], q[2]) >= b.wall); assert(over[3] > P.wall(f, b.a), `${id} home run through the wall`); } else assert(r < b.wall, `${id} leaves the field`);
      near(Math.atan2(e[0], e[1]), Math.atan2(cx - 125.42, 198.27 - cy), pl.e === "home_run" ? 0.12 : 0.001, `${id} direction`);
      if (b.seen) { const d = b.pts[1], v = Math.hypot(d[1], d[2], d[3] - b.pts[0][3]) / d[0] / 1.46667; if (feet > 200) near(v, mph, mph * 0.06, `${id} exit speed`); }
      if (b.seen && feet && ["fly_ball", "line_drive"].includes(kind)) near(P.arc(mph, angle, feet, 2.5).slice(-1)[0][1], feet, 0.5, `${id} distance`);
    }
    // words, in both languages
    for (const ja of [true, false]) { const t = [g.away, g.home], s = S.of(pl, { ja, team: t[pl.b], other: t[1 - pl.b], player: k => by[k].n, pitchName: k => PITCHES[k][ja ? 0 : 1] }); for (const k of ["when", "bases", "chance", "duel", "result", "score", "ball", "term"]) assert(typeof s[k] === "string" && !/undefined|NaN|null/.test(s[k]), `${id} ${k}: ${s[k]}`); assert(s.result.includes(by[pl.bt].n), id); assert.strictEqual(!!s.score, pl.s.join() !== pl.s0.join(), `${id} score text`); if (pl.e !== "field_out") assert(s.term, `${pl.e} is not explained`); }
  });
  assert.deepStrictEqual(score, g.score, `${g.pk} final score`);
});
assert.deepStrictEqual([n, pitches, balls], [3492, 13596, 2222]);
// what the change of the score is called
const ch = (s0, s, b) => P.change({ s0, s, b });
assert.deepStrictEqual([ch([0, 0], [1, 0], 0), ch([2, 0], [2, 2], 1), ch([2, 2], [3, 2], 0), ch([1, 0], [1, 3], 1), ch([5, 0], [5, 1], 1), ch([5, 0], [6, 0], 0), ch([1, 0], [1, 0], 0)], ["first", "tie", "ahead", "turn", "closer", "more", null]);
// the final, told
const last = S.of(G[788094].p[60], { ja: true, team: "ベネズエラ", other: "アメリカ", player: k => by[k].j, pitchName: k => PITCHES[k][0] });
assert.deepStrictEqual([last.when, last.bases, last.result, last.score], ["9回表 ノーアウト", "走者二塁", "エウヘニオ・スアレス、センターへの二塁打！", "1点が入り、勝ち越し！（ベネズエラ 3－2 アメリカ）"]);
assert.deepStrictEqual(last.now, [2, 2]); assert.deepStrictEqual([S.bases([1, 3], true), S.bases([2], true), S.bases([2, 3], false), S.bases([], true)], ["走者一塁・三塁", "走者二塁", "runners on second and third", "走者なし"]);
// a run on a wild pitch came in before the home run: the board shows it already
assert.deepStrictEqual(S.of(G[788127].p[35], { ja: true, team: "", other: "", player: () => "", pitchName: () => "" }).now, [1, 1]);
// the ten plays of the first page are what their titles say
const all = Object.entries(G).flatMap(([pk, g]) => g.p.map((q, i) => ({ pk: Number(pk), i, q }))), sc = D.scenes.map(s => ({ ...s, q: G[s.pk].p[s.i] })), fast = s => Math.max(...s.q.ps.map(p => p[1])), Q = i => sc[i].q;
for (const s of sc) assert(fs.existsSync(path.join(root, "shots", `${s.pk}-${s.i}.jpg`)), `picture ${s.pk}-${s.i}`);
assert.strictEqual(sc.length, 10); assert.strictEqual(P.change(Q(0)), "ahead"); assert.deepStrictEqual([Q(1).i, Q(1).o, P.change(Q(1)), Q(1).s], [8, 2, "tie", [2, 2]]); assert(sc[2].i === G[788094].p.length - 1 && Q(2).e === "strikeout");
assert(Q(3).bt === 660271 && Q(3).i === 1 && Math.round(Q(3).h[2] * 0.3048) === 130 && !Q(3).r.some(r => r[1])); assert(by[Q(4).bt].j.includes("森下") && Q(4).s[1] - Q(4).s[0] === 3 && P.change(Q(4)) === "ahead" && Q(4).e === "home_run" && P.runsIn(Q(4)) === 3); assert(P.change(Q(5)) === "turn" && Q(5).i === 6 && P.runsIn(Q(5)) === 3);
assert(Q(6).bt === 660271 && P.runsIn(Q(6)) === 4); assert(all.every(a => !a.q.h || (a.q.h[2] || 0) <= Q(7).h[2])); assert(sc[8].i === G[sc[8].pk].p.length - 1 && Q(8).o === 2 && P.change(Q(8)) === "turn"); assert(Q(9).e === "strikeout" && Q(9).ps[Q(9).ps.length - 1][1] === Math.max(...all.map(a => (a.q.ps.length ? fast(a) : 0))));
console.log("play: ok");
