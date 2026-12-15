// P03 « La maison en coupe » — captures. Run from the repo root:
//   node docs/design-studio/prototypes/p03-directions/maison-en-coupe/captures/capture.cjs [filter]
// Chromium, DPR 1, PNG. Waits for fonts and images, then 1500 ms after load.
const path = require("path");
const { chromium } = require("playwright");

const dir = path.resolve(__dirname, "..");
const shots = [
  ["entry.html", "entry-1440-fr.png", 1440, 900],
  ["entry.html", "entry-390-fr.png", 390, 844],
  ["entry.html?lang=ar", "entry-1440-ar.png", 1440, 900],
  ["entry.html?lang=ar", "entry-390-ar.png", 390, 844],
  ["entry.html", "entry-1440-fr-reduced.png", 1440, 900, { reducedMotion: "reduce" }],
  ["discovery.html", "discovery-1440-fr.png", 1440, 900],
  ["discovery.html", "discovery-390-fr.png", 390, 844],
  ["workspace.html", "workspace-1440-fr.png", 1440, 900],
  ["workspace.html", "workspace-390-fr.png", 390, 844],
];

(async () => {
  const filter = process.argv[2];
  const browser = await chromium.launch();
  for (const [page, out, width, height, extra] of shots) {
    if (filter && !out.includes(filter)) continue;
    const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, ...(extra || {}) });
    const tab = await context.newPage();
    const url = "file://" + path.join(dir, page.split("?")[0]) + (page.includes("?") ? "?" + page.split("?")[1] : "");
    await tab.goto(url, { waitUntil: "load" });
    await tab.evaluate(async () => {
      await document.fonts.ready;
      await Promise.all([...document.images].map((img) => (img.complete ? null : new Promise((r) => { img.onload = img.onerror = r; }))));
    });
    await tab.waitForTimeout(1500);
    await tab.screenshot({ path: path.join(__dirname, out) });
    console.log("captured", out);
    await context.close();
  }
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
