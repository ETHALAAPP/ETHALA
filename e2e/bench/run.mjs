/* ---------------------------------------------------------------------------
   THE SAME GESTURES, WITH 8, 100 AND 500 PET-SITTERS.

   A desktop browser made to look like a phone (390 × 844, touch, the processor
   slowed down four times, no graphics card): it is good for comparing two
   builds and for finding what grows with the number of cards. It is NOT a
   phone: nothing here says how many frames an Android or an iPhone shows. For
   Android, `../mobile-perf.mjs`; for an iPhone, `?diagnostic=1`.

     node e2e/bench/build.mjs --out=/tmp/new          (and the other build)
     node e2e/bench/run.mjs --builds=old:/tmp/old,new:/tmp/new --out=/tmp/out.json
        [--sizes=8,100,500] [--runs=3] [--only=profile,filters] [--throttle=4]
        [--counts: renders, elements and resources instead of times]
        [--keep=folder: every recording]   [--verify: is the instrument right?]
        [--functions: in the recordings kept, what ran (--named builds); slower]
        [--invalidations: …and why elements were styled again; slower too]
        [--computer: 1440 × 900 with a mouse, on its own: never with a phone's]

   Builds take turns, run after run, so that whatever slows the computer down
   slows both. Every run has a browser context of its own, with nothing kept
   from the one before. What the application does after a movement is in the
   recording too: each lasts until long after it.
   ------------------------------------------------------------------------ */
import { mkdirSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { extname, join, normalize } from "node:path";
import { ACCOUNT, isoIn, mockMapTiles, publishedSitter, seedState } from "../lib.mjs";
import { fingerOf, middle, read, record } from "./trace.mjs";

const { chromium } = createRequire(import.meta.url)("playwright");
const arg = (name, or) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? or;
const has = (name) => process.argv.includes(`--${name}`);
const SIZES = arg("sizes", "8,100,500").split(",").map(Number), RUNS = Number(arg("runs", 3)), THROTTLE = Number(arg("throttle", 4));
const only = arg("only")?.split(","), keep = arg("keep"), counts = has("counts");
/* A computer has no pages side by side and nothing to throw: the parts that
   need a finger are a phone's. */
const COMPUTER = has("computer"), PHONE_ONLY = ["drag", "flick", "throw", "again-2", "close-swipe", "map-open", "map-list", "map-again"];
const [WIDTH, HEIGHT, DPR] = COMPUTER ? [1440, 900, 1] : [390, 844, 2], X = WIDTH / 2;
if (keep) mkdirSync(keep, { recursive: true });

/* ------------------------------------------------------------ the builds */
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".webp": "image/webp", ".png": "image/png", ".svg": "image/svg+xml", ".json": "application/json", ".woff2": "font/woff2", ".txt": "text/plain" };
async function serve(dir) {
  const files = new Map();
  const file = async (path) => { if (!files.has(path)) files.set(path, await readFile(join(dir, path)).catch(() => null)); return files.get(path); };
  const server = createServer(async (request, answer) => {
    const path = normalize(decodeURIComponent(new URL(request.url, "http://x").pathname));
    const body = extname(path) ? await file(path) : await file("index.html");
    answer.writeHead(body ? 200 : 404, { "content-type": TYPES[extname(path) || ".html"] ?? "application/octet-stream", "cache-control": "no-store" });
    answer.end(body ?? "");
  });
  await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
  return { base: `http://127.0.0.1:${server.address().port}`, close: () => server.close() };
}
const builds = await Promise.all(arg("builds", "new:dist-bench").split(",").map(async (one) => {
  const [name, dir] = one.split(/:(.*)/);
  return { name, ...await serve(dir) };
}));

/* ------------------------------------------------------------ who opens it */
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

/* ------------------------------------------------------------- the screen */
const browser = await chromium.launch({ args: ["--enable-unsafe-swiftshader"] });
const root = await browser.newBrowserCDPSession();
const HERE = COMPUTER ? "main" : ".deck-pane:not([data-beside])";
const FRONT = `${HERE} .sitter-list > [data-current]`;

/* Counted, in a run of its own: it is not free. */
const counting = () => {
  const said = (window.__counted = { commits: 0, renders: 0 });
  const walk = (fiber) => {
    if ([0, 1, 11, 14, 15].includes(fiber.tag) && (fiber.flags & 1)) said.renders++;
    if (fiber.child && (fiber.alternate === null || fiber.child !== fiber.alternate.child))
      for (let c = fiber.child; c; c = c.sibling) if (c.alternate === null || c !== c.alternate) walk(c);
  };
  window.__REACT_DEVTOOLS_GLOBAL_HOOK__ = { renderers: new Map(), supportsFiber: true, inject: () => 1, onCommitFiberUnmount() {}, onPostCommitFiberRoot() {}, onCommitFiberRoot(_, tree) { said.commits++; walk(tree.current); } };
  const context = HTMLCanvasElement.prototype.getContext;
  window.__drawings = 0;
  HTMLCanvasElement.prototype.getContext = function (kind, ...more) { if (/webgl/.test(kind) && !this.__counted) { this.__counted = true; window.__drawings++; } return context.call(this, kind, ...more); };
};

async function visit(build, size, path) {
  const context = await browser.newContext({ viewport: { width: WIDTH, height: HEIGHT }, deviceScaleFactor: DPR, hasTouch: !COMPUTER, isMobile: !COMPUTER, serviceWorkers: "block", locale: "fr-FR", reducedMotion: "no-preference" });
  await mockMapTiles(context);
  if (counts) await context.addInitScript(counting);
  await context.addInitScript(([state, sitters]) => {
    globalThis.__ETHALA_BENCH__ = { sitters };
    if (!sessionStorage.getItem("bench")) {
      sessionStorage.setItem("bench", "1");
      localStorage.setItem("nidz.lang", "fr");
      localStorage.setItem("nidz.demo", state);
    }
    /* When the front card is there to be pressed, as the page sees it. */
    const look = () => (document.querySelector(".sitter-list > [data-current]") ? requestAnimationFrame(() => performance.mark("bench:ready")) : requestAnimationFrame(look));
    requestAnimationFrame(look);
    /* Safari and Android slide the screen themselves, and say so: the way back
       by a gesture (`--` see « by a swipe »). */
    window.addEventListener("popstate", (event) => { if (window.__swiped) Object.defineProperty(event, "hasUAVisualTransition", { value: true }); }, true);
  }, [JSON.stringify(owner), size]);
  const page = await context.newPage();
  page.setDefaultTimeout(15000);
  const errors = [];
  page.on("pageerror", (error) => errors.push(String(error)));
  const cdp = await context.newCDPSession(page);
  const slow = (rate) => cdp.send("Emulation.setCPUThrottlingRate", { rate });
  const open = async () => {
    await page.goto(build.base + path);
    await page.locator(FRONT).waitFor({ state: "attached" });
    await page.waitForFunction(() => document.documentElement.hasAttribute("data-settled"), null, { timeout: 15000 });
  };
  const inView = async (selector) => {
    for (let tries = 0; tries < 60; tries++) {
      for (const one of await page.locator(selector).all()) {
        const box = await one.boundingBox();
        if (box && box.width && box.x >= 0 && box.x + box.width <= WIDTH && box.y >= 0 && box.y + box.height <= HEIGHT) return box;
      }
      await page.waitForTimeout(50);
    }
    throw new Error(`nothing in view for ${selector}`);
  };
  const finger = fingerOf(cdp);
  const press = ({ x, y, width, height }) => (COMPUTER ? page.mouse.click(x + width / 2, y + height / 2, { delay: 48 })
    : finger([[0, x + width / 2, y + height / 2], [48, x + width / 2, y + height / 2]]));
  return { build, size, context, page, cdp, slow, open, inView, finger, press, errors, wait: (ms) => page.waitForTimeout(ms), front: () => page.locator(FRONT).getAttribute("data-row-id") };
}

/* ------------------------------------------------------------ what is done
   Each page plays its parts in this order. `box` is found before the recording
   starts, so that looking for it is not in it. */
const still = (o) => o.page.waitForFunction(() => !document.documentElement.dataset.profileMotion);
const profile = `${HERE} [data-current] .sitter-actions a`;
const back = "header .expanding-button[data-icon-phone], header [data-icon-phone]";
const DISPLAY = (name) => `${HERE} [role=group] > button:has-text("${name}")`;
const pages = {
  opening: { path: "/?view=explore", cold: true, parts: {
    "explorer": { run: async (o) => { await o.open(); await o.wait(800); } },
    "drag": { run: (o) => o.finger([[0, X, 560], [500, X, 380], [900, X, 560], [1300, X, 300], [1700, X, 560]]), rest: 900 },
    "flick": { run: async (o) => { for (const [a, b] of [[560, 470], [560, 470], [560, 470], [420, 510]]) { await o.finger([[0, X, a], [90, X, b]]); await o.wait(260); } }, rest: 900 },
    "throw": { run: async (o) => { await o.finger([[0, X, 640], [64, X, 260]]); await o.wait(1500); await o.finger([[0, X, 260], [64, X, 640]]); await o.wait(1500); }, rest: 600 },
  } },
  profile: { path: "/?view=explore", parts: {
    "profile-open": { box: profile, run: (o, box) => o.press(box), rest: 2200 },
    "profile-close": { box: back, run: (o, box) => o.press(box), rest: 2200, still: true },
    "again": { box: profile, run: (o, box) => o.press(box), rest: 1500, unsaid: true },
    "close-browser": { run: (o) => o.page.evaluate(() => history.back()), rest: 2200, still: true },
    "again-2": { box: profile, run: (o, box) => o.press(box), rest: 1500, unsaid: true },
    "close-swipe": { run: (o) => o.page.evaluate(() => { window.__swiped = true; history.back(); }), rest: 2200, still: true },
    "close-early": { box: profile, run: async (o, box) => { await o.page.evaluate(() => { window.__swiped = false; }); await o.press(box); await o.page.waitForFunction(() => document.getAnimations().some((a) => a.effect?.pseudoElement?.startsWith("::view-transition") && a.currentTime > 60)); await o.page.evaluate(() => history.back()); }, rest: 2200, still: true },
  } },
  filters: { path: "/?view=explore", parts: {
    "filters-open": { box: "[data-filters-trigger]", run: (o, box) => o.press(box), rest: 1500 },
    "filters-close": { run: (o) => o.page.keyboard.press("Escape"), rest: 1200 },
  } },
  map: { path: "/?view=explore", parts: {
    "map-open": { box: DISPLAY("Carte"), run: (o, box) => o.press(box), rest: 3500 },
    "map-zoom": { run: async (o) => { for (const name of ["Zoomer", "Zoomer", "Zoomer", "Dézoomer", "Dézoomer", "Dézoomer"]) { await o.page.evaluate((said) => [...document.querySelectorAll(`[aria-label="${said}"]`)].find((el) => el.getClientRects().length).click(), name); await o.wait(700); } }, rest: 900 },
    "map-list": { box: DISPLAY("Liste"), run: (o, box) => o.press(box), rest: 1200 },
    "map-again": { box: DISPLAY("Carte"), run: (o, box) => o.press(box), rest: 1200 },
  } },
  animals: { path: "/", parts: {
    "sheet-open": { box: `${HERE} [data-current] .sitter-actions button`, run: (o, box) => o.press(box), rest: 1500 },
    "sheet-close": { run: (o) => o.page.keyboard.press("Escape"), rest: 1200 },
  } },
};

/* ------------------------------------------------------- is it right? */
async function verify() {
  const o = await visit(builds[0], 100, "/?view=explore");
  await o.open();
  await o.wait(1500);
  const busy = (ms) => o.page.evaluate((time) => new Promise((ok) => setTimeout(() => { const until = performance.now() + time; while (performance.now() < until); ok(); }, 50)), ms);
  const said = (name, ok, detail) => { console.log(`${ok ? "PASS" : "FAIL"}  ${name} — ${detail}`); if (!ok) process.exitCode = 1; };
  await o.slow(THROTTLE);
  const task = read(await record(root, o.page, async () => { await busy(120); await o.wait(200); }));
  said("a task of 120 ms is read as one", task.longest > 118 && task.longest < 145 && task.long === 1, `${task.longest.toFixed(1)} ms, ${task.long} long`);
  said("its blocking time is what goes past 50 ms", Math.abs(task.blocking - (task.longest - 50)) < 1, `${task.blocking.toFixed(1)} ms`);
  const loop = () => o.page.evaluate(() => { const from = performance.now(); let n = 0; for (let i = 0; i < 3e7; i++) n += i % 7; return performance.now() - from + n * 0; });
  const slowed = middle([await loop(), await loop(), await loop()]);
  await o.slow(1);
  const free = middle([await loop(), await loop(), await loop()]);
  said(`the processor is slowed ${THROTTLE} times`, slowed / free > THROTTLE * 0.7 && slowed / free < THROTTLE * 1.4, `${(slowed / free).toFixed(1)} times`);
  /* A square the compositor moves by itself, half a second at 60 a second. */
  const square = (held) => o.page.evaluate((freeze) => new Promise((ok) => {
    const el = document.body.appendChild(Object.assign(document.createElement("div"), { style: "position:fixed;left:80px;top:200px;width:80px;height:80px;background:teal;z-index:99" }));
    const part = el.animate({ transform: ["none", "translateY(300px)"] }, 500);
    if (freeze) setTimeout(() => { const until = performance.now() + 200; while (performance.now() < until); }, 150);
    part.onfinish = () => { el.remove(); ok(); };
  }), held);
  const moving = read(await record(root, o.page, () => square(false)));
  said("half a second of movement is about 30 frames", moving.frames >= 27 && moving.frames <= 40, `${moving.frames} shown, p95 ${moving.p95.toFixed(1)} ms`);
  const frozen = read(await record(root, o.page, () => square(true)));
  said("what the compositor moves is still shown while the page is frozen 200 ms", frozen.frames >= 22, `${frozen.frames} shown, longest task ${frozen.longest.toFixed(0)} ms`);
  const [mine, theirs, shown] = [await o.page.evaluate(() => document.querySelectorAll("*").length), (await o.cdp.send("DOM.getDocument", { depth: -1, pierce: false })).root, await o.page.evaluate(() => document.querySelector("main")?.textContent.match(/\d+ pet-sitters?/)?.[0])];
  const count = (node) => (node.nodeType === 1 ? 1 : 0) + (node.children ?? []).reduce((sum, child) => sum + count(child), 0);
  said("elements: the page and the browser count the same", Math.abs(mine - count(theirs)) <= 2, `${mine} and ${count(theirs)}`);
  said("there are as many pet-sitters as asked", /^100 /.test(shown ?? ""), shown);
  await o.context.close();
}

/* ------------------------------------------------------------------- go */
const wanted = (page) => !only || Object.keys(pages[page].parts).some((part) => only.some((o) => part.startsWith(o))) || only.includes(page);
const results = {};
const tell = (size, part, build, numbers) => { ((results[part] ??= {})[size] ??= {})[build] ??= []; results[part][size][build].push(numbers); };
/** What the page holds. */
const held = async (o) => {
  await o.cdp.send("HeapProfiler.collectGarbage");
  const { usedSize } = await o.cdp.send("Runtime.getHeapUsage");
  return { heapMb: usedSize / 1048576, ...await o.page.evaluate(() => ({
    elements: document.querySelectorAll("*").length,
    cards: document.querySelectorAll(".sitter-list > .sitter-result").length,
    canvases: document.querySelectorAll("canvas").length, webgl: window.__drawings ?? 0, animations: document.getAnimations().length,
  })) };
};

async function play(build, size, name) {
  const { path, cold, parts } = pages[name];
  const o = await visit(build, size, path);
  try {
    if (cold) {
      await o.page.goto(build.base + "/robots.txt");
      await o.slow(THROTTLE);
    } else {
      await o.open();
      await o.wait(1500);
      if (!counts) await o.slow(THROTTLE);
    }
    const came = await o.front().catch(() => null);
    for (const [part, { box, run, rest = 0, unsaid, still: settled }] of Object.entries(parts)) {
      if (COMPUTER && PHONE_ONLY.includes(part)) continue;
      const place = box && await o.inView(box);
      const act = async () => { await run(o, place); await o.wait(rest); if (settled) await still(o); };
      if (counts) {
        const before = await o.page.evaluate(() => ({ ...window.__counted }));
        await act();
        const after = await o.page.evaluate(() => ({ ...window.__counted }));
        const fresh = part === "explorer";
        if (!unsaid) tell(size, part, build.name, { commits: after.commits - (fresh ? 0 : before.commits ?? 0), renders: after.renders - (fresh ? 0 : before.renders ?? 0), ...await held(o) });
      } else if (unsaid) await act();
      else {
        const at = results[part]?.[size]?.[build.name]?.length ?? 0;
        const events = await record(root, o.page, act, { categories: [...has("functions") ? ["disabled-by-default-v8.cpu_profiler"] : [], ...has("invalidations") ? ["disabled-by-default-devtools.timeline.invalidationTracking", "disabled-by-default-blink.debug"] : []], keep: keep && join(keep, `${build.name}-${size}-${part}-${at}.json`) });
        const numbers = read(events);
        if (part === "explorer") {
          const ready = events.find((e) => e.name === "bench:ready"), from = events.find((e) => e.name === "perf:from");
          numbers.ready = (ready.ts - from.ts) / 1000;
        }
        numbers.elements = await o.page.evaluate(() => document.querySelectorAll("*").length);
        numbers.tier = await o.page.evaluate(() => document.documentElement.dataset.performance ?? "full");
        tell(size, part, build.name, numbers);
      }
      if (settled && (await o.front()) !== came) o.errors.push(`${part}: another card is in front`);
    }
  } finally {
    if (o.errors.length) console.log(`!! ${build.name} ${size} ${name}: ${o.errors.join(" | ")}`);
    await o.context.close();
  }
}

if (has("verify")) await verify();
else {
  /* Written after each turn: what was measured is not lost with what was not. */
  const write = () => arg("out") && writeFileSync(arg("out"), JSON.stringify({ screen: { on: COMPUTER ? "computer" : "phone", WIDTH, HEIGHT, DPR, THROTTLE, browser: browser.version(), graphics: "software" }, runs: RUNS, results }, null, 1));
  for (const name of Object.keys(pages).filter(wanted))
    for (let i = 0; i < (counts ? 1 : RUNS); i++) {
      for (const size of SIZES)
        for (const build of builds) await play(build, size, name).catch((error) => console.log(`!! ${build.name} ${size} ${name}: ${String(error).split("\n")[0]}`));
      write();
    }

  const COLUMNS = counts ? ["elements", "cards", "commits", "renders", "heapMb", "canvases", "webgl", "animations"]
    : ["ready", "latency", "begins", "done", "quiet", "longest", "blocking", "busy", "frames", "dropped", "lost", "p50", "p95", "worst", "late", "script", "style", "layout", "paint", "composite", "raster", "elements"];
  const round = (value) => (typeof value === "number" ? Math.round(value * 10) / 10 : value);
  for (const [part, sizes] of Object.entries(results)) {
    console.log(`\n${part}`);
    for (const [size, ofBuild] of Object.entries(sizes)) for (const [build, runs] of Object.entries(ofBuild)) {
      const cells = COLUMNS.filter((key) => key in runs[0]).map((key) => {
        const values = runs.map((r) => r[key]);
        return `${key} ${round(middle(values))}${runs.length > 1 && ["ready", "done", "longest", "blocking", "dropped", "lost", "worst"].includes(key) ? ` (${values.map(round).join("/")}, at worst ${round(Math.max(...values))})` : ""}`;
      });
      const tiers = [...new Set(runs.map((r) => r.tier).filter(Boolean))];
      console.log(`  ${size.padStart(3)} ${build.padEnd(6)} ${cells.join("  ")}${tiers.some((t) => t !== "full") ? `  [${tiers.join(",")}]` : ""}`);
    }
  }
}
await browser.close();
builds.forEach((build) => build.close());
