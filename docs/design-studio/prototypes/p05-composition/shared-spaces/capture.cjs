// P05 shared-spaces captures. From the repo root:
//   NODE_PATH=$(npm root -g) node docs/design-studio/prototypes/p05-composition/shared-spaces/capture.cjs [filter]
// Chromium, DPR 1. Before each shot: fonts ready, the page scrolled in steps, every image decoded, then 300 ms.
// Also reports console errors and horizontal overflow (scrollWidth > viewport).
const { chromium } = require("playwright");
const path = require("path");
const fs = require("fs");

const dir = __dirname;
const out = path.join(dir, "captures");
fs.mkdirSync(out, { recursive: true });

const click = (sel) => async (p) => { await p.click(sel); await p.waitForTimeout(350); };
const seq = (...fns) => async (p) => { for (const f of fns) await f(p); };
const wait = (ms) => async (p) => p.waitForTimeout(ms);
const check = (label) => async (p) => { await p.locator("#states summary").click(); await p.getByLabel(label).check(); await p.locator("#states summary").click(); };

const shots = [
  // Demandes
  ["requests-1440-fr", "requests", "", 1440, 900],
  ["requests-1440-fr-validated", "requests", "?tab=validated", 1440, 900],
  ["requests-390-fr", "requests", "", 390, 844, { full: true }],
  ["requests-1440-ar", "requests", "?lang=ar&tab=validated", 1440, 900],
  ["requests-390-ar", "requests", "?lang=ar", 390, 844],
  ["requests-1440-fr-received-empty", "requests", "?tab=received", 1440, 900],
  ["requests-1440-fr-dialog", "requests", "?tab=validated", 1440, 900, { action: click("#act-cancel") }],
  ["requests-1440-fr-saved", "requests", "?tab=validated", 1440, 900, { action: seq(click("#act-cancel"), click('dialog [data-act="yes"]'), wait(1100)) }],
  ["requests-1440-fr-failure", "requests", "?tab=validated", 1440, 900, { action: seq(check("Simuler un échec d'enregistrement"), click("#act-cancel"), click('dialog [data-act="yes"]'), wait(1100)) }],
  ["requests-390-fr-detail", "requests", "?tab=validated", 390, 844, { full: true, action: click("a.row") }],
  ["requests-390-fr-dialog", "requests", "?tab=validated", 390, 844, { action: seq(click("a.row"), click("#act-cancel")) }],
  // Messages
  ["messages-1440-fr", "messages", "", 1440, 900],
  ["messages-390-fr", "messages", "", 390, 844],
  ["messages-1440-ar", "messages", "?lang=ar", 1440, 900],
  ["messages-390-ar-thread", "messages", "?lang=ar", 390, 844, { full: true, action: click("a.row") }],
  ["messages-390-fr-thread", "messages", "", 390, 844, { full: true, action: click("a.row") }],
  ["messages-1440-fr-notifications", "messages", "?tab=notifications", 1440, 900],
  ["messages-1440-fr-error", "messages", "", 1440, 900, { action: click("#composer-add") }],
  ["messages-1440-fr-sitter", "messages", "?space=sitter", 1440, 900],
  // Paramètres
  ["settings-1440-fr", "settings", "?section=preferences", 1440, 900],
  ["settings-1440-fr-security", "settings", "?section=security", 1440, 900, { full: true }],
  ["settings-390-fr", "settings", "", 390, 844, { full: true }],
  ["settings-390-fr-section", "settings", "?section=preferences", 390, 844, { full: true }],
  ["settings-1440-ar", "settings", "?lang=ar&section=preferences", 1440, 900],
  ["settings-1440-fr-to-ar", "settings", "?section=preferences", 1440, 900, { action: click('label[data-lang="ar"]') }],
  ["settings-1440-fr-account-dialog", "settings", "?section=account", 1440, 900, { action: click("#act-delete") }],
  ["settings-1440-fr-account-failure", "settings", "?section=account", 1440, 900, { full: true, action: seq(check("Simuler un échec d'enregistrement"), click("#act-delete"), click('dialog [data-act="yes"]'), wait(1100)) }],
  ["settings-1440-fr-legal", "settings", "?section=legal", 1440, 900, { full: true }],
  ["settings-1440-fr-sitter", "settings", "?space=sitter&section=notifications", 1440, 900],
];

(async () => {
  const filter = process.argv[2] || "";
  const browser = await chromium.launch();
  for (const [name, page, query, width, height, opts = {}] of shots) {
    if (filter && !name.includes(filter)) continue;
    const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, reducedMotion: opts.reduced ? "reduce" : "no-preference" });
    const tab = await context.newPage();
    const errors = [];
    tab.on("console", (m) => { if (m.type() === "error" || m.type() === "warning") errors.push(m.text()); });
    tab.on("pageerror", (e) => errors.push(String(e)));
    await tab.goto("file://" + path.join(dir, page + ".html") + query, { waitUntil: "load" });
    const settle = async () => {
      await tab.evaluate(async () => {
        await document.fonts.ready;
        const h = document.documentElement.scrollHeight;
        for (let y = 0; y < h; y += 300) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 25)); }
        window.scrollTo(0, 0);
        await Promise.all([...document.images].map((i) => i.decode().catch(() => {})));
      });
      await tab.waitForTimeout(300);
    };
    await settle();
    if (opts.action) { await opts.action(tab); await tab.waitForTimeout(300); }
    const overflow = await tab.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    await tab.screenshot({ path: path.join(out, name + ".png"), fullPage: !!opts.full });
    await context.close();
    console.log(name.padEnd(36), overflow > 0 ? "OVERFLOW " + overflow + "px" : "ok", errors.length ? "| " + errors.join(" | ") : "");
  }
  await browser.close();
})();
