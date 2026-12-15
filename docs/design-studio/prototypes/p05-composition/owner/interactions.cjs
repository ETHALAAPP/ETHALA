// P05 owner interaction checks (26 assertions). From the repo root:
//   NODE_PATH=$(npm root -g) node docs/design-studio/prototypes/p05-composition/owner/interactions.cjs
// Chromium only. Leave dialog (focus trap, Escape, focus restore), steps and browser history, inline errors,
// declared unavailability, draft restore and clearing, cluster list by keyboard, zoom, list/map selection on mobile.
const { chromium } = require('playwright');
const base = 'file://' + require('path').join(__dirname, '/');
const ok = (c, m) => console.log((c ? 'PASS ' : 'FAIL ') + m);
(async () => {
  const b = await chromium.launch();
  // Request: leave dialog
  let c = await b.newContext({ viewport: { width: 1440, height: 900 } }); let p = await c.newPage();
  let errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(base + 'request.html?sitter=amina-b&care=boarding&zone=alger&pet=rex');
  await p.click('#quit');
  ok(await p.evaluate(() => document.getElementById('leave').open), 'leave dialog opens');
  ok(await p.evaluate(() => document.activeElement.id) === 'leave-stay', 'focus on Continuer la demande');
  await p.keyboard.press('Tab'); await p.keyboard.press('Tab'); await p.keyboard.press('Tab');
  ok(await p.evaluate(() => document.getElementById('leave').contains(document.activeElement)), 'Tab stays in dialog');
  await p.keyboard.press('Escape');
  ok(!(await p.evaluate(() => document.getElementById('leave').open)), 'Escape closes');
  ok(await p.evaluate(() => document.activeElement.id) === 'quit', 'focus returns to Quitter');
  // Steps + history
  await p.click('#next'); await p.waitForTimeout(250);
  ok(await p.evaluate(() => new URLSearchParams(location.search).get('step')) === '2', 'Continue -> step 2 in URL');
  ok(await p.evaluate(() => document.activeElement.id) === 't2', 'focus on step 2 title');
  await p.goBack(); await p.waitForTimeout(250);
  ok(await p.evaluate(() => !document.querySelector('[data-step="1"]').hidden), 'browser Back -> step 1');
  await p.goForward(); await p.waitForTimeout(250);
  await p.click('#next'); await p.waitForTimeout(250);
  await p.click('#next'); await p.waitForTimeout(250);
  ok(await p.evaluate(() => !document.getElementById('e-from').hidden && document.activeElement.id === 'from'), 'empty dates: inline error + focus start date');
  ok(await p.evaluate(() => document.getElementById('from').getAttribute('aria-invalid') === 'true' && document.getElementById('from').getAttribute('aria-describedby').includes('e-from')), 'aria-invalid + describedby');
  // overlap with declared unavailability
  const d = (n) => { const x = new Date(); x.setHours(12); x.setDate(x.getDate() + n); return x.toISOString().slice(0, 10); };
  await p.fill('#from', d(20)); await p.fill('#to', d(23)); await p.click('#next'); await p.waitForTimeout(200);
  ok(await p.evaluate(() => !document.getElementById('e-dates').hidden), 'overlap with declared unavailability flagged');
  await p.fill('#from', d(40)); await p.fill('#to', d(43)); await p.click('#next'); await p.waitForTimeout(250);
  ok(await p.evaluate(() => !document.querySelector('[data-step="4"]').hidden), 'valid dates -> step 4');
  await p.fill('#msg', 'Bonjour');
  // reload: draft restored
  await p.reload(); await p.waitForTimeout(300);
  ok(await p.evaluate(() => !document.getElementById('draft').hidden && document.getElementById('msg').value === 'Bonjour'), 'reload restores draft + notice');
  await p.click('#next'); await p.waitForTimeout(250);
  ok(await p.evaluate(() => !document.getElementById('sent').hidden && localStorage.getItem('ethala.p05.draft.request.amina-b') === null), 'send -> confirmation, draft cleared');
  ok(errs.length === 0, 'no page errors ' + errs.join('|'));
  await c.close();
  // Walk: single date
  c = await b.newContext({ viewport: { width: 390, height: 844 } }); p = await c.newPage();
  await p.goto(base + 'request.html?sitter=amina-b&care=walk&zone=alger&pet=rex&step=3');
  ok(await p.evaluate(() => document.getElementById('range-fields').hidden && !document.getElementById('single-field').hidden), 'walk: single date field');
  await c.close();
  // Discovery (Gate B refinement): compact cartouches only, details in the list, two-way sync, map area as a criterion.
  const boxes = () => p.evaluate(() => {
    const v = document.getElementById('map-view').getBoundingClientRect();
    return [...document.querySelectorAll('.cart')].filter((c) => !c.hidden).map((c) => { const r = c.getBoundingClientRect(); return { id: c.dataset.id || c.dataset.key, l: r.left, r: r.right, t: r.top, b: r.bottom, inside: r.left >= v.left - 1 && r.right <= v.right + 1 && r.top >= v.top - 1 && r.bottom <= v.bottom + 1 }; });
  });
  const overlaps = (bs) => { for (let i = 0; i < bs.length; i++) for (let j = i + 1; j < bs.length; j++) { const A = bs[i], B = bs[j]; if (A.l < B.r && B.l < A.r && A.t < B.b && B.t < A.b) return A.id + '/' + B.id; } return null; };
  c = await b.newContext({ viewport: { width: 1440, height: 900 } }); p = await c.newPage(); errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(base + 'discovery.html'); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(400);
  let bs = await boxes();
  ok(bs.length === 4 && !bs.some((x) => x.id.includes('+')), '1440: four separate cartouches (' + bs.map((x) => x.id).join(',') + ')');
  ok(!overlaps(bs), '1440: no cartouche overlaps another (' + overlaps(bs) + ')');
  ok(bs.every((x) => x.inside), '1440: every cartouche inside the map');
  ok(await p.evaluate(() => !document.querySelector('#preview, #members, .map-view .map-note')), 'no detail card, cluster popup or note drawn over the map');
  ok(await p.evaluate(() => [...document.querySelectorAll('.cart[data-id]')].every((c) => /Nourriture/.test(c.getAttribute('aria-label')))), 'every cartouche names its food status');
  await p.click('.cart[data-id="youcef-h"]'); await p.waitForTimeout(500);
  ok(await p.evaluate(() => document.querySelector('.row.is-selected').dataset.id) === 'youcef-h', 'map → list: cartouche selects the row');
  ok(await p.evaluate(() => { const r = document.querySelector('.row.is-selected').getBoundingClientRect(), l = document.getElementById('results').getBoundingClientRect(); return r.top >= l.top - 1 && r.top < l.bottom; }), 'map → list: selected row scrolled into the list view');
  await p.hover('.row[data-id="karim-b"]'); await p.waitForTimeout(100);
  ok(await p.evaluate(() => document.querySelector('.cart[data-id="karim-b"]').classList.contains('is-hot')), 'list → map: hovering a row lights its cartouche');
  await p.click('.row[data-id="nadia-l"] .name button'); await p.waitForTimeout(200);
  ok(await p.evaluate(() => document.querySelector('.cart[data-id="nadia-l"]').getAttribute('aria-pressed')) === 'true', 'list → map: row selects the cartouche');
  // Filters → list and map together
  await p.click('#chip-filters'); await p.waitForTimeout(250);
  await p.check('#price-choices input[value="1000"]'); await p.click('#filters-apply'); await p.waitForTimeout(400);
  ok(await p.evaluate(() => document.querySelectorAll('.row').length === 2 && document.querySelectorAll('.cart[data-id]').length === 2), 'filters → list and map: 2 rows, 2 cartouches');
  await p.click('#chip-filters'); await p.waitForTimeout(250);
  await p.check('#price-choices input[value=""]'); await p.click('#filters-apply'); await p.waitForTimeout(400);
  // Zoom → search this area → chip → clear
  await p.click('.zoom [data-zoom="in"]'); await p.waitForTimeout(150); await p.click('.zoom [data-zoom="in"]'); await p.waitForTimeout(250);
  ok(await p.evaluate(() => !document.getElementById('area-btn').hidden), 'moving the map offers « Rechercher dans cette zone »');
  await p.click('#area-btn'); await p.waitForTimeout(350);
  const nArea = await p.evaluate(() => document.querySelectorAll('.row').length);
  ok(nArea < 4 && await p.evaluate(() => !document.getElementById('chip-area').hidden), 'map → list: the area filters the list (' + nArea + ') and shows its chip');
  await p.click('#chip-area'); await p.waitForTimeout(350);
  ok(await p.evaluate(() => document.querySelectorAll('.row').length === 4 && document.getElementById('chip-area').hidden), 'removing the area chip brings the four back');
  // Background tap clears the selection (the app's rule)
  await p.mouse.click(...(await p.evaluate(() => { const v = document.getElementById('map-view').getBoundingClientRect(); return [v.left + 30, v.bottom - 60]; })));
  await p.waitForTimeout(200);
  ok(await p.evaluate(() => !document.querySelector('.row.is-selected') && !document.querySelector('.cart[aria-pressed="true"]')), 'a tap on the map itself clears the selection');
  // Food unknown stays distinct from not provided
  await p.click('#states-toggle'); await p.click('#st-food'); await p.click('#states-toggle'); await p.waitForTimeout(300);
  ok(await p.evaluate(() => /non renseigné/.test(document.querySelector('.row[data-id="nadia-l"] .food').textContent) && /non renseigné/.test(document.querySelector('.cart[data-id="nadia-l"]').getAttribute('aria-label'))), 'food « non renseigné » shown in the row and the cartouche');
  ok(errs.length === 0, 'discovery 1440: no page errors ' + errs.join('|'));
  await c.close();
  // Mobile: cluster keyboard, selection across Liste / Carte, the zoom control stays clear
  c = await b.newContext({ viewport: { width: 390, height: 844 } }); p = await c.newPage(); errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(base + 'discovery.html?fresh=1'); await p.evaluate(() => { sessionStorage.clear(); }); await p.reload(); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(300);
  await p.click('.row[data-id="youcef-h"] .name button'); await p.click('[data-view="map"]'); await p.waitForTimeout(350);
  ok(await p.evaluate(() => { const c = document.querySelector('.cart[data-id="youcef-h"]'); if (c && !c.hidden) return c.getAttribute('aria-pressed') === 'true'; const k = [...document.querySelectorAll('.cart.is-cluster')].find((x) => x.dataset.key.split('+').includes('youcef-h')); return !!k && k.getAttribute('aria-current') === 'true' && k.getAttribute('aria-expanded') === 'false'; }), '390: the list selection is shown on the map (its cartouche pressed, or its cluster marked current and left closed)');
  bs = await boxes();
  ok(bs.every((x) => x.inside), '390: every visible cartouche inside the map');
  ok(await p.evaluate(() => { const z = document.querySelector('.zoom').getBoundingClientRect(); return [...document.querySelectorAll('.cart')].filter((c) => !c.hidden).every((c) => { const r = c.getBoundingClientRect(); return !(r.left < z.right && z.left < r.right && r.top < z.bottom && z.top < r.bottom); }); }), '390: no cartouche under the zoom control');
  ok(await p.evaluate(() => !document.getElementById('map-pick').hidden && /Youcef/.test(document.getElementById('pick-name').textContent)), '390: the strip under the map names the selection');
  const cl = await p.$('.cart.is-cluster');
  if (cl) {
    await p.focus('.cart.is-cluster');
    if (await p.evaluate(() => document.activeElement.getAttribute('aria-expanded') === 'true')) { await p.keyboard.press('Enter'); await p.waitForTimeout(200); }
    ok(await p.evaluate(() => document.querySelector('.cart.is-cluster').getAttribute('aria-current') === 'true'), '390: a collapsed cluster holding the selection is marked current');
    await p.focus('.cart.is-cluster'); await p.keyboard.press('Enter'); await p.waitForTimeout(250);
    ok(await p.evaluate(() => document.activeElement.classList.contains('in-stack')), '390: Enter on a cluster moves focus into its stack');
    await p.keyboard.press('Escape'); await p.waitForTimeout(200);
    ok(await p.evaluate(() => document.activeElement.classList.contains('is-cluster') && document.activeElement.getAttribute('aria-expanded') === 'false'), '390: Escape collapses, focus back on the cluster');
  }
  await p.click('[data-view="list"]'); await p.waitForTimeout(200);
  ok(await p.evaluate(() => document.querySelector('.row.is-selected').dataset.id) === 'youcef-h', '390: selection survives back to the list');
  // Arabic: the zoom control sits on the left; an open stack keeps clear of it
  await p.goto(base + 'discovery.html?lang=ar'); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(300);
  await p.click('[data-view="map"]'); await p.waitForTimeout(300);
  if (await p.$('.cart.is-cluster')) { await p.click('.cart.is-cluster'); await p.waitForTimeout(300); }
  ok(await p.evaluate(() => { const z = document.querySelector('.zoom').getBoundingClientRect(); return [...document.querySelectorAll('.cart')].filter((c) => !c.hidden).every((c) => { const r = c.getBoundingClientRect(); return !(r.left < z.right && z.left < r.right && r.top < z.bottom && z.top < r.bottom); }); }), '390 ar: an open stack keeps clear of the zoom control');
  bs = await boxes();
  ok(bs.every((x) => x.inside), '390 ar: every visible cartouche inside the map');
  ok(errs.length === 0, 'discovery 390: no page errors ' + errs.join('|'));
  await c.close();
  await b.close();
})();
