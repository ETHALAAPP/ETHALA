/* What must not be seen twice, what must move as one, and the measuring tool.

   - a picture the visit has shown is there, whole, wherever it comes back;
     one that really has to be waited for still comes into focus, once;
   - what a panel's opening lays out again travels with it, both ways, and
     turned back on its way it leaves from where it is;
   - the measures of fluidity are absent unless asked for, and complete then. */
import { ACCOUNT, BASE, check, done, fingerOn, open, publishedSitter, seedState } from "./lib.mjs";

const only = process.env.E2E_ONLY ? new RegExp(process.env.E2E_ONLY) : /./;
const rex = { id: "pet-rex", name: "Rex", age: "3 ans", sex: "male", notes: "", species: "dog", details: { size: "medium" } };
const both = { account: ACCOUNT, capabilities: { owner: true, sitter: true }, sitter: publishedSitter(), activeWorkspace: "owner" };
const owner = seedState({ ...both, pets: [rex, { ...rex, id: "pet-mimi", name: "Mimi", species: "cat" }] });
const empty = seedState({ ...both, pets: [] });

/* Every blur played, and every picture put in the page: how it was asked for
   and whether it was already whole. Written down before the app starts. */
const watch = () => {
  window.blurs = [];
  window.pictures = [];
  const animate = Element.prototype.animate;
  Element.prototype.animate = function (frames, options) {
    if (this.tagName === "IMG" && JSON.stringify(frames).includes("blur")) window.blurs.push(this.getAttribute("src"));
    return animate.call(this, frames, options);
  };
  new MutationObserver((all) => {
    for (const { addedNodes } of all) for (const node of addedNodes) {
      if (node.nodeType !== 1) continue;
      for (const img of node.matches("img") ? [node] : node.querySelectorAll("img")) window.pictures.push({ src: img.getAttribute("src"), decoding: img.decoding, lazy: img.loading === "lazy", blurred: img.style.filter.includes("blur") });
    }
  }).observe(document, { subtree: true, childList: true });
};
const taken = (page) => page.evaluate(() => ({ blurs: window.blurs.splice(0), pictures: window.pictures.splice(0) }));

const parts = {
  "pictures": async () => {
    const { page, context } = await open({ lang: "fr", viewport: { width: 390, height: 664 }, touch: true, state: owner });
    await page.addInitScript(watch);
    await page.goto(BASE + "/");
    await page.locator(".sitter-list [data-current]").first().waitFor();
    await page.waitForTimeout(900);
    /* The neighbouring pages are there too, beside the screen: the one in view. */
    const tab = async (name) => {
      for (const one of await page.getByRole("tab", { name }).all()) {
        const box = await one.boundingBox();
        if (box && box.x >= 0 && box.x + box.width <= 390) return one.click();
      }
      throw new Error(`no tab ${name} in view`);
    };
    await tab(/Explorer les pet-sitters/);
    await page.locator(".sitter-list [data-current]:visible").first().waitFor();
    await page.waitForTimeout(900);
    const known = new Set((await taken(page)).pictures.map((p) => p.src));
    /* A second time round: the same screens, made again. */
    await page.locator("nav a[href='/account']:visible").first().click();
    await page.waitForURL("**/account");
    await page.waitForTimeout(500);
    await page.goBack();
    await page.locator(".sitter-list [data-current]:visible").first().waitFor();
    await page.waitForTimeout(500);
    await tab(/^Mes animaux/);
    await page.waitForTimeout(900);
    await page.getByRole("button", { name: "Consulter le profil" }).first().click();
    await page.getByRole("dialog").first().waitFor();
    await page.waitForTimeout(600);
    const again = await taken(page);
    const back = again.pictures.filter((p) => known.has(p.src));
    check("pictures: some come back", back.length > 0, String(back.length));
    check("pictures: one already shown is drawn with its screen", back.every((p) => p.decoding === "sync" && !p.lazy && !p.blurred), JSON.stringify(back.filter((p) => p.decoding !== "sync" || p.lazy || p.blurred).slice(0, 3)));
    check("pictures: nothing comes into focus twice", again.blurs.length === 0, again.blurs.join(" "));
    check("pictures: no error", page.errors.length === 0, page.errors.join(" | ").slice(0, 200));
    await context.close();
  },

  "waited for": async () => {
    const { page, context } = await open({ lang: "fr", viewport: { width: 390, height: 664 }, touch: true, state: empty });
    await page.addInitScript(watch);
    /* The illustration takes its time, really. */
    await context.route(/\.(webp|avif|png)(\?|$)/, async (route) => { await new Promise((ok) => setTimeout(ok, 700)); await route.continue().catch(() => {}); });
    await page.goto(BASE + "/");
    await page.locator("img[data-arrived]").first().waitFor();
    const { blurs, pictures } = await taken(page);
    const stoodIn = pictures.filter((p) => p.blurred);
    check("waited for: a preview stands in", stoodIn.length > 0 && stoodIn.every((p) => p.decoding === "async"), JSON.stringify(stoodIn));
    check("waited for: it comes into focus, once each", blurs.length > 0 && new Set(blurs).size === blurs.length, blurs.join(" "));
    await context.close();
  },

  ...Object.fromEntries([["fr", 1440], ["ar", 1100]].map(([lang, width]) => [`spatial ${lang}`, async () => {
    const { page, context } = await open({ lang, viewport: { width, height: 860 }, state: empty });
    await page.goto(BASE + "/");
    await page.locator(".empty-state-art").waitFor();
    await page.waitForTimeout(700);
    const art = () => page.evaluate(() => { const r = document.querySelector(".empty-state-art").getBoundingClientRect(); return { x: r.x + r.width / 2, width: r.width }; });
    /* Pressed, then held still at a share of the way: no timing to be lucky with. */
    const press = (selector) => page.evaluate((s) => [...document.querySelectorAll(s)].find((el) => el.getClientRects().length).click(), selector);
    const heldAt = (share) => page.evaluate((share) => new Promise((ok) => requestAnimationFrame(() => {
      window.held = document.getAnimations().filter((a) => !a.effect.target?.closest?.(".skeleton"));
      held.forEach((a) => { a.pause(); const t = a.effect.getComputedTiming(); if (Number.isFinite(t.endTime)) a.currentTime = Math.min(t.endTime, 360 * share); });
      requestAnimationFrame(() => ok(held.length));
    })), share);
    const go = () => page.evaluate(() => held.forEach((a) => a.play()));
    const add = ".animal-hero a[href*='panel=add']", close = "[data-side-panel] > button[aria-label]";
    const wide = await art();
    await press(add);
    await heldAt(0.02);
    const first = await art();
    await heldAt(0.35);
    const amid = await art();
    await go();
    await page.waitForTimeout(700);
    const narrow = await art();
    check(`${lang}: the picture is smaller beside the panel`, narrow.width < wide.width * 0.8, `${wide.width} → ${narrow.width}`);
    check(`${lang}: opening, it leaves from where it was`, Math.abs(first.width - wide.width) < wide.width * 0.06, `${wide.width} → ${first.width}`);
    check(`${lang}: on the way it is between the two`, amid.width < wide.width - 2 && amid.width > narrow.width + 2, `${wide.width} > ${amid.width} > ${narrow.width}`);
    await press(close);
    await heldAt(0.02);
    const leaving = await art();
    check(`${lang}: closing, it leaves from where it was`, Math.abs(leaving.width - narrow.width) < wide.width * 0.06, `${narrow.width} → ${leaving.width}`);
    await go();
    await page.waitForTimeout(700);
    const settled = await art();
    check(`${lang}: closed, it is where it began`, Math.abs(settled.width - wide.width) < 1 && Math.abs(settled.x - wide.x) < 1, JSON.stringify([wide, settled]));
    /* Turned back on its way. */
    await press(add);
    await heldAt(0.4);
    const turned = await art();
    await press(close);
    await heldAt(0.02);
    const from = await art();
    check(`${lang}: turned back, it leaves from where it is`, Math.abs(from.width - turned.width) < wide.width * 0.06, `${turned.width} → ${from.width}`);
    await go();
    await page.waitForTimeout(800);
    const end = await art();
    check(`${lang}: and is back in its place`, Math.abs(end.width - wide.width) < 1 && Math.abs(end.x - wide.x) < 1, JSON.stringify([wide, end]));
    check(`${lang}: no line is left behind`, (await page.locator(".empty-state-copy").count()) === 1);
    check(`${lang}: no error`, page.errors.length === 0, page.errors.join(" | ").slice(0, 200));
    await context.close();
  }])),

  "spatial, still": async () => {
    const { page, context } = await open({ lang: "fr", viewport: { width: 1440, height: 860 }, state: empty, reducedMotion: "reduce" });
    await page.goto(BASE + "/");
    await page.locator(".empty-state-art").waitFor();
    await page.waitForTimeout(600);
    await page.locator(".animal-hero a[href*='panel=add']").click();
    await page.locator("[data-side-panel]").waitFor();
    check("reduced motion: nothing travels", await page.evaluate(() => document.getAnimations().filter((a) => a.id === "spatial").length) === 0);
    await context.close();
  },

  "diagnostic, absent": async () => {
    const { page, context } = await open({ lang: "fr", viewport: { width: 390, height: 664 }, touch: true, state: owner });
    const asked = [];
    page.on("request", (r) => { if (/diagnostic/i.test(r.url()) && !/lib\/diagnostic/.test(r.url())) asked.push(r.url()); });
    await page.goto(BASE + "/");
    await page.locator(".sitter-list [data-current]").first().waitFor();
    await page.waitForTimeout(1200);
    check("diagnostic: absent, and never fetched", asked.length === 0 && (await page.locator("[data-diagnostic]").count()) === 0, asked.join(" "));
    await context.close();
  },

  ...Object.fromEntries(["fr", "ar"].map((lang) => [`diagnostic ${lang}`, async () => {
    const { page, context } = await open({ lang, viewport: { width: 390, height: 664 }, touch: true, state: owner });
    await context.grantPermissions(["clipboard-read", "clipboard-write"], { origin: new URL(BASE).origin }).catch(() => {});
    await page.goto(BASE + "/?diagnostic=1");
    const pill = page.locator("[data-diagnostic] button").first();
    await pill.waitFor();
    await page.locator(".sitter-list [data-current]").first().waitFor();
    await page.waitForFunction(() => /\d/.test(document.querySelector("[data-diagnostic]").innerText), null, { timeout: 9000 });
    const finger = await fingerOn(page);
    const box = await page.locator(".sitter-list").first().boundingBox();
    const y = box.y + box.height / 2;
    await finger.down(195, y);
    for (const d of [10, 25, 45, 60, 40, 20, 50, 90]) { await finger.move(195, y - d); await page.waitForTimeout(24); }
    await finger.lift();
    await page.waitForTimeout(2600);
    await pill.click();
    const panel = page.locator("[data-diagnostic] section");
    await panel.waitFor();
    const words = await panel.innerText();
    check(`${lang}: the gesture is there, said in the language`, words.includes(lang === "ar" ? "حزمة البطاقات" : "Pile de cartes") && !/diagnostic\./.test(words), words.slice(0, 160).replace(/\n/g, " / "));
    check(`${lang}: it holds in the screen`, await panel.evaluate((el) => el.scrollWidth <= el.clientWidth && el.getBoundingClientRect().left >= 0 && el.getBoundingClientRect().right <= innerWidth && document.documentElement.scrollWidth <= innerWidth));
    await panel.getByRole("button", { name: lang === "ar" ? "نسخ" : "Copier" }).click();
    await page.waitForTimeout(200);
    const report = JSON.parse(await page.evaluate(() => navigator.clipboard.readText()).catch(() => "null"));
    const g = report?.gestures?.[0];
    check(`${lang}: the report has the frames, the turns and the answers`, g?.surface === "card stack" && g.moves >= 6 && g.turns >= 2 && g.under.length > 3 && g.after.length > 3 && g.answered.length > 0 && report.rhythm.ms > 0, JSON.stringify(g && { surface: g.surface, moves: g.moves, turns: g.turns, under: g.under.length, after: g.after.length, answered: g.answered.length }));
    check(`${lang}: and nothing of the person`, !JSON.stringify(report).includes("pet-rex") && !JSON.stringify(report).includes("Rex"));
    await panel.getByRole("button", { name: lang === "ar" ? "إيقاف القياس" : "Arrêter les mesures" }).click();
    check(`${lang}: stopped, it is gone`, (await page.locator("[data-diagnostic]").count()) === 0);
    await page.goto(BASE + "/");
    await page.waitForTimeout(700);
    check(`${lang}: and does not come back`, (await page.locator("[data-diagnostic]").count()) === 0);
    check(`${lang}: no error`, page.errors.length === 0, page.errors.join(" | ").slice(0, 200));
    await context.close();
  }])),

  "diagnostic, from Paramètres": async () => {
    const { page, context } = await open({ lang: "fr", viewport: { width: 390, height: 664 }, touch: true, state: owner });
    await page.goto(BASE + "/settings");
    const sections = await page.locator('a[href^="/settings/"]').evaluateAll((all) => all.map((a) => a.getAttribute("href")));
    let found = false;
    for (const path of sections) {
      await page.goto(BASE + path);
      const start = page.getByRole("button", { name: "Commencer", exact: true });
      if (!(await start.waitFor({ timeout: 900 }).then(() => true, () => false))) continue;
      await start.click();
      await page.locator("[data-diagnostic] button").first().waitFor();
      found = true;
      await page.reload();
      check("diagnostic: kept as long as the tab", await page.locator("[data-diagnostic] button").first().waitFor({ timeout: 5000 }).then(() => true, () => false));
      break;
    }
    check("diagnostic: started from Paramètres", found, sections.join(" "));
    await context.close();
  },
};

/* Side by side, three at a time: each has a browser page of its own. */
const queue = Object.entries(parts).filter(([name]) => only.test(name));
await Promise.all([0, 1, 2].map(async () => {
  for (let next = queue.shift(); next; next = queue.shift()) {
    try { await next[1](); } catch (error) { check(next[0], false, String(error).split("\n").slice(0, 4).join(" ")); }
  }
}));
await done();
