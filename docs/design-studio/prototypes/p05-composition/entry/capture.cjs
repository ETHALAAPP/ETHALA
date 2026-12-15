// P05 entry captures and checks. From the repo root:
//   NODE_PATH=$(npm root -g) node docs/design-studio/prototypes/p05-composition/entry/capture.cjs [filter]
// Chromium, DPR 1, over file://. Full-page shots are taken at rest (the thread drawn). The filmstrip records the
// two beats of « Passer le fil » at fixed times. Every shot reports console errors, horizontal overflow, and whether
// the thread crosses a block of text or a control (it must not: it passes behind opaque copy, never over a word).
const { chromium } = require("playwright");
const path = require("path");
const fs = require("fs");

const dir = __dirname;
const out = path.join(dir, "captures");
fs.mkdirSync(out, { recursive: true });
const url = (q = "") => "file://" + path.join(dir, "welcome.html") + q;
const filter = process.argv[2] || "";

const settle = async (p) => {
  await p.evaluate(async () => {
    await document.fonts.ready;
    const h = document.documentElement.scrollHeight;
    for (let y = 0; y < h; y += 300) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 25)); }
    window.scrollTo(0, 0);
    await Promise.all([...document.images].map((i) => i.decode().catch(() => {})));
  });
  await p.waitForTimeout(400);
};

// Sample the drawn path and report any point that falls inside a text block or a control (with a 4 px margin).
const audit = (p) => p.evaluate(() => {
  const path = document.querySelector(".thread"), svg = path.ownerSVGElement, s = svg.getBoundingClientRect();
  const L = path.getTotalLength();
  const blocks = [...document.querySelectorAll("h1 span, .sub, .pill, .j-head h2, .j-head p, .ch-copy h3, .ch-copy p, .go, .brand, .lang")]
    .map((el) => ({ el, r: el.getBoundingClientRect() }));
  const hits = new Set();
  for (let i = 0; i <= 600; i++) {
    const q = path.getPointAtLength((L * i) / 600), x = q.x + s.left, y = q.y + s.top;
    for (const b of blocks) if (x > b.r.left - 4 && x < b.r.right + 4 && y > b.r.top - 4 && y < b.r.bottom + 4) hits.add((b.el.className || b.el.tagName) + " «" + b.el.textContent.trim().slice(0, 18) + "» @" + Math.round(x) + "," + Math.round(y + scrollY));
  }
  const small = [...document.querySelectorAll("a, button")].filter((a) => a.offsetParent && !a.closest(".states") && !a.classList.contains("skip"))
    .map((a) => ({ t: (a.getAttribute("aria-label") || a.textContent).trim().slice(0, 24), r: a.getBoundingClientRect() }))
    .filter((a) => a.r.height < 44 || a.r.width < 44).map((a) => a.t + " " + Math.round(a.r.width) + "×" + Math.round(a.r.height));
  return { length: Math.round(L), crosses: [...hits], small, overflow: document.documentElement.scrollWidth - innerWidth,
    dash: getComputedStyle(path).strokeDasharray };
});

const shots = [
  ["welcome-1440-fr", "", 1440, 900],
  ["welcome-1440-ar", "?lang=ar", 1440, 900],
  ["welcome-1280-fr", "", 1280, 800],
  ["welcome-1024-fr", "", 1024, 768],
  ["welcome-768-fr", "", 768, 1024],
  ["welcome-390-fr", "", 390, 844],
  ["welcome-390-ar", "?lang=ar", 390, 844],
  ["welcome-320-fr", "", 320, 640],
  ["welcome-320-ar", "?lang=ar", 320, 640],
  ["welcome-1440-fr-reduced", "", 1440, 900, { reduced: true }],
  ["welcome-390-fr-forced", "", 390, 844, { forced: true }],
  ["welcome-1440-fr-forced", "", 1440, 900, { forced: true }],
];

(async () => {
  const browser = await chromium.launch();
  let problems = 0;
  for (const [name, q, w, h, o = {}] of shots) {
    if (filter && !name.includes(filter)) continue;
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1,
      reducedMotion: o.reduced ? "reduce" : "no-preference", forcedColors: o.forced ? "active" : "none" });
    const p = await ctx.newPage();
    const errs = [];
    p.on("pageerror", (e) => errs.push(e.message));
    p.on("console", (m) => m.type() === "error" && errs.push(m.text()));
    // Full-page shots show the rest state: the session already saw the draw.
    await p.addInitScript(() => { try { sessionStorage.setItem("ethala.p05.entry.thread", "done"); } catch (e) {} });
    await p.goto(url(q), { waitUntil: "load" });
    await p.addStyleTag({ content: ".states, .proto-tag { display: none !important; }" });
    await settle(p);
    const a = await audit(p);
    await p.screenshot({ path: path.join(out, name + "-viewport.png") });
    await p.screenshot({ path: path.join(out, name + ".png"), fullPage: true });
    const bad = errs.length || a.overflow > 0 || a.crosses.length || a.small.length || !a.length;
    if (bad) problems++;
    console.log((bad ? "CHECK " : "ok    ") + name, JSON.stringify({ errs, ...a }));
    await ctx.close();
  }

  // Filmstrip: the two beats at fixed times, at 1440 and 390 (the session has not seen the draw).
  for (const [name, q, w, h] of [["film-1440-fr", "", 1440, 900], ["film-390-fr", "", 390, 844], ["film-1440-ar", "?lang=ar", 1440, 900]]) {
    if (filter && !name.includes(filter)) continue;
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
    const p = await ctx.newPage();
    const errs = [];
    p.on("pageerror", (e) => errs.push(e.message));
    await p.goto(url(q), { waitUntil: "load" });
    await p.addStyleTag({ content: ".states, .proto-tag { display: none !important; }" });
    await p.evaluate(() => document.fonts.ready);
    const frames = [];
    for (const t of [0, 300, 700, 1200]) { await p.waitForTimeout(t - (frames.length ? [0, 300, 700, 1200][frames.length - 1] : 0)); frames.push(await p.evaluate(() => getComputedStyle(document.querySelector(".thread")).strokeDashoffset)); await p.screenshot({ path: path.join(out, `${name}-a${frames.length}.png`) }); }
    // Beat 2: scroll the journeys into view, frames while the thread reaches the bowl, then the sitter's hand.
    await p.evaluate(() => document.getElementById("journeys").scrollIntoView({ block: "start" }));
    const t0 = Date.now();
    for (const t of [120, 500, 900, 1500]) { await p.waitForTimeout(Math.max(0, t - (Date.now() - t0))); frames.push(await p.evaluate(() => getComputedStyle(document.querySelector(".thread")).strokeDashoffset)); await p.screenshot({ path: path.join(out, `${name}-b${frames.length - 4}.png`) }); }
    const restDash = await p.evaluate(() => getComputedStyle(document.querySelector(".thread")).strokeDasharray);
    const stored = await p.evaluate(() => sessionStorage.getItem("ethala.p05.entry.thread"));
    console.log((errs.length ? "CHECK " : "ok    ") + name, JSON.stringify({ errs, offsets: frames, restDash, stored }));
    // Reload in the same session: no replay, drawn at rest at once.
    await p.reload({ waitUntil: "load" });
    await p.waitForTimeout(150);
    const again = await p.evaluate(() => ({ dash: getComputedStyle(document.querySelector(".thread")).strokeDasharray, anims: document.getAnimations().length }));
    console.log("      " + name + " after reload", JSON.stringify(again));
    await ctx.close();
  }
  await browser.close();
  console.log(problems ? problems + " shot(s) to check" : "all shots clean");
})();
