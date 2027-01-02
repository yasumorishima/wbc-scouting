// Addresses nobody should type, and what a failed download leaves on the page. NODE_PATH=$(npm root -g) node tests/site_odd_check.js [url]
const { chromium } = require('playwright'); const U = process.argv[2] || 'https://yasumorishima.github.io/wbc-scouting/';
let n = 0, bad = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.log('NG', m); } };
(async () => {
  const b = await chromium.launch(), page = async () => { const p = await (await b.newContext({ viewport: { width: 1280, height: 800 }, locale: 'ja-JP' })).newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message)); return p; };
  const text = p => p.evaluate(s => document.querySelector(s).innerText.trim(), '#app'), odd = async h => { const p = await page(); await p.goto(U + h); await p.waitForTimeout(1500); const t = await text(p); ok(!p.errs.length && t.length > 15 && !/undefined|NaN|\[object|native code|読み込/.test(t), `${h} ${p.errs} ${t.slice(0, 60)}`); await p.context().close(); };
  for (const h of ['#constructor', '#__proto__', '#%', '#team/constructor', '#player/constructor', '#players/bat?team=constructor', '#game/0']) await odd(h);
  const D = await (await fetch(`${U}data/site.json`)).json(), fin = D.games.find(g => g.round === 'final'), g = D.games[0], t = D.teams[g.away].ja;
  for (const [what, block] of [['plays', /data\/g\//], ['player', /replay\.js/]]) { // the 3D part does not come: the rest stays, with one line about it
    const p = await page(); await p.route(block, r => r.abort()); await p.goto(U); await p.waitForSelector('#stage .alert'); ok(await p.locator('.cup').count() === 1 && await p.locator('#find').count() === 1 && !await p.locator('#hit').count(), `first page without ${what}`);
    await p.goto(`${U}#game/${g.pk}`); await p.waitForSelector('#stage .alert'); ok((await text(p)).includes(t) && await p.locator('.dec1').count() === 1 && !await p.locator('#auto:visible').count() && !await p.locator('#scenes button:enabled').count(), `game without ${what}`); await p.context().close();
  }
  { const p = await page(); await p.route(/data\/g\//, async r => { await new Promise(z => setTimeout(z, 1500)); r.abort(); }); await p.goto(U); await p.waitForSelector('#find'); await p.evaluate(() => { location.hash = '#how'; }); const a = await (await p.waitForSelector('#app h1')).innerText(); await p.waitForTimeout(2500); ok(!await p.locator('#app .alert').count() && a.length > 3, 'a page that was left does not touch the next one'); await p.context().close(); }
  { const p = await page(); await p.route(/data\/g\//, async r => { await new Promise(z => setTimeout(z, r.request().url().includes(fin.pk) ? 2500 : 100)); r.continue(); }); await p.goto(U); await p.waitForSelector('#find'); await p.evaluate(k => { location.hash = `#game/${k}`; }, g.pk); await p.waitForTimeout(6000);
    const f = await p.evaluate(() => [...new Set([...document.querySelectorAll('#stage .fl')].map(i => i.getAttribute('src').slice(6, 9)))].sort().join()); ok(f === [g.away, g.home].sort().join(), `slow first page: the game shows its own play, not the final (${f})`); await p.context().close(); }
  { const p = await page(); await p.goto(`${U}#game/${D.scenes[0].pk}?p=${D.scenes[0].i}`); await p.waitForSelector('.tags .b', { state: 'attached', timeout: 20000 }); // the name of the batter in the picture is a label, not a button (44 px high)
    const t = await p.evaluate(() => [...document.querySelectorAll('.tags span')].map(e => e.offsetHeight)); ok(Math.max(...t) < 30, `height of the names ${t}`); await p.context().close(); }
  await b.close(); console.log(bad ? `${bad} of ${n} NG` : `${n} ok`); process.exit(bad ? 1 : 0);
})();
