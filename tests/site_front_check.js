/* site/logic.js and site/text.js against the built data: node tests/site_front_check.js <built site> */
"use strict";
const fs = require("fs"), path = require("path"), assert = require("assert"), root = path.join(__dirname, "..", "site");
const L = require(path.join(root, "logic.js")), { TXT, PITCHES, EVENTS } = require(path.join(root, "text.js"));
const D = JSON.parse(fs.readFileSync(path.join(process.argv[2], "data", "site.json"), "utf8")), by = Object.fromEntries(D.players.map(p => [p.id, p]));

const OFF = JSON.parse(fs.readFileSync(path.join(root, "..", "data", "mlb_official.json"), "utf8")).hitting;
// the tournament as it happened
assert.deepStrictEqual(["VEN", "USA", "ITA", "DOM", "JPN", "KOR", "CUB"].map(t => L.finish(D.games, t)), ["win", "second", "sf", "sf", "qf", "qf", "pool"]);
assert.deepStrictEqual(L.record(D.games, "JPN"), [4, 1]);
for (const id of "ABCD") { const p = L.pool(D.teams, D.games, id); assert.strictEqual(p.length, 5); assert.deepStrictEqual(p.map(r => r.up), [true, true, false, false, false], id); assert.strictEqual(p.reduce((a, r) => a + r.rec[0], 0), 10); }
// what the first page says: the hit that decided the final, Japan's lead and where it was lost, three plays shown first
const fin = D.games.findIndex(g => g.round === "final"), hit = D.pas[D.pas.findIndex(a => a[0] === fin) + D.scenes[0].i], dec = L.decided(D.games[fin]), qf = D.games.find(g => g.round === "qf" && L.plays(g, "JPN"));
assert.strictEqual(D.scenes[0].pk, D.games[fin].pk); assert.deepStrictEqual([dec.i + 1, dec.s, dec.k], [9, 0, "ahead"]); assert.deepStrictEqual([hit[1], hit[2], hit[5], hit[6]], [9, 0, "double", 1]); assert(by[hit[3]].j.includes("スアレス"));
assert.deepStrictEqual(L.lead(qf, "JPN"), [5, 2]); assert.deepStrictEqual([L.decided(qf).i + 1, L.decided(qf).k], [6, "turn"]); assert.deepStrictEqual(L.record(D.games.filter(g => g.round === "pool"), "JPN"), [4, 0]); assert.strictEqual(L.lead({ away: "A", home: "B", innings: [[1, 0], [0, 0]] }, "B"), null);
assert.deepStrictEqual([D.scenes.length, D.scenes.filter(e => e.top).length], [10, 3]);
// numbers against the official ones
const o = by[660271].l.bat; assert.strictEqual(L.avg({ H: 172, AB: 611 }).toFixed(3), "0.282");
assert.strictEqual(L.ops(OFF["660271"]["2025"]).toFixed(3), "1.014"); assert(o.HR === 109);
assert.strictEqual(L.ops(OFF["592450"]["2025"]).toFixed(3), "1.145");
assert.strictEqual(L.era({ ER: 2, outs: 20 }).toFixed(2), "2.70"); assert.strictEqual(L.era({ ER: 2, outs: 0 }), null); assert.strictEqual(L.ops({ AB: 0, BB: 0, HBP: 0, SF: 0, H: 0 }), null);
// leaders: in order, nobody level with the last one is missing
for (const c of L.LEADERS) {
  const t = L.top(D.players, c, 5), v = t.map(p => c.v(p.w[c.role])), all = D.players.filter(p => p.w[c.role] && c.ok(p.w[c.role])).map(p => c.v(p.w[c.role]));
  assert(t.length >= 1 && t.length <= 5, c.k); assert.deepStrictEqual(v, [...v].sort((a, b) => b - a));
  assert.strictEqual(all.filter(x => x >= v[v.length - 1]).length, t.length, `${c.k}: a tie is cut`);
}
// list orders
for (const r of ["bat", "pit"]) for (const s of L.SORTS[r]) assert(L.sorted(r, D.players, s).length > 250);
assert.strictEqual(L.sorted("bat", D.players, "hr")[0].w.bat.HR, 3); const m = L.sorted("bat", D.players, "mlb"); assert.strictEqual(m[0].n, "Aaron Judge"); assert(m[0].l.bat.PA >= L.FLOOR.mpa);
assert(L.fold("José Ramírez").includes(L.fold("jose ram")) && L.fold("アーロン・ジャッジ").includes(L.fold("アーロンジャッジ")) && L.fold("ガ") !== L.fold("カ"));
// both languages have the same texts, and every event and pitch has a name
const shape = x => (typeof x === "function" ? "f" : Array.isArray(x) ? x.map(shape) : x && typeof x === "object" ? Object.fromEntries(Object.keys(x).sort().map(k => [k, shape(x[k])])) : "s");
assert.deepStrictEqual(shape(TXT.ja), shape(TXT.en));
for (const a of D.pas) assert(EVENTS[a[5]], a[5]);
for (const r of ["bat", "pit"]) for (const k in D.pool[r].pitch) assert(PITCHES[k], k);
console.log("front: ok");
