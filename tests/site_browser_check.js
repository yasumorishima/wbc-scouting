/* Opens the site and uses it: NODE_PATH=$(npm root -g) node tests/site_browser_check.js [url] */
"use strict";
const { chromium } = require("playwright");
const U = process.argv[2] || "https://yasumorishima.github.io/wbc-scouting/";
let n = 0, bad = 0;
const ok = (c, m) => { n++; if (!c) { bad++; console.log("BAD", m); } };
(async () => {
  const b = await chromium.launch(), D = await (await fetch(U + "data/site.json")).json();
  const open = async (w, lang) => { const c = await b.newContext({ viewport: { width: w, height: 850 }, locale: "en-US" }); if (lang) await c.addInitScript(() => localStorage.setItem("wbc_site_lang", "en")); const p = await c.newPage(); p.errs = []; p.on("console", m => m.type() === "error" && p.errs.push(m.text())); p.on("pageerror", e => p.errs.push(e.message)); return p; };
  const go = async (p, h) => { await p.goto(U + "#" + h); await p.waitForFunction(x => location.hash === "#" + x && document.querySelector("#app h1"), h); await p.waitForTimeout(120); };
  const h1 = p => p.textContent("h1"), wide = p => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
  const hashes = ["home", "teams", "players/bat", "players/pit", "how", "player/660271", "player/808967", "player/592450", "game/788097", "game/788114"];
  // every page in both languages and widths
  await Promise.all([[1280, 0], [1280, 1], [390, 0], [390, 1]].map(async ([w, en]) => {
    const p = await open(w, en);
    for (const h of [...hashes, ...(w === 390 ? Object.keys(D.teams).map(t => `team/${t}`) : [])]) { await go(p, h); ok(await wide(p), `${h} ${w} scrolls sideways`); ok(!/undefined|NaN|null|\[object/.test(await p.innerText("body")), `${h} ${w} broken text`); }
    ok(!p.errs.length, `${w} ${en} errors ${p.errs.slice(0, 2)}`);
  }));
  // every player with MLB data and every game open
  const ids = D.players.filter(p => p.m).map(p => `player/${p.id}`).concat(D.games.map(g => `game/${g.pk}`), D.players.filter(p => !p.m).map(p => `player/${p.id}`));
  const t = await Promise.all([0, 1, 2, 3].map(async k => {
    const p = await open(390); let c = 0; await go(p, "home");
    for (const h of ids.filter((_, i) => i % 4 === k)) {
      const want = h.startsWith("game") ? null : D.players.find(q => `player/${q.id}` === h);
      await p.evaluate(x => { document.querySelector("#app").innerHTML = ""; location.hash = x; }, h); await p.waitForSelector("#app h1");
      const s = await p.innerText("#app"); if (/undefined|NaN|null|\[object/.test(s) || (want && !s.includes(want.j || want.n)) || !(await wide(p))) { ok(false, h); } c++;
    }
    ok(!p.errs.length, `all pages: ${p.errs.slice(0, 2)}`); return c;
  }));
  ok(t.reduce((a, c) => a + c, 0) === ids.length, "pages opened");
  const p = await open(1280); await go(p, "home");
  ok(await p.evaluate(() => document.documentElement.lang) === "ja", "Japanese first, also in an English browser"); ok((await h1(p)).includes("優勝はベネズエラ"), "champion");
  await p.fill("#find", "大谷"); ok((await p.textContent("#found")).includes("大谷翔平"), "find"); await p.fill("#find", "skenes"); ok((await p.textContent("#found")).includes("スキーンズ"), "find in Latin"); await p.fill("#find", "zzzz"); ok((await p.textContent("#found")).includes("見つかりません"), "find nothing");
  await p.fill("#find", "大谷"); await p.click("#found a"); await p.waitForFunction(() => document.querySelector("h1").textContent === "大谷翔平"); const s = await p.innerText("#app"); ok(s.includes("13打数6安打 3本塁打 7打点"), "WBC line"); ok(s.includes("109"), "MLB home runs");
  await p.click('[data-k="s"] [data-v="2025"]'); ok(p.url().includes("s=2025"), "season in the address"); ok((await p.innerText("#app")).includes("本塁打 55"), "2025 has 55 home runs");
  await p.click('[data-k="z"] [data-v="miss"]'); ok((await p.innerText(".zone")).includes("回中"), "zone switch"); await p.click('[data-k="b"] [data-v="hit"]'); ok(await p.locator(".k0").count() === 0, "hits only");
  await p.reload(); await p.waitForSelector(".zone"); ok(await p.getAttribute('[data-k="s"] [data-v="2025"]', "aria-pressed") === "true", "state after reload");
  await p.locator("details summary").first().click(); ok(await p.locator("details[open] tbody tr").count() >= 3, "plate appearances");
  await p.click('.lang [data-lang="en"]'); await p.waitForFunction(() => document.querySelector("h1").textContent === "Shohei Ohtani"); ok(p.url().includes("s=2025"), "language keeps the state");
  await p.click('.lang [data-lang="ja"]'); await go(p, "players/bat"); ok((await p.textContent("a.pl")).includes("ジャッジ"), "best MLB OPS first"); await p.selectOption("#ft", "JPN"); ok(await p.locator("a.pl").count() === 16, `Japan's batters ${await p.locator("a.pl").count()}`); await p.selectOption("#fs", "hr"); ok((await p.textContent("a.pl")).includes("大谷"), "order by home runs"); await p.fill("#q", "zzz"); ok(await p.locator("a.pl").count() === 0, "no match");
  await go(p, "players/pit"); const c0 = await p.locator("a.pl").count(); await p.click("#more"); ok(await p.locator("a.pl").count() > c0, "show more");
  await go(p, "nowhere"); ok((await h1(p)).includes("ありません"), "unknown page"); await go(p, "player/1"); ok((await h1(p)).includes("ありません"), "unknown player");
  for (const [a, h] of [["japan-batters.html", "#team/JPN"], ["dr-pitchers.html", "#team/DOM"], ["qf-jpn-ven.html", "#game/788097"], ...(U.startsWith("https") ? [["japan-batters/abc.html", "#team/JPN"]] : [])]) { await p.goto(U + a); await p.waitForURL(u => String(u).endsWith(h), { timeout: 8000 }).then(() => ok(true), () => ok(false, `old address ${a} -> ${p.url()}`)); }
  await b.close(); console.log(`${n} checks, ${bad} bad, ${ids.length} players and games opened`); process.exit(bad ? 1 : 0);
})();
