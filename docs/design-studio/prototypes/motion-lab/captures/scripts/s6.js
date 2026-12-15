const L = require('./lib'); const { CAP, fs } = L; const R = {};
const snap = () => { const f = document.querySelector('[data-motion=save]'), b = document.querySelector('[data-motion=save-button]'), st = document.querySelector('[data-motion=save-status]'); const a = document.activeElement;
  return { btnBusyClass: b.classList.contains('is-busy'), ariaDisabled: b.getAttribute('aria-disabled'), formBusy: f.getAttribute('aria-busy'), btnW: Math.round(b.getBoundingClientRect().width), statusRole: st.getAttribute('role'), statusAriaLive: st.getAttribute('aria-live'), statusSaved: st.classList.contains('is-saved'), statusText: st.textContent.trim(), failure: !!f.querySelector('[data-motion=save-failure]'), failureAttempt: f.querySelector('[data-motion=save-failure]')?.dataset.attempt || null, focus: a.tagName + '#' + (a.id || '') + '|' + (a.getAttribute('data-motion') || '') + '|' + (a.textContent || '').trim().slice(0, 30), textarea: document.querySelector('#save-field').value.slice(0, 30), log: document.querySelector('[data-motion-status=save]').textContent }; };
(async () => {
  const b = await L.chromium.launch();
  for (const [w, h] of [[390, 844], [1440, 900]]) {
    const c = await L.ctx(b, { w, h }); const p = await c.newPage(); L.watch(p, 'save-' + w); await L.open(p); await L.settle(p); const r = R[w] = {};
    await p.evaluate(() => { document.querySelector('#save').scrollIntoView(); window.__log = []; new MutationObserver(() => window.__log.push([Math.round(performance.now()), document.querySelector('[data-motion-status=save]').textContent])).observe(document.querySelector('[data-motion-status=save]'), { childList: true, characterData: true, subtree: true }); });
    const mode = v => p.check(`input[name=save-mode][value=${v}]`);
    const radios = await p.evaluate(() => [...document.querySelectorAll('input[name=save-mode]')].map(i => i.value)); r.radios = radios;
    r.idle = await p.evaluate(snap);
    // fast
    await mode('fast'); await p.click('[data-motion=save-button]'); await p.waitForTimeout(100); r.fast100 = await p.evaluate(snap); await p.waitForTimeout(400); r.fastDone = await p.evaluate(snap);
    await p.locator('#save').screenshot({ path: `${CAP}/save/${w}-fast-saved.png` });
    // editing clears saved
    await p.type('#save-field', ' x'); r.afterEdit = await p.evaluate(snap); await p.fill('#save-field', 'Je garde les chiens chez moi, dans une maison avec cour clôturée.');
    // slow
    await mode('slow'); await p.click('[data-motion=save-button]'); await p.waitForTimeout(80); r.slow80 = await p.evaluate(snap); await p.waitForTimeout(250); r.slow330 = await p.evaluate(snap);
    await p.locator('#save').screenshot({ path: `${CAP}/save/${w}-slow-busy.png` }); await p.waitForTimeout(900); r.slowDone = await p.evaluate(snap);
    // double submit (slow): two clicks 50 ms apart + keyboard Enter on focused button
    await p.evaluate(() => { window.__log.length = 0; });
    await p.click('[data-motion=save-button]'); await p.waitForTimeout(50); await p.click('[data-motion=save-button]', { force: true }); await p.waitForTimeout(1300);
    r.doubleLog = await p.evaluate(() => window.__log.map(x => x[1])); r.doubleWrites = r.doubleLog.filter(t => t.startsWith('Écriture envoyée')).length; r.doubleIgnored = r.doubleLog.filter(t => t.includes('ignoré')).length;
    // refused
    await p.fill('#save-field', 'Texte modifié avant refus'); await mode('fail'); await p.click('[data-motion=save-button]'); await p.waitForTimeout(500); r.fail1 = await p.evaluate(snap);
    r.failAnim = await p.evaluate(() => { const n = document.querySelector('[data-motion=save-failure]'); const cs = getComputedStyle(n); return { animationName: cs.animationName, dur: cs.animationDuration, role: n.getAttribute('role'), labelledby: !!n.getAttribute('aria-labelledby'), describedby: !!n.getAttribute('aria-describedby'), tabindex: n.getAttribute('tabindex') }; });
    await p.locator('#save').screenshot({ path: `${CAP}/save/${w}-refused-1.png` });
    // refused again via Réessayer
    await p.click('[data-f=retry]'); await p.waitForTimeout(500); r.fail2 = await p.evaluate(snap);
    r.fail2Anim = await p.evaluate(() => { const n = document.querySelector('[data-motion=save-failure]'); const cs = getComputedStyle(n); return { animationName: cs.animationName, dur: cs.animationDuration, attempt: n.dataset.attempt }; });
    await p.locator('#save').screenshot({ path: `${CAP}/save/${w}-refused-2.png` });
    // success after refusal
    await mode('fast'); await p.click('[data-f=retry]'); await p.waitForTimeout(500); r.successAfterRefusal = await p.evaluate(snap);
    await p.locator('#save').screenshot({ path: `${CAP}/save/${w}-success-after-refusal.png` });
    r.contrast = await p.evaluate(() => { const s = getComputedStyle(document.querySelector('[data-motion=save-status]')); return s.color + ' on ' + getComputedStyle(document.querySelector('#save')).backgroundColor; });
    await c.close();
  }
  fs.writeFileSync(`${CAP}/save/save-results.json`, JSON.stringify(R, null, 1)); L.flushSink('s6'); await b.close();
})();
