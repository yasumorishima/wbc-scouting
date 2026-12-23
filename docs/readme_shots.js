// README images of the site: NODE_PATH=$(npm root -g) node docs/readme_shots.js <frames dir> [url]
// then python docs/readme_gif.py <frames dir>. Reads the site only.
const { chromium } = require('playwright');
const [out, U = 'https://yasumorishima.github.io/wbc-scouting/'] = process.argv.slice(2);
(async () => {
  const b = await chromium.launch(), D = await (await fetch(U + 'data/site.json')).json();
  const s = await b.newPage({ viewport: { width: 1000, height: 1000 }, deviceScaleFactor: 2, colorScheme: 'dark' });
  await s.goto(U + '#home'); await s.waitForSelector('#stage canvas'); await s.waitForTimeout(500); await s.screenshot({ path: `${out}/index.png` });
  // the play that decided the final, frame by frame
  const p = await b.newPage({ viewport: { width: 760, height: 900 }, colorScheme: 'dark' }), t = D.scenes[0];
  await p.emulateMedia({ reducedMotion: 'reduce' }); await p.goto(`${U}#game/${t.pk}?p=${t.i}`); await p.waitForSelector('#stage canvas');
  await p.addStyleTag({ content: '.view{aspect-ratio:16/10!important;max-height:none!important}.go{display:none!important}' }); await p.waitForTimeout(300);
  const len = await p.evaluate(async () => (await import('./replay.js')).debug().D), step = 0.17; let i = 0;
  for (let q = 0; q <= len; q += step) { await p.evaluate(async v => { const S = (await import('./replay.js')).debug(); S.at(v); S.draw(0.17); }, Math.min(q, len)); await p.locator('.view').screenshot({ path: `${out}/r${String(i++).padStart(3, '0')}.png` }); }
  await b.close();
})();
