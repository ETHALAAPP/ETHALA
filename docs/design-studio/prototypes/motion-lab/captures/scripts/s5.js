const L = require('./lib'); const { CAP, fs } = L; const r = {};
const act = () => { const e = document.activeElement; return e ? (e.id || e.tagName) + '|' + (e.textContent || '').trim().slice(0, 20) : null; };
(async () => {
  const b = await L.chromium.launch();
  const c = await L.ctx(b, { w: 390, h: 844, video: `${CAP}/video/sheet-390` }); const p = await c.newPage(); L.watch(p, 'sheet-390');
  await L.open(p); await L.settle(p);
  await p.evaluate(() => document.querySelector('#sheet [data-motion=sheet-frame]').scrollIntoView({ block: 'center' }));
  await p.waitForTimeout(300);
  await p.locator('[data-motion=sheet-frame]').screenshot({ path: `${CAP}/sheet/390-closed.png` });
  await p.evaluate(() => { window.__traj = []; window.__samp = true; const s = document.querySelector('[data-motion=sheet]'); const t0 = performance.now(); const f = () => { if (!window.__samp) return; window.__traj.push([Math.round(performance.now() - t0), Math.round(s.getBoundingClientRect().top * 10) / 10, s.hidden ? 'hidden' : 'shown']); requestAnimationFrame(f); }; requestAnimationFrame(f); window.__t0 = t0; });
  // 1. plain open
  await p.click('#filters-trigger');
  r.afterOpenFocus = await p.evaluate(act); r.expanded = await p.getAttribute('#filters-trigger', 'aria-expanded');
  r.behindInert = await p.evaluate(() => document.querySelector('[data-sheet-behind]').hasAttribute('inert'));
  await p.waitForTimeout(150); await p.locator('[data-motion=sheet-frame]').screenshot({ path: `${CAP}/sheet/390-open-mid.png` });
  await p.waitForTimeout(500); await p.locator('[data-motion=sheet-frame]').screenshot({ path: `${CAP}/sheet/390-open.png` });
  r.openTraj = await p.evaluate(() => { window.__samp = false; return window.__traj; });
  // tab trap
  const tabs = []; for (let i = 0; i < 12; i++) { await p.keyboard.press('Tab'); tabs.push(await p.evaluate(() => { const e = document.activeElement; return (e.id || e.tagName) + '|' + (e.textContent || '').trim().slice(0, 20) + '|inSheet=' + !!e.closest('[data-motion=sheet]'); })); }
  r.tabs = tabs;
  // 2. Escape
  await p.keyboard.press('Escape'); r.afterEscFocus = await p.evaluate(act); await p.waitForTimeout(400);
  r.afterEscHidden = await p.evaluate(() => document.querySelector('[data-motion=sheet]').hidden); r.afterEscStatus = await p.textContent('[data-motion-status=sheet]');
  // 3. interrupt: open then close at +100 (real click on trigger, then real click on Fermer via in-page timer for exact +100)
  await p.evaluate(() => { window.__traj = []; window.__samp = true; const s = document.querySelector('[data-motion=sheet]'); const t0 = performance.now(); window.__t0 = t0; const f = () => { if (!window.__samp) return; window.__traj.push([Math.round(performance.now() - t0), Math.round(s.getBoundingClientRect().top * 10) / 10, s.hidden ? 'hidden' : 'shown']); requestAnimationFrame(f); }; requestAnimationFrame(f); });
  await p.evaluate(() => { document.querySelector('#filters-trigger').click(); window.__openAt = Math.round(performance.now() - window.__t0); setTimeout(() => { window.__closeAt = Math.round(performance.now() - window.__t0); document.querySelector('[data-sheet-close]').click(); }, 100); });
  await p.waitForTimeout(150); await p.locator('[data-motion=sheet-frame]').screenshot({ path: `${CAP}/sheet/390-interrupt-after-close.png` });
  await p.waitForTimeout(500);
  r.interrupt = await p.evaluate(() => { window.__samp = false; return { openAt: window.__openAt, closeAt: window.__closeAt, traj: window.__traj.filter(x => x[0] >= window.__openAt - 20), focus: (document.activeElement.id), hidden: document.querySelector('[data-motion=sheet]').hidden, status: document.querySelector('[data-motion-status=sheet]').textContent }; });
  // also built-in interrupt test button
  await p.click('[data-motion-control=sheet-interrupt]'); await p.waitForTimeout(900);
  r.builtinInterrupt = await p.evaluate(() => ({ focus: document.activeElement.id, status: document.querySelector('[data-motion-status=sheet]').textContent, hidden: document.querySelector('[data-motion=sheet]').hidden, expanded: document.querySelector('#filters-trigger').getAttribute('aria-expanded') }));
  // close button path: focus returns
  await p.click('#filters-trigger'); await p.waitForTimeout(400); await p.click('[data-sheet-close]'); r.afterCloseBtnFocus = await p.evaluate(act); await p.waitForTimeout(400);
  // backdrop click
  await p.click('#filters-trigger'); await p.waitForTimeout(400); await p.mouse.click(195, 60).catch(()=>{}); 
  r.afterBackdropClick = await p.evaluate(() => ({ open: !document.querySelector('[data-motion=sheet]').hidden, focus: document.activeElement.id }));
  await p.waitForTimeout(400);
  if (r.afterBackdropClick.open) { await p.keyboard.press('Escape'); await p.waitForTimeout(400); }
  r.sheetRect = await p.evaluate(() => 0);
  await c.close();
  // 1440 container query variant
  const c2 = await L.ctx(b, { w: 1440, h: 900 }); const q = await c2.newPage(); L.watch(q, 'sheet-1440'); await L.open(q); await L.settle(q);
  await q.evaluate(() => document.querySelector('[data-motion=sheet-frame]').scrollIntoView({ block: 'center' })); await q.click('#filters-trigger'); await q.waitForTimeout(500);
  await q.locator('[data-motion=sheet-frame]').screenshot({ path: `${CAP}/sheet/1440-open.png` }); r.f1440Focus = await q.evaluate(act); await q.keyboard.press('Escape'); await q.waitForTimeout(400); r.f1440EscFocus = await q.evaluate(act);
  await c2.close();
  fs.writeFileSync(`${CAP}/sheet/sheet-results.json`, JSON.stringify(r, null, 1)); L.flushSink('s5'); await b.close();
})();
