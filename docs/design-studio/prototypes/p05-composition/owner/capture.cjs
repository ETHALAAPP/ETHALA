// P05 owner captures. From the repo root:
//   NODE_PATH=$(npm root -g) node docs/design-studio/prototypes/p05-composition/owner/capture.cjs [filter]
// Chromium, DPR 1, over file://. Before each shot: fonts ready, the page scrolled in steps, every image decoded, then 300 ms.
// Reports console errors and horizontal overflow (scrollWidth > viewport) for every shot.
const { chromium } = require("playwright");
const path = require("path");
const fs = require("fs");

const dir = __dirname;
const out = path.join(dir, "captures");
fs.mkdirSync(out, { recursive: true });

const iso = (d) => d.toISOString().slice(0, 10);
const day = (n) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return iso(d); };
const REVIEW = `?sitter=amina-b&care=boarding&zone=alger&pet=rex&from=${day(40)}&to=${day(44)}&step=4`;
const REQUEST = "?sitter=amina-b&care=boarding&zone=alger&pet=rex";

const click = (sel) => async (p) => { await p.click(sel); await p.waitForTimeout(350); };
const seq = (...fns) => async (p) => { for (const f of fns) await f(p); };
const wait = (ms) => async (p) => p.waitForTimeout(ms);
const key = (k) => async (p) => { await p.keyboard.press(k); await p.waitForTimeout(250); };
const states = (sel) => seq(click("#states-toggle"), click(sel), click("#states-toggle"));
const nav = async (p, fn) => { await Promise.all([p.waitForNavigation({ waitUntil: "load" }), fn()]); await settle(p); };
const settle = async (tab) => {
  await tab.evaluate(async () => {
    await document.fonts.ready;
    const h = document.documentElement.scrollHeight;
    const keep = window.scrollY;
    for (let y = 0; y < h; y += 300) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 25)); }
    window.scrollTo(0, keep);
    await Promise.all([...document.images].map((i) => i.decode().catch(() => {})));
  });
  await tab.waitForTimeout(300);
};

const shots = [
  // Explorer (discovery)
  ["discovery-1440-fr", "discovery", "", 1440, 900],
  ["discovery-390-fr", "discovery", "", 390, 844],
  ["discovery-1440-ar", "discovery", "?lang=ar", 1440, 900],
  ["discovery-390-ar", "discovery", "?lang=ar", 390, 844],
  ["discovery-320-fr", "discovery", "", 320, 640],
  ["discovery-1440-fr-cluster", "discovery", "", 1440, 900, { action: seq(click('.zoom [data-zoom="out"]'), click('.cart.is-cluster')) }],
  ["discovery-1440-ar-cluster", "discovery", "?lang=ar", 1440, 900, { action: seq(click('.zoom [data-zoom="out"]'), click('.cart.is-cluster')) }],
  ["discovery-1440-fr-area", "discovery", "", 1440, 900, { action: seq(click('.zoom [data-zoom="in"]'), click('.zoom [data-zoom="in"]'), click("#area-btn")) }],
  ["discovery-1440-fr-hover", "discovery", "", 1440, 900, { action: async (p) => { await p.hover('.row[data-id="karim-b"]'); await p.waitForTimeout(250); } }],
  ["discovery-1440-fr-food-unknown", "discovery", "", 1440, 900, { action: seq(states("#st-food"), click('.cart[data-id="nadia-l"]')) }],
  ["discovery-1440-fr-filters", "discovery", "", 1440, 900, { action: click('.chip[data-open="g-care"]') }],
  ["discovery-390-fr-filters", "discovery", "", 390, 844, { action: click('.chip[data-open="g-care"]') }],
  ["discovery-390-fr-map", "discovery", "", 390, 844, { action: seq(click('.row[data-id="nadia-l"] .name button'), click('[data-view="map"]')) }],
  ["discovery-390-ar-map", "discovery", "?lang=ar", 390, 844, { action: click('[data-view="map"]') }],
  ["discovery-320-fr-map", "discovery", "", 320, 640, { action: click('[data-view="map"]') }],
  ["discovery-390-ar-map-open", "discovery", "?lang=ar", 390, 844, { action: seq(click('[data-view="map"]'), click('.cart.is-cluster')) }],
  ["discovery-1440-fr-mapfail", "discovery", "", 1440, 900, { action: seq(click("#states-toggle"), click("#st-mapfail"), click("#states-toggle")) }],
  // Round trip: select Nadia, open a profile, come back — selection and scroll restored.
  ["discovery-1440-fr-restored", "discovery", "", 1440, 900, { action: async (p) => {
    await click('.row[data-id="nadia-l"] .name button')(p);
    await nav(p, () => p.click('.row[data-id="nadia-l"] a.link'));
    await nav(p, () => p.click(".stub a"));
  } }],
  // Profil public
  ["profile-1440-fr", "profile", "?id=amina-b&care=boarding", 1440, 900],
  ["profile-1440-fr-full", "profile", "?id=amina-b&care=boarding", 1440, 900, { full: true }],
  ["profile-390-fr", "profile", "?id=amina-b&care=boarding", 390, 844],
  ["profile-390-fr-full", "profile", "?id=amina-b&care=boarding", 390, 844, { full: true }],
  ["profile-1440-ar", "profile", "?id=amina-b&care=boarding&lang=ar", 1440, 900],
  ["profile-390-ar", "profile", "?id=amina-b&care=boarding&lang=ar", 390, 844],
  ["profile-320-fr", "profile", "?id=amina-b&care=walk", 320, 640],
  ["profile-1440-fr-scrolled", "profile", "?id=amina-b&care=walk", 1440, 900, { action: async (p) => { await p.evaluate(() => window.scrollTo(0, 1100)); await p.waitForTimeout(300); } }],
  // Demande (wizard)
  ["request-1440-fr", "request", REQUEST, 1440, 900],
  ["request-390-fr", "request", REQUEST, 390, 844],
  ["request-1440-ar", "request", REQUEST + "&lang=ar", 1440, 900],
  ["request-390-ar", "request", REQUEST + "&lang=ar", 390, 844],
  ["request-320-fr", "request", REQUEST + "&step=2", 320, 640],
  ["request-1440-fr-draft", "request", REQUEST + "&demo=draft", 1440, 900],
  ["request-1440-fr-error", "request", REQUEST + "&demo=draft", 1440, 900, { action: click("#next") }],
  ["request-390-fr-error", "request", REQUEST + "&demo=draft", 390, 844, { action: click("#next") }],
  ["request-1440-ar-error", "request", REQUEST + "&demo=draft&lang=ar", 1440, 900, { action: click("#next") }],
  ["request-390-fr-keyboard", "request", REQUEST + "&demo=draft", 390, 844, { action: seq(states("#st-kb"), click("#to")) }],
  ["request-1440-fr-leave", "request", REQUEST + "&step=2", 1440, 900, { action: click("#quit") }],
  ["request-390-fr-leave", "request", REQUEST, 390, 844, { action: click("#back") }],
  ["request-1440-fr-review", "request", REVIEW, 1440, 900, { full: true }],
  ["request-390-fr-review", "request", REVIEW, 390, 844, { full: true }],
  ["request-1440-ar-review", "request", REVIEW + "&lang=ar", 1440, 900, { full: true }],
  ["request-1440-fr-sent", "request", REVIEW, 1440, 900, { action: seq(click("#next"), wait(300)) }],
  ["request-390-fr-sent", "request", REVIEW, 390, 844, { full: true, action: seq(click("#next"), wait(300)) }],
];

(async () => {
  const filter = process.argv[2] || "";
  const browser = await chromium.launch();
  for (const [name, page, query, width, height, opts = {}] of shots) {
    if (filter && !name.includes(filter)) continue;
    // The browser locale drives native controls (the date inputs): French or Algerian Arabic, as the page language.
    const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, locale: query.includes("lang=ar") ? "ar-DZ" : "fr-FR" });
    const tab = await context.newPage();
    const errors = [];
    tab.on("console", (m) => { if (m.type() === "error" || m.type() === "warning") errors.push(m.text()); });
    tab.on("pageerror", (e) => errors.push(String(e)));
    await tab.goto("file://" + path.join(dir, page + ".html") + query, { waitUntil: "load" });
    await settle(tab);
    if (opts.action) { await opts.action(tab); await tab.waitForTimeout(300); }
    const overflow = await tab.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    await tab.screenshot({ path: path.join(out, name + ".png"), fullPage: !!opts.full });
    await context.close();
    console.log(name.padEnd(30), overflow > 0 ? "OVERFLOW " + overflow + "px" : "ok", errors.length ? "| " + errors.join(" | ") : "");
  }
  await browser.close();
})();
