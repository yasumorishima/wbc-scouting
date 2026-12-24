/* Opens the site and uses it, the 3D view included: NODE_PATH=$(npm root -g) node tests/site_browser_check.js [url] [pages | use]
 * pages = every page, player and game opens; use = clicks through the site. Both without the second argument. */
"use strict";
const { chromium } = require("playwright");
const U = process.argv[2] || "https://yasumorishima.github.io/wbc-scouting/";
const PART = process.argv[3];
let n = 0, bad = 0, ids = [];
const ok = (c, m) => { n++; if (!c) { bad++; console.log("BAD", m); } };
(async () => {
  const b = await chromium.launch(), D = await (await fetch(U + "data/site.json")).json();
  const open = async (w, lang) => { const c = await b.newContext({ viewport: { width: w, height: 850 }, locale: "en-US" }); if (lang) await c.addInitScript(() => localStorage.setItem("wbc_site_lang", "en")); const p = await c.newPage(); p.errs = []; p.on("console", m => m.type() === "error" && p.errs.push(m.text())); p.on("pageerror", e => p.errs.push(e.message)); return p; };
  // a canvas that does not come: say what the page shows instead
  let slowest = 0; const drawn = async (p, h) => { const t = Date.now(); try { await p.waitForSelector("#stage canvas"); } catch (e) { throw new Error(`${h}: no 3D picture after ${Date.now() - t} ms; ${await p.evaluate(() => (document.querySelector("#stage") || document.querySelector("#app")).outerHTML.slice(0, 300))}; ${p.errs.slice(0, 3)}`); } slowest = Math.max(slowest, Date.now() - t); };
  const go = async (p, h) => { await p.goto(U + "#" + h); await p.waitForFunction(x => location.hash.split("?")[0] === "#" + x.split("?")[0] && document.querySelector("#app h1"), h); if (/^(home|game)/.test(h)) await drawn(p, h); await p.waitForTimeout(120); };
  const h1 = p => p.textContent("h1"), wide = p => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
  const hashes = ["home", "teams", "players/bat", "players/pit", "how", "player/660271", "player/808967", "player/592450", "game/788097", "game/788114?p=12&v=all"];
  if (PART !== "use") {
  // every page in both languages and widths
  await Promise.all([[1280, 0], [1280, 1], [390, 0], [390, 1]].map(async ([w, en]) => {
    const p = await open(w, en);
    for (const h of [...hashes, ...(w === 390 ? Object.keys(D.teams).map(t => `team/${t}`) : [])]) { await go(p, h); ok(await wide(p), `${h} ${w} scrolls sideways`); ok(!/undefined|NaN|null|\[object/.test(await p.innerText("body")), `${h} ${w} broken text`); }
    ok(!p.errs.length, `${w} ${en} errors ${p.errs.slice(0, 2)}`); await p.context().close(); // every open page draws in software here
  }));
  // every player with MLB data and every game open
  ids = D.players.filter(p => p.m).map(p => `player/${p.id}`).concat(D.games.map(g => `game/${g.pk}`), D.players.filter(p => !p.m).map(p => `player/${p.id}`));
  const t = await Promise.all([0, 1, 2, 3].map(async k => {
    const p = await open(390); let c = 0; await go(p, "home");
    for (const h of ids.filter((_, i) => i % 4 === k)) {
      const want = h.startsWith("game") ? null : D.players.find(q => `player/${q.id}` === h);
      await p.evaluate(x => { document.querySelector("#app").innerHTML = ""; location.hash = x; }, h); await p.waitForSelector("#app h1"); if (h.startsWith("game")) { await drawn(p, h); await p.waitForSelector("#scenes button.on"); }
      const s = await p.innerText("#app"); if (/undefined|NaN|null|\[object/.test(s) || (want && !s.includes(want.j || want.n)) || !(await wide(p))) { ok(false, h); } c++;
    }
    ok(!p.errs.length, `all pages: ${p.errs.slice(0, 2)}`); return c;
  }));
  ok(t.reduce((a, c) => a + c, 0) === ids.length, "pages opened");
  }
  if (PART !== "pages") {
  const p = await open(1280); await go(p, "home");
  ok(await p.evaluate(() => document.documentElement.lang) === "ja", "Japanese first, also in an English browser"); ok((await h1(p)).includes("ベネズエラが世界一"), "champion");
  await p.fill("#find", "大谷"); ok((await p.textContent("#found")).includes("大谷翔平"), "find"); await p.fill("#find", "skenes"); ok((await p.textContent("#found")).includes("スキーンズ"), "find in Latin"); await p.fill("#find", "zzzz"); ok((await p.textContent("#found")).includes("見つかりません"), "find nothing");
  await p.fill("#find", "大谷"); await p.click("#found a"); await p.waitForFunction(() => document.querySelector("h1").textContent === "大谷翔平"); const s = await p.innerText("#app"); ok(s.includes("4試合でヒット6本、うちホームラン3本。7点をたたき出しました"), "WBC line"); await p.click("#num > summary"); const s2 = await p.innerText("#num"); ok(s2.includes("13打数6安打 3本塁打 7打点"), "WBC numbers"); ok(s2.includes("109"), "MLB home runs");
  await p.click('[data-k="s"] [data-v="2025"]'); ok(p.url().includes("s=2025"), "season in the address"); ok((await p.innerText("#app")).includes("本塁打 55"), "2025 has 55 home runs");
  await p.click('[data-k="z"] [data-v="miss"]'); ok((await p.innerText(".zone")).includes("回中"), "zone switch"); await p.click('[data-k="b"] [data-v="hit"]'); ok(await p.locator(".k0").count() === 0, "hits only");
  await p.reload(); await p.waitForSelector(".zone"); ok(await p.getAttribute('[data-k="s"] [data-v="2025"]', "aria-pressed") === "true", "state after reload");
  await p.locator("details:not(#num) summary").first().click(); ok(await p.locator("details[open] tbody tr").count() >= 3, "plate appearances");
  await p.click('.lang [data-lang="en"]'); await p.waitForFunction(() => document.querySelector("h1").textContent === "Shohei Ohtani"); ok(p.url().includes("s=2025"), "language keeps the state");
  await p.click('.lang [data-lang="ja"]'); await go(p, "players/bat"); ok(/3/.test(await p.textContent("a.pl strong")), "most home runs first"); await p.selectOption("#fs", "mlb"); ok((await p.textContent("a.pl")).includes("ジャッジ"), "best MLB OPS first"); await p.selectOption("#ft", "JPN"); ok(await p.locator("a.pl").count() === 16, `Japan's batters ${await p.locator("a.pl").count()}`); await p.selectOption("#fs", "hr"); ok((await p.textContent("a.pl")).includes("大谷"), "order by home runs"); await p.fill("#q", "zzz"); ok(await p.locator("a.pl").count() === 0, "no match");
  await go(p, "players/pit"); const c0 = await p.locator("a.pl").count(); await p.click("#more"); ok(await p.locator("a.pl").count() > c0, "show more");
  await go(p, "nowhere"); ok((await h1(p)).includes("ありません"), "unknown page"); await go(p, "player/1"); ok((await h1(p)).includes("ありません"), "unknown player");
  // every game in the ballpark it was played in, with its roof
  for (const pk of new Set(Object.values(Object.fromEntries(D.games.map(g => [g.venue, g.pk]))))) { await go(p, `game/${pk}`); const [f, v, roof] = await p.evaluate(async k => { const S = (await import("./replay.js")).debug(), d = await (await fetch(`data/g/${k}.json`)).json(); return [S.f.id, d.v, !!S.ceiling]; }, pk); ok(f === v[0] && roof === !!v[1], `ballpark of ${pk}: ${f} ${v} ${roof}`); }
  // the 3D view: it draws, moves, tells the play, goes on by itself, and turns
  const look = () => p.evaluate(async () => { const S = (await import("./replay.js")).debug(); S.draw(1); const g = S.r.getContext(), w = S.el.width, h = S.el.height, b = new Uint8Array(4 * 40 * 24); const seen = new Set(); for (let i = 0; i < 40; i++) for (let j = 0; j < 24; j++) { g.readPixels(Math.floor(w * (i + 0.5) / 40), Math.floor(h * (j + 0.5) / 24), 1, 1, g.RGBA, g.UNSIGNED_BYTE, b); seen.add(`${b[0] >> 4},${b[1] >> 4},${b[2] >> 4}`); } return { colors: seen.size, t: S.t, D: S.D, eye: S.eye.toArray().map(v => Math.round(v)).join() }; });
  const seek = f => p.evaluate(v => { const i = document.querySelector(".ctl input"); i.value = v * 1000; i.dispatchEvent(new Event("input")); }, f), cap = () => p.innerText(".cap");
  await go(p, "game/788094?p=60"); await p.waitForFunction(async () => (await import("./replay.js")).debug().t > 0.4); let v = await look(); ok(v.colors > 25, `3D picture has ${v.colors} colors`); ok((await cap()).includes("9回表 ノーアウト") && (await cap()).includes("2対2の同点"), "situation told"); ok((await p.innerText(".tags")).includes("打者 スアレス"), "names over the players");
  await seek(1); ok((await cap()).includes("センターへの二塁打") && (await cap()).includes("勝ち越し") && (await cap()).includes("二塁打＝"), `result told: ${await cap()}`); ok((await p.innerText(".sb")).replace(/\s+/g, "").startsWith("ベネズエラ3アメリカ2"), "score after the play"); await seek(0.1); ok((await p.innerText(".sb")).replace(/\s+/g, "").startsWith("ベネズエラ2アメリカ2"), "score before the play");
  const e0 = (await look()).eye; for (const c of ["batter", "catcher", "top"]) { await p.click(`[data-cam="${c}"]`); ok((await look()).eye !== e0, `camera ${c}`); } await p.click('[data-cam="auto"]'); const bx = await p.locator("#stage canvas").boundingBox(); await p.mouse.move(bx.x + 400, bx.y + 250); await p.mouse.down(); await p.mouse.move(bx.x + 520, bx.y + 250); await p.mouse.up(); ok((await look()).eye !== e0, "dragging turns the view");
  await p.click('[data-c="all"]'); const d1 = (await look()).D; ok(d1 > 25, `every pitch: ${d1} s`); await p.click('[data-c="play"]'); const t1 = (await look()).t; await p.waitForTimeout(300); ok((await look()).t === t1, "pause"); await p.click('[data-c="prev"]'); ok(p.url().endsWith("?p=57"), `previous scoring play ${p.url()}`);
  await p.click('#which [data-v="all"]'); ok(await p.locator("#scenes button").count() === 68 && p.url().includes("v=all"), "every plate appearance"); await p.click("#auto"); ok(p.url().endsWith("?p=16"), "from the first run"); await seek(0.98); await p.click('[data-c="play"]'); await p.waitForFunction(() => location.hash.endsWith("?p=29"), null, { timeout: 25000 }).then(() => ok(true), () => ok(false, "goes on to the next scoring play"));
  await go(p, "home"); ok(await p.evaluate(() => [...document.querySelectorAll(".shots img, .wall img")].every(i => { i.loading = "eager"; return true; })), "pictures"); await p.waitForFunction(() => [...document.querySelectorAll("#app img")].every(i => i.complete && i.naturalWidth > 0), null, { timeout: 8000 }).then(() => ok(true), () => ok(false, "a picture is missing")); await p.click(".go"); await p.waitForFunction(() => !document.querySelector(".poster") && document.querySelector(".cap").innerText); ok(true); await p.locator(".shots a").nth(6).click(); await p.waitForFunction(() => document.querySelector(".cap") && document.querySelector(".cap").innerText.includes("満塁")).then(() => ok(true), () => ok(false, "grand slam opens"));
  await go(p, "player/808967"); await p.waitForSelector("#stage canvas"); for (let i = 0; i < 50 && await p.evaluate(async () => (await import("./replay.js")).debug().live.children.length) < 10; i++) await p.waitForTimeout(200); /* the canvas is there before the pitches */ const all = await p.evaluate(async () => (await import("./replay.js")).debug().live.children.length); ok(all === 244, `Yamamoto's pitches ${all / 2}`); await p.click('[data-k3="FS"]'); ok(await p.evaluate(async () => (await import("./replay.js")).debug().live.children.length) === 70 && (await p.innerText("#d3n")).includes("急に落ちる"), "one kind of pitch"); ok((await look()).colors > 15, "pitches drawn");
  // without WebGL the play is told with a figure
  { const b2 = await chromium.launch({ args: ["--disable-3d-apis"] }), q = await b2.newPage(); await q.goto(`${U}#game/788094?p=60`); await q.waitForSelector(".flat .mini").then(() => ok(true), () => ok(false, "no figure without WebGL")); await q.click('#scenes [data-i="57"]'); ok((await q.innerText(".flat")).includes("ハーパー"), "figure follows the list"); await q.goto(`${U}#player/660271`); await q.waitForFunction(() => document.querySelector("h1").textContent === "大谷翔平"); await q.waitForTimeout(800); ok(await q.locator("#d3").count() === 0, "no empty 3D box"); await b2.close(); }
  for (const [a, h] of [["japan-batters.html", "#team/JPN"], ["dr-pitchers.html", "#team/DOM"], ["qf-jpn-ven.html", "#game/788097"], ...(U.startsWith("https") ? [["japan-batters/abc.html", "#team/JPN"]] : [])]) { await p.goto(U + a); await p.waitForURL(u => String(u).endsWith(h), { timeout: 8000 }).then(() => ok(true), () => ok(false, `old address ${a} -> ${p.url()}`)); }
  }
  await b.close(); console.log(`${n} checks, ${bad} bad, ${ids.length} players and games opened, slowest 3D start ${slowest} ms`); process.exit(bad ? 1 : 0);
})();
