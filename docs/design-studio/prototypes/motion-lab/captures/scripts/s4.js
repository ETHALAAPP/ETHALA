const L = require('./lib'); const { CAP, fs } = L; const out = {};
const describe = () => {
  const sel = document.querySelector('[data-motion=selection]');
  const rows = [...sel.querySelectorAll('.row')], markers = [...sel.querySelectorAll('.marker')];
  const cs = (el, pseudo) => getComputedStyle(el, pseudo);
  return { rowsSelected: rows.filter(r => r.classList.contains('is-selected')).map(r => r.dataset.id),
    rowPressed: rows.map(r => r.querySelector('.row-name button').getAttribute('aria-pressed')),
    markersPressed: markers.filter(m => m.getAttribute('aria-pressed') === 'true').map(m => m.dataset.id),
    zonesOn: [...sel.querySelectorAll('.zone-sel.is-on')].map(z => z.dataset.id),
    liveText: sel.querySelector('.map-live').textContent,
    runningTransitions: document.getAnimations().filter(a => a.constructor.name === 'CSSTransition' && a.playState === 'running').length };
};
(async () => {
  const b = await L.chromium.launch();
  for (const [name, w, h] of [['1440', 1440, 900], ['390', 390, 844]]) {
    const c = await L.ctx(b, { w, h, video: `${CAP}/video/selection-${name}` }); const p = await c.newPage(); L.watch(p, 'sel-' + name);
    await L.open(p); await L.settle(p); const r = out[name] = {};
    await p.evaluate(() => document.querySelector('#selection').scrollIntoView());
    if (w < 1024) await p.click('.sel-display button[data-view=map]');
    await p.waitForTimeout(400);
    await p.locator('#selection').screenshot({ path: `${CAP}/selection/${name}-initial.png` });
    // single select via marker, screenshot
    await p.click('.marker[data-id=karim]'); await p.waitForTimeout(500);
    await p.locator('#selection').screenshot({ path: `${CAP}/selection/${name}-karim-selected.png` });
    r.afterKarim = await p.evaluate(describe);
    // selected-state styling
    r.style = await p.evaluate(() => {
      const row = document.querySelector('.row.is-selected'); const m = document.querySelector('.marker[aria-pressed=true]');
      const g = (el, ps) => { const s = getComputedStyle(el, ps); return { content: s.content, opacity: s.opacity, outline: s.outline, boxShadow: s.boxShadow, border: s.border, bg: s.backgroundColor, color: s.color }; };
      return { rowBefore: row ? g(row, '::before') : null, rowTick: row ? g(row.querySelector('.tick')) : null, marker: m ? g(m) : null, markerBefore: m ? g(m, '::before') : null, markerTick: m ? g(m.querySelector('.tick')) : null,
        unselectedTickOpacity: [...document.querySelectorAll('.row:not(.is-selected) .tick, .marker[aria-pressed=false] .tick')].map(t => getComputedStyle(t).opacity) };
    });
    // five marker clicks within 500 ms: real mouse clicks, rapid
    const ids = ['amina', 'youcef', 'nadia', 'karim', 'amina'];
    const t0 = Date.now();
    for (const id of ids) { await p.click(`.marker[data-id=${id}]`, { noWaitAfter: true, force: true, timeout: 1500 }); }
    r.fiveClickElapsedMs = Date.now() - t0;
    r.rapidDuring = await p.evaluate(describe);
    await p.waitForTimeout(500);
    r.rapidAfter = await p.evaluate(describe);
    // page-level rapid via in-page dispatch every 100 ms (exact timing)
    await p.evaluate(() => new Promise(res => { const ids = ['youcef', 'nadia', 'karim', 'amina', 'youcef']; let i = 0; const s = performance.now(); window.__rapid = []; const f = () => { document.querySelector(`.marker[data-id=${ids[i]}]`).click(); window.__rapid.push(Math.round(performance.now() - s)); if (++i < ids.length) setTimeout(f, 100); else res(); }; f(); }));
    r.inPageRapidTimes = await p.evaluate(() => window.__rapid);
    await p.waitForTimeout(500); r.inPageRapidAfter = await p.evaluate(describe);
    r.pageScrollY = await p.evaluate(() => scrollY);
    // keyboard-only pass
    await p.evaluate(() => { document.activeElement.blur(); document.querySelector('.sel').scrollIntoView(); });
    // focus the element before the selection section: the Rejouer button of the section header
    await p.focus('[data-motion-control=selection-replay-map]');
    const seq = [];
    for (let i = 0; i < 14; i++) {
      await p.keyboard.press('Tab');
      seq.push(await p.evaluate(() => { const e = document.activeElement; const s = getComputedStyle(e); const inSel = !!e.closest('.sel'); return { inSel, tag: e.tagName, cls: e.className && e.className.baseVal === undefined ? e.className : '', label: (e.getAttribute('aria-label') || e.textContent || '').trim().slice(0, 40), outline: s.outlineStyle + ' ' + s.outlineWidth + ' ' + s.outlineColor, vis: !!(e.offsetWidth || e.offsetHeight) }; }));
      if (i === 5) await p.locator('#selection').screenshot({ path: `${CAP}/selection/${name}-keyboard-focus-tab6.png` });
    }
    r.tabSeq = seq;
    // Enter / Space on focused marker; arrows
    await p.focus('.marker[data-id=nadia]'); await p.keyboard.press('Enter'); r.enterMarker = (await p.evaluate(describe)).markersPressed;
    await p.keyboard.press('ArrowRight'); await p.keyboard.press('ArrowDown'); r.afterArrows = { focus: await p.evaluate(() => document.activeElement.dataset.id || document.activeElement.textContent.trim().slice(0, 20)), pressed: (await p.evaluate(describe)).markersPressed };
    await p.focus('.marker[data-id=amina]'); await p.keyboard.press('Space'); r.spaceMarker = (await p.evaluate(describe)).markersPressed;
    if (w < 1024) await p.click('.sel-display button[data-view=list]');
    await p.focus('.row[data-id=youcef] .row-name button'); await p.keyboard.press('Enter'); r.enterRow = (await p.evaluate(describe)).rowsSelected;
    await p.locator('#selection').screenshot({ path: `${CAP}/selection/${name}-row-enter.png` });
    r.focusOutlineOnMarker = await p.evaluate(() => { document.querySelector('.sel-display button[data-view=map]')?.click(); const m = document.querySelector('.marker[data-id=karim]'); m.focus(); return getComputedStyle(m).outline; });
    await p.keyboard.press('Tab'); // visible focus ring screenshot
    await c.close();
  }
  fs.writeFileSync(`${CAP}/selection/selection-results.json`, JSON.stringify(out, null, 1)); L.flushSink('s4'); await b.close();
})();
