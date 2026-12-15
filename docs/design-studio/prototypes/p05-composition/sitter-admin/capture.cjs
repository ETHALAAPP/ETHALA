// P05 sitter-admin captures. From the repo root:
//   NODE_PATH=$(npm root -g) node docs/design-studio/prototypes/p05-composition/sitter-admin/capture.cjs [filter]
// Chromium, DPR 1, PNG. Per BRIEF.md: fonts.ready, full-page scroll in steps, img.decode() for every image, then 300 ms.
const { chromium } = require('playwright');
const path = require('path');

const dir = __dirname;
// [name, page, query, width, height, opts]
const shots = [
  ['assessment-1440-fr', 'assessment', '', 1440, 900],
  ['assessment-390-fr', 'assessment', '', 390, 844, { full: true }],
  ['assessment-1440-ar', 'assessment', '?lang=ar', 1440, 900],
  ['assessment-390-ar', 'assessment', '?lang=ar', 390, 844],
  ['assessment-state-selected-1440-fr', 'assessment', '?state=selected', 1440, 900],
  ['assessment-state-review-1440-fr', 'assessment', '?state=unanswered', 1440, 900, { full: true }],
  ['assessment-state-dialog-1440-fr', 'assessment', '?state=dialog', 1440, 900],
  ['assessment-state-dialog-390-ar', 'assessment', '?state=dialog&lang=ar', 390, 844],
  ['assessment-state-done-1440-fr', 'assessment', '?state=done', 1440, 900],
  ['assessment-state-done-390-fr', 'assessment', '?state=done', 390, 844, { full: true }],

  ['feed-1440-fr', 'feed', '', 1440, 900],
  ['feed-1440-fr-full', 'feed', '', 1440, 900, { full: true }],
  ['feed-390-fr', 'feed', '', 390, 844, { full: true }],
  ['feed-1440-ar', 'feed', '?lang=ar', 1440, 900],
  ['feed-390-ar', 'feed', '?lang=ar', 390, 844],
  ['feed-state-detail-390-fr', 'feed', '?state=detail', 390, 844, { full: true }],
  ['feed-state-sheet-1440-fr', 'feed', '?state=sheet', 1440, 900],
  ['feed-state-sheet-390-ar', 'feed', '?state=sheet&lang=ar', 390, 844],
  ['feed-state-sent-1440-fr', 'feed', '?state=sent', 1440, 900],
  ['feed-state-failed-1440-fr', 'feed', '?state=failed', 1440, 900],
  ['feed-state-withdraw-1440-fr', 'feed', '?state=withdraw', 1440, 900],

  ['admin-1440-fr', 'admin', '#dossier/walid-k', 1440, 900],
  ['admin-1440-fr-full', 'admin', '#dossier/walid-k', 1440, 900, { full: true }],
  ['admin-390-fr', 'admin', '#dossier/walid-k', 390, 844],
  ['admin-1440-ar', 'admin', '?lang=ar#dossier/walid-k', 1440, 900],
  ['admin-overview-1440-fr', 'admin', '#overview', 1440, 900, { full: true }],
  ['admin-overview-390-fr', 'admin', '#overview', 390, 844, { full: true }],
  ['admin-list-1440-fr', 'admin', '#applications', 1440, 900, { full: true }],
  ['admin-list-390-fr', 'admin', '#applications', 390, 844, { full: true }],
  ['admin-list-1440-ar', 'admin', '?lang=ar#applications', 1440, 900],
  ['admin-dossier-390-fr-full', 'admin', '#dossier/walid-k', 390, 844, { full: true }],
  ['admin-state-identity-1440-fr', 'admin', '#dossier/walid-k', 1440, 900, { scrollTo: '#s-private h3' }],
  ['admin-state-identity-390-ar', 'admin', '?lang=ar#dossier/walid-k', 390, 844, { scrollTo: '#s-private h3' }],
  ['admin-sitters-1440-fr', 'admin', '#sitters', 1440, 900],
  ['admin-session-390-fr', 'admin', '#settings', 390, 844],
  ['admin-320-fr', 'admin', '#applications', 320, 700, { full: true }],
  ['feed-320-fr', 'feed', '', 320, 700],
  ['assessment-320-fr', 'assessment', '', 320, 700],
  ['admin-state-justify-1440-fr', 'admin', '?state=justify#dossier/walid-k', 1440, 900, { scrollTo: '#dec-text', block: 'center' }],
  ['admin-state-reject-1440-fr', 'admin', '?state=reject#dossier/walid-k', 1440, 900],
  ['admin-state-reject-390-ar', 'admin', '?state=reject&lang=ar#dossier/walid-k', 390, 844],
  ['admin-state-decided-1440-fr', 'admin', '?state=decided#dossier/walid-k', 1440, 900],
];

async function settle(tab) {
  await tab.evaluate(async () => {
    await document.fonts.ready;
    const step = Math.max(200, Math.floor(window.innerHeight * 0.8));
    for (let y = 0; y < document.documentElement.scrollHeight; y += step) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 30)); }
    window.scrollTo(0, 0);
    await Promise.all([...document.images].map((img) => img.decode().catch(() => {})));
  });
  await tab.waitForTimeout(300);
}

(async () => {
  const filter = process.argv[2] || '';
  const browser = await chromium.launch();
  for (const [name, page, query, width, height, opts = {}] of shots) {
    if (filter && !name.includes(filter)) continue;
    const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, reducedMotion: opts.reduced ? 'reduce' : 'no-preference' });
    const tab = await context.newPage();
    const errors = [];
    tab.on('pageerror', (e) => errors.push(e.message));
    tab.on('console', (m) => { if (m.type() === 'warning' || m.type() === 'error') errors.push(m.text()); });
    await tab.goto('file://' + path.join(dir, page + '.html') + query, { waitUntil: 'load' });
    await settle(tab);
    if (opts.scrollTo) await tab.evaluate(([sel, block]) => document.querySelector(sel)?.scrollIntoView({ block }), [opts.scrollTo, opts.block || 'start']);
    await tab.waitForTimeout(400);
    const overflow = await tab.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    await tab.screenshot({ path: path.join(dir, 'captures', name + '.png'), fullPage: !!opts.full });
    await context.close();
    console.log('captured', name, overflow > 0 ? `OVERFLOW ${overflow}px` : '', errors.length ? 'ERRORS ' + errors.join(' | ') : '');
  }
  await browser.close();
})();
