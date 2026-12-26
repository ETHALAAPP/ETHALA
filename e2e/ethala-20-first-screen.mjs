/* ETHALA 2.0 — THE FIRST VISIT, ON THE BUILT APP (scripts/first-screen.ts).
   The page draws the welcome's title and picture before any code is here;
   the screen then takes their place. Checked: they are the same words, at the
   same place, so nothing moves; nothing of the cover stays; a person who has
   an account never sees it; the other files wait for the first screen.
   Builds the app into a temporary folder and serves it itself. */
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { build, preview } from "vite";
import { ACCOUNT, launch, seedState } from "./lib.mjs";

const out = mkdtempSync(join(tmpdir(), "ethala-first-"));
/* `ETHALA_DIST` serves a build that is already there. */
const given = process.env.ETHALA_DIST;
if (!given) await build({ logLevel: "error", build: { outDir: out, emptyOutDir: true } });
const server = await preview({ logLevel: "error", build: { outDir: given ?? out }, preview: { host: "127.0.0.1", port: 8097, strictPort: false } });
const base = server.resolvedUrls.local[0].replace(/\/$/, "").replace("localhost", "127.0.0.1");
const browser = await launch();
let checks = 0;
const ok = (value, name) => { assert.ok(value, name); checks++; console.log("PASS", name); };

const PLACES = ["h1", "h1 mark", ".entry-hero p", ".welcome-plaque", ".welcome-hero-people", ".welcome-logo img"];
/* Text in inline boxes and pictures: where each stands, to the half pixel. */
const measure = (page, scope) => page.evaluate(([root, places]) => places.map((q) => {
  const node = document.querySelector(`${root} ${q}`);
  if (!node) return null;
  const { x, y, width, height } = node.getBoundingClientRect();
  return { q, box: [x, y, width, height].map((n) => Math.round(n * 2) / 2), text: node.textContent };
}), [scope, PLACES]);

try {
  for (const [lang, width, height, scheme] of [["fr", 390, 844, "light"], ["ar", 390, 844, "dark"], ["en", 320, 640, "light"], ["fr", 768, 1024, "light"], ["ar", 1440, 900, "light"]]) {
    const context = await browser.newContext({ viewport: { width, height }, locale: `${lang}-DZ`, colorScheme: scheme, serviceWorkers: "block" });
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    /* The code is held back until the cover has been measured. */
    let release;
    const held = new Promise((done) => { release = done; });
    await page.route(/\/assets\/index-[^/]+\.js$/, async (route) => { await held; await route.continue(); });
    await page.goto(`${base}/`, { waitUntil: "commit" });
    await page.waitForSelector("#first-picture .welcome-hero-people");
    await page.waitForFunction(() => document.querySelector('head link[rel="stylesheet"][href*="/index-"]')?.sheet && document.fonts.status === "loaded" && [...document.querySelectorAll("#first-picture img")].every((i) => i.complete && i.naturalWidth) &&
      document.getAnimations().every((a) => a.animationName !== "screen-arrival"));
    /* The entrance is made once, by the cover, and nothing is pushed away. */
    await page.evaluate(() => {
      const start = document.startViewTransition?.bind(document);
      if (start) document.startViewTransition = (...args) => { window.__again = true; return start(...args); };
      document.addEventListener("animationstart", (e) => { if (e.animationName === "screen-arrival") window.__again = true; }, true); });
    const cover = await measure(page, "#first-picture");
    const shell = await page.evaluate(() => {
      const c = document.getElementById("first-picture");
      return { lang: document.documentElement.lang, dir: document.documentElement.dir, hidden: c.getAttribute("aria-hidden"), inert: c.inert, controls: c.querySelectorAll("a, button, input").length };
    });
    release();
    await page.waitForSelector("#root .welcome-hero-people");
    await page.waitForFunction(() => !document.getElementById("first-picture"));
    await page.waitForFunction(() => document.querySelector("#root .welcome-hero-people").complete && document.querySelector("#root .welcome-plaque").complete);
    const real = await measure(page, "#root");
    const at = `${lang} ${width} ${scheme}`;
    assert.deepEqual(cover, real);
    ok(cover.every(Boolean), `${at}: the picture and the words stand exactly where the screen puts them`);
    ok(shell.lang === lang && shell.dir === (lang === "ar" ? "rtl" : "ltr"), `${at}: the visitor's language and direction from the start`);
    ok(shell.hidden === "true" && shell.inert && shell.controls === 0, `${at}: a picture only, no control that does not work yet`);
    ok(!(await page.evaluate(() => window.__again)), `${at}: the entrance is not played a second time`);
    ok(new URL(page.url()).pathname === "/welcome" && errors.length === 0, `${at}: the welcome opens, without an error`);
    await context.close();
  }

  /* Someone who has an account goes straight to their screen. */
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: "fr-FR", serviceWorkers: "block" });
  await context.addInitScript((state) => localStorage.setItem("nidz.demo", state), JSON.stringify(seedState({ activeWorkspace: "owner", account: ACCOUNT, capabilities: { owner: true, sitter: false } })));
  const page = await context.newPage();
  await page.addInitScript(() => {
    window.__seen = [];
    new MutationObserver(() => {
      if (document.getElementById("first-picture")) window.__seen.push("cover");
      if (document.querySelector('[role="status"][aria-busy], .animate-pulse')) window.__seen.push("placeholder");
    }).observe(document, { childList: true, subtree: true });
  });
  await page.goto(`${base}/`);
  await page.waitForSelector(".workspace-tabs");
  ok((await page.evaluate(() => window.__seen)).length === 0, "an account: neither the cover nor a placeholder before its screen");

  /* What nobody asked for waits until the screen is complete. */
  await page.waitForFunction(() => document.documentElement.dataset.settled !== undefined);
  const order = await page.evaluate(() => {
    const files = performance.getEntriesByType("resource");
    const at = (name) => files.find((f) => f.name.includes(`/assets/${name}-`))?.startTime ?? null;
    return { screen: at("Index"), art: files.find((f) => f.name.includes("animals-group"))?.responseEnd ?? null, other: at("Settings") };
  });
  ok(order.screen !== null && (order.other === null || order.other > order.art), "the other screens are fetched after the first one and its picture");
  await context.close();
} finally {
  await browser.close();
  await server.close();
  rmSync(out, { recursive: true, force: true });
}
console.log(`${checks} checks passed`);
