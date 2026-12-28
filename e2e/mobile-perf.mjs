/* ---------------------------------------------------------------------------
   HOW IT MOVES ON A PHONE — frames measured in Chrome for Android.

   Not a desktop browser drawn small: the real one, on a device or an emulator,
   reached through the DevTools Protocol. A finger is real touch input, given
   at 120 Hz. What is counted is what reached the SCREEN: the compositor's own
   report of each frame (« PipelineReporter »: presented, or dropped), read
   from a trace, beside the time the page's script, styles and layout took.
   A frame the page's script never saw is counted too.

     adb forward tcp:9222 localabstract:chrome_devtools_remote
     adb reverse tcp:4173 tcp:4173
     node e2e/mobile-perf.mjs --url=http://127.0.0.1:4173 [--only=stack,sheet]
                              [--runs=3] [--out=file.json] [--shots=folder]
                              [--trace=file.json: the last run, as recorded]
                              [--gaps: when each long wait was]
                              [--held-back: even if the screen is slow itself]
                              [--apart: in a context of its own]

   What the measured address keeps is emptied first. An address that is not
   this computer may hold somebody's own work: it is always opened apart, in a
   context that shares nothing with their tabs.

   Nothing else may run on the computer meanwhile: an emulator shares it.
   MuMu draws 5 frames a second while its window is idle, and shows every other
   frame while it is minimised (the page's own clock still says 60): a bare
   square is dragged first, and the run stops if the SCREEN does not show it at
   its full rate, rather than print numbers that say nothing.
   This says nothing of Safari: `?diagnostic=1` measures on the iPhone itself.
   Without a phone, and with as many pet-sitters as wanted: `bench/run.mjs`. It
   reads its recordings with the same code, and is no phone.
   ------------------------------------------------------------------------ */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { fingerOf, middle, read as readTrace, record } from "./bench/trace.mjs";
import { ACCOUNT, isoIn, publishedSitter, seedState } from "./lib.mjs";

const { chromium } = createRequire(import.meta.url)("playwright");
const arg = (name, or) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? or;
const BASE = arg("url", "http://127.0.0.1:4173");
const only = arg("only")?.split(",");
const RUNS = Number(arg("runs", 3));
const shots = arg("shots");
/* `--variants=file.json` ({ "name": "css" }): the same page with one thing
   taken away, in turn, to find what costs. */
const variants = arg("variants") ? JSON.parse(readFileSync(arg("variants"), "utf8")) : null;

/* ------------------------------------------------------------- fixtures */
const species = ["dog", "cat", "bird", "rabbit", "parrot", "hamster"];
const pets = ["Rex", "Mimi", "Kiwi", "Noisette", "Coco", "Pépite"].map((name, i) => ({
  id: `pet-${i}`, name, species: species[i], age: "3 ans", sex: "male", notes: "Aime jouer avec sa balle, calme avec les enfants.", details: {},
}));
const request = (n) => ({
  id: `req-${n}`, status: "pending", sitterId: "amina-b", ownerName: "Lina K.", pet: pets[0], careType: "boarding", communeCode: "hydra",
  createdAt: "2026-01-02T10:00:00.000Z", respondedAt: null, dates: { start: isoIn(4 + n), end: isoIn(6 + n) }, displayedRate: { amount: 900, careType: "boarding" },
});
const owner = seedState({
  account: ACCOUNT, capabilities: { owner: true, sitter: true }, activeWorkspace: "owner", pets, sitter: publishedSitter(), requests: [1, 2, 3, 4, 5].map(request),
});
const empty = seedState({ account: ACCOUNT, capabilities: { owner: true, sitter: false }, activeWorkspace: "owner", pets: [] });

/* --------------------------------------------------------------- the phone */
const browser = await chromium.connectOverCDP(arg("cdp", "http://127.0.0.1:9222"));
const root = await browser.newBrowserCDPSession();
/* A tab of its own, and in front: behind another nothing is drawn, and nothing
   answers. Chrome on Android sometimes refuses one over CDP, or opens it out
   of sight (after it was restarted in the background): Android itself can. */
const byAndroid = async () => {
  const { execFileSync } = await import("node:child_process");
  const mark = `${BASE}/robots.txt?perf=${process.pid}`;
  execFileSync("adb", ["-s", arg("device", "127.0.0.1:16384"), "shell", "am", "start", "-a", "android.intent.action.VIEW", "-d", mark, "--es", "com.android.browser.application_id", `perf.${process.pid}`, "com.android.chrome"], { stdio: "ignore" });
  for (let tries = 0; tries < 40; tries++) {
    const mine = browser.contexts()[0].pages().find((tab) => tab.url() === mark);
    if (mine) return mine;
    await new Promise((ok) => setTimeout(ok, 150));
  }
  throw new Error("Chrome would not open a tab.");
};
const apart = process.argv.includes("--apart") || !["127.0.0.1", "localhost"].includes(new URL(BASE).hostname);
const page = apart ? await (await browser.newContext({ viewport: null })).newPage() : await browser.contexts()[0].newPage().then(async (tab) => {
  await tab.bringToFront().catch(() => {});
  if (await tab.evaluate(() => document.visibilityState) === "visible") return tab;
  await tab.close();
  return byAndroid();
}, byAndroid);
page.setDefaultTimeout(8000);
const cdp = await page.context().newCDPSession(page);
const wait = (ms) => page.waitForTimeout(ms);

const finger = fingerOf(cdp);
/* The neighbouring pages are kept drawn beside the screen: the one in view. */
const inView = async (selector) => {
  for (let tries = 0; tries < 30; tries++) {
    for (const one of await page.locator(selector).all()) {
      const box = await one.boundingBox();
      if (box && box.x >= 0 && box.x + box.width <= 2 * W + 60 && box.y >= 0) return one;
    }
    await wait(100);
  }
  throw new Error(`nothing in view for ${selector}`);
};
const tap = async (locator) => {
  const box = await locator.boundingBox();
  await finger([[0, box.x + box.width / 2, box.y + box.height / 2], [48, box.x + box.width / 2, box.y + box.height / 2]]);
};

let tier = "";
async function visit(state, path, ready) {
  await page.goto(BASE + "/robots.txt");
  await page.evaluate(([value]) => {
    localStorage.clear();
    sessionStorage.clear();
    localStorage.setItem("nidz.lang", "fr");
    if (value) localStorage.setItem("nidz.demo", value);
  }, [state && JSON.stringify(state)]);
  await page.goto(BASE + path);
  await page.locator(ready).first().waitFor();
  /* What is laid out and fetched after the first screen is not what is measured. */
  await page.waitForFunction(() => document.documentElement.hasAttribute("data-settled"), null, { timeout: 8000 }).catch(() => {});
  await wait(1600);
  /* What the application took this device for: with « low » it plays less, and
     two builds are only compared if they took it for the same. */
  tier = await page.evaluate(() => document.documentElement.dataset.performance ?? "full");
}

/* ------------------------------------------------------------ what happened */
const traced = (run) => record(root, page, run, { categories: arg("categories")?.split(","), keep: arg("trace") });
const read = (events) => readTrace(events, { gaps: process.argv.includes("--gaps") });

/* ----------------------------------------------------------- what is done */
const W = 180;
const stackReady = ".sitter-list [data-current]";
const scenarios = {
  /* The device's own ceiling: one square on an empty page. Nothing in the
     application can be smoother than this here. */
  "ceiling": {
    open: async () => {
      await page.goto(BASE + "/robots.txt");
      await page.evaluate(() => {
        document.head.innerHTML = '<meta name="viewport" content="width=device-width">';
        document.body.innerHTML = '<div style="position:fixed;left:80px;top:200px;width:200px;height:200px;background:teal;will-change:transform"></div>';
        document.body.style.touchAction = document.documentElement.style.touchAction = "none";
        document.body.style.height = "100vh";
        const el = document.body.firstChild;
        let y = 0, asked = 0;
        addEventListener("pointerdown", (e) => { y = e.clientY; });
        addEventListener("pointermove", (e) => { const to = e.clientY - y; if (!asked) asked = requestAnimationFrame(() => { asked = 0; el.style.transform = `translate3d(0,${to}px,0)`; }); });
      });
      await wait(500);
    },
    run: () => finger([[0, W, 420], [500, W, 330], [900, W, 420], [1300, W, 260], [1700, W, 420]]), rest: 300,
  },
  /* Slow, back, further, back: the finger never lifts. */
  "stack-follow": { open: () => visit(owner, "/", stackReady), run: () => finger([[0, W, 420], [500, W, 330], [900, W, 420], [1300, W, 260], [1700, W, 420]]), rest: 700 },
  "stack-flick": {
    open: () => visit(owner, "/", stackReady),
    run: async () => { for (const [a, b] of [[420, 330], [420, 330], [300, 390], [420, 330], [300, 390]]) { await finger([[0, W, a], [90, W, b]]); await wait(120); } }, rest: 700,
  },
  "explore-flick": {
    open: () => visit(owner, "/?view=explore", stackReady),
    run: async () => { for (const [a, b] of [[420, 330], [420, 330], [420, 330], [300, 390]]) { await finger([[0, W, a], [90, W, b]]); await wait(160); } }, rest: 700,
  },
  "deck-follow": { open: () => visit(owner, "/?view=explore", ".deck-pane[data-beside]"), run: () => finger([[0, 300, 200], [500, 140, 200], [900, 300, 200], [1300, 100, 200], [1700, 290, 200]]), rest: 600 },
  "deck-flick": {
    open: () => visit(owner, "/?view=explore", ".deck-pane[data-beside]"),
    run: async () => { await finger([[0, 300, 200], [110, 150, 200]]); await wait(700); await finger([[0, 60, 200], [110, 210, 200]]); }, rest: 700,
  },
  "filters": {
    open: () => visit(owner, "/?view=explore", stackReady),
    run: async () => { await tap(page.locator("[data-filters-trigger]").filter({ visible: true }).first()); await wait(800); await page.keyboard.press("Escape"); }, rest: 600,
  },
  "add-animal": {
    open: async () => { await visit(empty, "/", ".animal-hero"); await page.evaluate(() => scrollTo(0, 1e4)); await wait(300); },
    run: async () => { await tap(page.locator(".animal-hero a[href*='panel=add']")); await wait(800); await page.keyboard.press("Escape"); }, rest: 700,
  },
  "animal-sheet": {
    open: () => visit(owner, "/", stackReady),
    run: async () => { await tap(page.locator("[data-current] .sitter-actions button").first()); await wait(800); await page.keyboard.press("Escape"); }, rest: 600,
  },
  "profile": {
    open: () => visit(owner, "/?view=explore", stackReady),
    run: async () => { await tap(await inView("[data-current] .sitter-actions a")); await wait(900); await page.evaluate(() => history.back()); }, rest: 900,
  },
  "welcome-footer": {
    open: () => visit(null, "/welcome", ".welcome-footer-bar"),
    run: async () => {
      const bar = await page.locator(".welcome-footer-bar").boundingBox();
      const y = bar.y + bar.height / 2;
      await finger([[0, W, y], [450, W, y - 180], [800, W, y - 60], [1000, W, y - 220]]);
      await wait(700);
      const up = await page.locator(".welcome-footer-bar").boundingBox();
      await finger([[0, W, up.y + 20], [160, W, up.y + 170]]);
    }, rest: 700,
  },
  "scroll": { open: () => visit(owner, "/sitters/amina-b", "[data-profile-id]"), run: async () => { for (const [a, b] of [[440, 160], [440, 160], [160, 440]]) { await finger([[0, W, a], [180, W, b]]); await wait(350); } }, rest: 500 },
};

/* ------------------------------------------------------------------- go */
await page.goto(BASE + "/robots.txt");
const rate = async () => Promise.race([new Promise((ok) => setTimeout(ok, 6000, 0)), page.evaluate(() => new Promise((ok) => { let n = 0; const from = performance.now(); const f = (t) => { n++; t - from < 500 ? requestAnimationFrame(f) : ok(n * 2); }; requestAnimationFrame(f); }))]);
/* A tab just opened draws slowly for a moment. */
await wait(600);
const idle = Math.max(await rate(), await rate(), await rate());
if (idle < 50) { console.error(`The screen is drawn ${idle} times a second: wake the emulator's window first.`); await page.close(); process.exit(2); }

/* What is measured is the build being served, not one a service worker kept. */
const build = await (async () => {
  /* No service worker here: the build comes from the server, always. (Taken
     away while it was still installing, it brought Chrome itself down.) */
  await cdp.send("Storage.clearDataForOrigin", { origin: new URL(BASE).origin, storageTypes: "service_workers,cache_storage" });
  await page.addInitScript(() => { if (navigator.serviceWorker) navigator.serviceWorker.register = () => new Promise(() => {}); });
  await page.goto(BASE + "/welcome");
  await wait(1500);
  const runs = await page.evaluate(() => [...document.querySelectorAll("script[src]")].map((s) => s.src).find((src) => /assets\/index-/.test(src)));
  const served = (await (await fetch(BASE + "/index.html")).text()).match(/assets\/index-[\w-]+\.js/)?.[0];
  if (served && !runs?.endsWith(served)) { console.error(`The browser runs ${runs}, the server has ${served}.`); process.exit(2); }
  return served;
})();
console.log(`${BASE}  ${build}  (screen: ${idle} frames a second at rest)`);

/* What the screen shows of a bare square, before anything is said of the app.
   A phone at 120 shows 8 ms, one at 60 shows 17: over that it is held back. */
await scenarios.ceiling.open();
const bare = read(await traced(async () => { await scenarios.ceiling.run(); await wait(300); }));
console.log(`a bare square: p50 ${bare.p50.toFixed(1)}  p95 ${bare.p95.toFixed(1)}  >25ms ${bare.late}`);
if (!bare.frames || bare.p50 > 22) {
  console.error("The screen itself is held back: bring the emulator's window back (not minimised) and leave the computer alone.");
  /* `--held-back`: measured all the same, to be compared only with another
     build taken at the same pace, one after the other. */
  if (!process.argv.includes("--held-back") || !bare.frames) {
    await page.close();
    process.exit(2);
  }
}

const results = {};
for (const [name, { open, run, rest }] of Object.entries(scenarios)) {
  if (only && !only.some((o) => name.startsWith(o))) continue;
  const dress = (css) => page.evaluate((text) => {
    const style = document.getElementById("perf-variant") ?? document.head.appendChild(Object.assign(document.createElement("style"), { id: "perf-variant" }));
    style.textContent = text;
  }, css);
  try {
    /* One page for every run: each scenario ends where it began. */
    await open();
    const kinds = Object.entries(variants ?? { "": "" });
    const taken = kinds.map(() => []);
    for (let i = 0; i < RUNS; i++) for (const [k, [, css]] of kinds.entries()) {
      if (variants) { await dress(css); await wait(250); }
      taken[k].push(read(await traced(async () => { await run(); await wait(rest); })));
      if (shots && !i && !k) { mkdirSync(shots, { recursive: true }); await page.screenshot({ path: join(shots, `${name}.png`) }); }
    }
    for (const [k, [kind]] of kinds.entries()) report(kind ? `${name} [${kind}]` : name, taken[k]);
  } catch (error) {
    results[name] = { failed: String(error).split("\n")[0] };
    console.log(`${name.padEnd(14)} FAILED  ${results[name].failed}`);
  }
}
/** The middle run of each measure, kept and said. */
function report(name, runs) {
    results[name] = Object.fromEntries(Object.keys(runs[0]).map((key) => [key, Math.round(middle(runs.map((r) => r[key])) * 10) / 10]));
    const r = results[name];
    console.log(`${name.padEnd(variants ? 34 : 14)} ${tier.padEnd(4)} frames ${String(r.frames).padStart(4)}  p50 ${String(r.p50).padStart(5)}  p95 ${String(r.p95).padStart(5)}  worst ${String(r.worst).padStart(6)}  >25ms ${String(r.late).padStart(3)}  dropped ${String(r.dropped).padStart(3)} | style ${r.style}  layout ${r.layout}  paint ${r.paint}  composite ${r.composite}  script ${r.script}  longest task ${r.longest} | input p95 ${r.input95}`);
}
if (arg("out")) writeFileSync(arg("out"), JSON.stringify({ url: BASE, build, rate: idle, bare, runs: RUNS, results }, null, 2));
await page.close();
process.exit(0);
