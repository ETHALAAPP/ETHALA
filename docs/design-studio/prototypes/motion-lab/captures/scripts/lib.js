const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = '/home/user/ETHALA/docs/design-studio/prototypes/motion-lab';
const CAP = ROOT + '/captures';
const URL = 'file://' + ROOT + '/index.html';
for (const d of ['video','filmstrip','perf','reduced','selection','sheet','save','rail','tabs','page','loading','overflow']) fs.mkdirSync(`${CAP}/${d}`, { recursive: true });
const SINK = { console: [], failed: [] };
async function ctx(browser, opts = {}) {
  const { w = 1440, h = 900, video, reduced, label = 'run' } = opts;
  const c = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, locale: opts.locale || 'fr-FR',
    reducedMotion: reduced ? 'reduce' : 'no-preference',
    ...(video ? { recordVideo: { dir: video, size: { width: Math.min(w, 1440), height: Math.min(h, 900) } } } : {}) });
  return c;
}
function watch(page, label) {
  page.on('console', m => { if (['error', 'warning'].includes(m.type())) SINK.console.push({ label, type: m.type(), text: m.text() }); });
  page.on('pageerror', e => SINK.console.push({ label, type: 'pageerror', text: String(e) }));
  page.on('requestfailed', r => SINK.failed.push({ label, url: r.url(), err: r.failure() && r.failure().errorText }));
  page.on('response', r => { if (r.status() >= 400) SINK.failed.push({ label, url: r.url(), status: r.status() }); });
}
async function open(page, q = '') {
  await page.goto(URL + q);
  await page.waitForSelector('html[data-motion-ready="true"]');
}
async function settle(page) {
  await page.evaluate(async () => { await document.fonts.ready; await Promise.all([...document.images].map(i => Promise.race([i.decode().catch(() => {}), new Promise(r => setTimeout(r, 1500))]))); });
}
function flushSink(name) { fs.writeFileSync(`${CAP}/${name}-console.json`, JSON.stringify(SINK, null, 1)); }
module.exports = { chromium, fs, path, CAP, URL, ctx, watch, open, settle, SINK, flushSink };
