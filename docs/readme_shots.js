// README images of the published site (https://yasumorishima.github.io/wbc-scouting/).
// Takes screenshots with Playwright Chromium; docs/readme_gif.py turns the frames into the GIF.
//   NODE_PATH=$(npm root -g) node docs/readme_shots.js <frames dir>
// Writes into <frames dir>: f1_index.png .. f5_spray.png (GIF frames, 1100 px wide) and
// index.png (the index at 1280 px, deviceScaleFactor 2, for the README still image).
// Reads only the public pages; changes nothing. Not part of pages.yml.
const { chromium } = require('playwright');
const BASE = 'https://yasumorishima.github.io/wbc-scouting/';
const out = process.argv[2] || '.';

async function settle(p) {
  await p.waitForLoadState('networkidle');
  await p.waitForTimeout(1200);
}
async function scrollToHeading(p, text) {
  const h = p.locator('h1,h2,h3', { hasText: text }).first();
  await h.evaluate(e => window.scrollTo(0, e.getBoundingClientRect().top + window.scrollY - 20));
  await p.waitForTimeout(800);
}

(async () => {
  const b = await chromium.launch();

  // Still image of the index (Japanese).
  const s = await b.newPage({ viewport: { width: 1280, height: 860 }, deviceScaleFactor: 2 });
  await s.goto(BASE, { waitUntil: 'networkidle' });
  await s.click('text=日本語');
  await s.waitForTimeout(800);
  await s.screenshot({ path: `${out}/index.png` });

  // GIF frames: index -> Japan batters -> Ohtani -> heat map -> spray chart.
  const p = await b.newPage({ viewport: { width: 1100, height: 760 }, deviceScaleFactor: 1 });
  await p.goto(BASE, { waitUntil: 'networkidle' });
  await p.click('text=日本語');
  await p.locator('h2,h3,div', { hasText: 'Pool C' }).last().evaluate(e => window.scrollTo(0, e.getBoundingClientRect().top + window.scrollY - 20));
  await p.waitForTimeout(800);
  await p.screenshot({ path: `${out}/f1_index.png` });

  await p.goto(BASE + 'japan-batters.html', { waitUntil: 'networkidle' });
  await settle(p);
  await p.screenshot({ path: `${out}/f2_team.png` });

  await p.click('button:has-text("»")');
  await p.waitForTimeout(600);
  await p.locator('select').first().selectOption({ label: '大谷翔平（Shohei Ohtani）' });
  await settle(p);
  // Close the sidebar again (Escape, as the page offers) so the charts are not covered.
  await p.keyboard.press('Escape');
  await p.waitForTimeout(800);
  console.log('sidebar open after close:', await p.locator('select').first().isVisible());
  await p.screenshot({ path: `${out}/f3_player.png` });

  await scrollToHeading(p, 'ストライクゾーン ヒートマップ');
  await p.screenshot({ path: `${out}/f4_heatmap.png` });

  await scrollToHeading(p, 'スプレーチャート');
  await p.screenshot({ path: `${out}/f5_spray.png` });

  console.log('final url', p.url());
  await b.close();
})();
