const L = require('./lib'); const { CAP, fs } = L;
const modes = [['media', { reduced: true }, ''], ['class', { reduced: false }, '?reduced=1']];
const sigCfg = [['fr-1440', 1440, 900, ''], ['ar-1440', 1440, 900, 'lang=ar'], ['fr-390', 390, 844, '']];
const runAnim = () => document.getAnimations().filter(a => { const t = a.effect && a.effect.getComputedTiming(); return a.playState === 'running' && t && t.duration > 1; }).map(a => (a.effect.target.className.baseVal || a.effect.target.className) + '|' + a.effect.getComputedTiming().duration);
(async () => {
  const b = await L.chromium.launch(); const pairs = [], info = [];
  for (const [mname, mopt, mq] of modes) {
    // signature
    for (const [n, w, h, q] of sigCfg) {
      const c = await L.ctx(b, { w, h, reduced: mopt.reduced }); const p = await c.newPage(); L.watch(p, `reduced-${mname}-sig-${n}`);
      const query = (mq ? mq : '') + (q ? (mq ? '&' : '?') + q : '');
      await p.goto(L.URL + query); await p.waitForSelector('html[data-motion-ready="true"]');
      // settle fonts/images before shot but keep immediate: fonts are already loaded by ready; decode
      await L.settle(p);
      await p.evaluate(() => document.querySelector('.sig').scrollIntoView());
      await p.evaluate(() => window.motionLab.replay('signature'));
      const first = `${CAP}/reduced/${mname}-sig-${n}-first.png`, last = `${CAP}/reduced/${mname}-sig-${n}-final.png`;
      const anims = await p.evaluate(`(${runAnim})()`);
      const st = await p.evaluate(() => [document.querySelector('.sig').dataset.motionState, document.querySelector('[data-motion-status=signature]').textContent, getComputedStyle(document.querySelector('.sig-thread')).strokeDashoffset, getComputedStyle(document.querySelector('.sig-art-owner')).opacity]);
      await p.locator('.sig').screenshot({ path: first });
      await p.waitForTimeout(2500);
      await p.locator('.sig').screenshot({ path: last });
      pairs.push([first, last]); info.push({ mode: mname, id: 'sig-' + n, runningAnimsAtFirstFrame: anims, state: st });
      await c.close();
    }
    // other sections (1440 and 390)
    for (const [w, h] of [[1440, 900], [390, 844]]) {
      const c = await L.ctx(b, { w, h, reduced: mopt.reduced }); const p = await c.newPage(); L.watch(p, `reduced-${mname}-sections-${w}`);
      await p.goto(L.URL + mq); await p.waitForSelector('html[data-motion-ready="true"]'); await L.settle(p);
      async function pair(sel, name, act, wait2 = 800, wait1 = 0) {
        await p.locator(sel).scrollIntoViewIfNeeded();
        await act();
        if (wait1) await p.waitForTimeout(wait1);
        const anims = await p.evaluate(`(${runAnim})()`).catch(e => String(e));
        const f1 = `${CAP}/reduced/${mname}-${w}-${name}-first.png`, f2 = `${CAP}/reduced/${mname}-${w}-${name}-final.png`;
        await p.locator(sel).screenshot({ path: f1 });
        await p.waitForTimeout(wait2);
        await p.locator(sel).screenshot({ path: f2 });
        pairs.push([f1, f2]); info.push({ mode: mname, id: `${w}-${name}`, runningAnimsAtFirstFrame: anims });
      }
      if (w < 1024) await p.click('.sel-display button[data-view=map]'); await pair('#selection', 'selection', () => p.click('.marker[data-id=nadia]'));
      await pair('#sheet', 'sheet-open', () => p.click('#filters-trigger'));
      await pair('#sheet', 'sheet-close', () => p.keyboard.press('Escape'));
      await pair('#save', 'save', () => p.click('[data-motion=save-button]'));
      await pair('#rail', 'rail', async () => { await p.click('[data-motion-control=rail-complete]'); }, 800, 430);
      await pair('#tabs', 'tabs-bar', () => p.click('.bbar a:nth-child(3), .bbar li:nth-child(3) a'));
      await pair('#tabs', 'tabs-seg', () => p.click('#seg-tab-1'));
      await pair('#page', 'page', () => p.click('[data-go=requests]'));
      await pair('#loading', 'loading-fast', () => p.click('[data-load=fast]'), 600, 200);
      await pair('#loading', 'loading-slow', () => p.click('[data-load=slow]'), 2200, 500);
      const spin = await p.evaluate(() => { const s = document.querySelector('.spinner'); const a = s.getAnimations().map(x => x.playState + '|' + x.effect.getComputedTiming().duration); return { anims: a, cs: getComputedStyle(s).animationName + ' ' + getComputedStyle(s).animationDuration + ' ' + getComputedStyle(s).animationPlayState }; });
      info.push({ mode: mname, id: `${w}-spinner`, spin });
      await c.close();
    }
  }
  fs.writeFileSync(`${CAP}/reduced/pairs.json`, JSON.stringify({ pairs, info }, null, 1)); L.flushSink('s3'); await b.close();
})();
