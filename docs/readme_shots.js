// README images of the public site: NODE_PATH=$(npm root -g) node docs/readme_shots.js <frames dir> [url]
// then python docs/readme_gif.py <frames dir>. Reads the site only.
const { chromium } = require('playwright');
const [out, U = 'https://yasumorishima.github.io/wbc-scouting/'] = process.argv.slice(2);
(async () => {
  const b = await chromium.launch(), D = await (await fetch(U + 'data/site.json')).json(), pk = D.games.find(g => g.round === 'qf' && [g.away, g.home].includes('JPN')).pk;
  const s = await b.newPage({ viewport: { width: 1000, height: 760 }, deviceScaleFactor: 2 });
  await s.goto(U + '#home'); await s.waitForSelector('#app h1'); await s.screenshot({ path: `${out}/index.png` });
  const p = await b.newPage({ viewport: { width: 1000, height: 700 } });
  const shot = async (n, hash, sel) => { await p.goto(U + '#' + hash); await p.waitForSelector('#app h1'); await p.waitForTimeout(300); if (sel) await p.locator(sel).first().evaluate(e => scrollTo(0, e.getBoundingClientRect().top + scrollY - 70)); await p.waitForTimeout(200); await p.screenshot({ path: `${out}/${n}.png` }); };
  await shot('f1', 'home'); await shot('f2', 'team/JPN'); await shot('f3', 'player/660271'); await shot('f4', 'player/660271', '.zone'); await shot('f5', `game/${pk}`);
  await b.close();
})();
