// P03 « Le Fil » captures. Run from the repo root: node docs/design-studio/prototypes/p03-directions/le-fil/capture.cjs [filter]
// Chromium, DPR 1, PNG; waits for fonts and images, then 1500 ms.
const { chromium } = require('playwright');
const path = require('path');

const dir = __dirname;
const shots = [
  ['entry', '', 1440, 900, 'entry-1440-fr'],
  ['entry', '', 390, 844, 'entry-390-fr'],
  ['entry', '?lang=ar', 1440, 900, 'entry-1440-ar'],
  ['entry', '?lang=ar', 390, 844, 'entry-390-ar'],
  ['entry', '', 1440, 900, 'entry-1440-fr-reduced', 'reduce'],
  ['discovery', '', 1440, 900, 'discovery-1440-fr'],
  ['discovery', '', 390, 844, 'discovery-390-fr'],
  ['workspace', '', 1440, 900, 'workspace-1440-fr'],
  ['workspace', '', 390, 844, 'workspace-390-fr'],
];

(async () => {
  const filter = process.argv[2] || '';
  const browser = await chromium.launch();
  for (const [page, query, width, height, name, reducedMotion] of shots) {
    if (filter && !name.includes(filter)) continue;
    const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, reducedMotion: reducedMotion || 'no-preference' });
    const tab = await context.newPage();
    const url = 'file://' + path.join(dir, page + '.html') + query;
    await tab.goto(url, { waitUntil: 'load' });
    await tab.evaluate(async () => {
      await document.fonts.ready;
      await Promise.all([...document.images].filter((i) => !i.complete && i.loading !== 'lazy').map((i) => new Promise((r) => { i.onload = i.onerror = r; })));
    });
    await tab.waitForTimeout(1500);
    await tab.screenshot({ path: path.join(dir, 'captures', name + '.png') });
    await context.close();
    console.log('captured', name);
  }
  await browser.close();
})();
