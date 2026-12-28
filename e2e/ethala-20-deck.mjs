/* ETHALA 2.0 — the deck: the pages of the bar under a finger. What is moved,
   where it lands, what is kept, and who else may use the same gesture. */
import { ACCOUNT, BASE, check, done, fingerOn, isoIn, open, publishedSitter, seedState } from "./lib.mjs";

const only = process.env.E2E_ONLY ? new RegExp(process.env.E2E_ONLY) : /./;
const rex = { id: "pet-rex", name: "Rex", age: "3 ans", sex: "male", notes: "", species: "dog", details: { size: "medium" } };
const need = { species: "dog", petId: "pet-rex", wilayaCode: "alger", communeCode: null, careType: "boarding", dates: null, maxPrice: null };
const request = (n, sitterId = "amina-b") => ({
  id: `req-${n}`, status: "pending", sitterId, ownerName: "Lina K.", pet: rex, careType: "boarding", communeCode: "hydra",
  createdAt: "2026-01-02T10:00:00.000Z", respondedAt: null, dates: { start: isoIn(4 + n), end: isoIn(6 + n) }, displayedRate: { amount: 900, careType: "boarding" },
});
const talk = {
  id: "conv-1", sitterId: "amina-b", ownerName: "Lina K.", createdAt: "2026-01-02T10:00:00.000Z", context: { pet: rex, careType: "boarding", dates: null, communeCode: null },
  messages: [{ id: "m1", author: "owner", text: "Hello", createdAt: "2026-01-02T10:00:00.000Z" }], seen: { owner: "2026-01-02T10:00:00.000Z", sitter: null },
};
const owner = seedState({
  account: ACCOUNT, capabilities: { owner: true, sitter: true }, activeWorkspace: "owner", pets: [rex, { ...rex, id: "pet-max", name: "Max" }], need,
  sitter: publishedSitter(), requests: [1, 2, 3, 4, 5].map((n) => request(n)), conversations: [talk],
});
const sitter = { ...owner, activeWorkspace: "sitter" };

const HERE = ".deck-pane:not([data-beside])";
const frame = (page) => page.evaluate(() => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok))));
const deck = async (page) => {
  await frame(page);
  return page.evaluate((here) => ({
    url: location.pathname + location.search,
    top: Math.round(scrollY),
    moving: document.querySelector(".deck")?.hasAttribute("data-moving"),
    x: Math.round((document.querySelector(here)?.getBoundingClientRect().left ?? 0) * 10) / 10,
    pages: [...document.querySelectorAll(".deck-pane")].map((pane) => pane.dataset.pane.split(" ").slice(1).join(" ")),
  }), HERE);
};
const landed = (page) => page.waitForFunction(() => !document.querySelector(".deck")?.hasAttribute("data-moving"), null, { timeout: 3000 }).then(() => page.waitForTimeout(250));
/** Opened on a phone, its neighbours laid out. */
const start = async (path, options = {}) => {
  const { page, context } = await open({ state: owner, touch: true, ...options });
  await page.goto(BASE + path);
  await page.waitForFunction(() => document.querySelectorAll(".deck-pane[data-beside]").length > 0, null, { timeout: 8000 }).catch(() => {});
  await page.waitForTimeout(700);
  return { page, context, finger: await fingerOn(page) };
};
const swipe = async (page, finger, toNext, y = 560) => {
  await finger.down(toNext ? 330 : 60, y);
  await finger.glide(toNext ? 120 : 270, { steps: 6 });
  await finger.lift();
  await landed(page);
};

const parts = {
  /* One pixel for one pixel, both ways, in both reading directions. */
  ...Object.fromEntries(["en", "ar"].map((lang) => [`follows ${lang}`, async () => {
    const { page, finger, context } = await start("/?view=explore", { lang });
    const way = lang === "ar" ? -1 : 1, X = (x) => (lang === "ar" ? 390 - x : x);
    await finger.down(X(320), 420);
    await finger.move(X(300));
    const claimed = await deck(page);
    check(`${lang}: claimed without a jump`, claimed.moving && claimed.x === 0, String(claimed.x));
    const seen = [];
    for (const x of [270, 180, 60, 150, 290]) { await finger.move(X(x)); seen.push([way * (x - 300), (await deck(page)).x]); }
    check(`${lang}: the page is where the finger is`, seen.every(([want, is]) => Math.abs(want - is) < 1), JSON.stringify(seen));
    await finger.move(X(300));
    await page.waitForTimeout(100);
    await finger.lift();
    await landed(page);
    check(`${lang}: put back, nothing changed`, (await deck(page)).url === "/?view=explore");
    await finger.down(X(340), 420);
    await finger.glide(X(140), { steps: 16, ms: 16 });
    await page.waitForTimeout(100);
    await finger.lift();
    await landed(page);
    check(`${lang}: slowly past the middle, the next page`, (await deck(page)).url.startsWith("/owner/requests"), (await deck(page)).url);
    check(`${lang}: no error`, page.errors.length === 0, page.errors.join(" | ").slice(0, 200));
    await context.close();
  }])),

  "lands": async () => {
    const { page, finger, context } = await start("/?view=explore");
    const goes = async (name, want) => { await landed(page); const { url } = await deck(page); check(name, url.startsWith(want), url); };
    await finger.down(300, 420); await finger.glide(220, { steps: 16, ms: 16 }); await page.waitForTimeout(100); await finger.lift();
    await goes("slow and short: it returns", "/?view=explore");
    await finger.down(300, 420); await finger.glide(225, { steps: 4 }); await finger.lift();
    await goes("quick and short: it goes", "/owner/requests");
    await finger.down(80, 420); await finger.glide(300, { steps: 10 }); await finger.glide(230, { steps: 4 }); await finger.lift();
    await goes("thrown back: it stays", "/owner/requests");
    await finger.down(80, 420); await finger.glide(300, { steps: 10 }); await finger.cancel();
    await goes("taken by the system: it returns", "/owner/requests");
    await finger.down(80, 420); await finger.glide(280, { steps: 8 }); await finger.lift(); await page.waitForTimeout(40);
    await finger.down(200, 420); const caught = await deck(page); await page.waitForTimeout(150); const held = await deck(page);
    check("caught on its way, it stops under the finger", held.moving && Math.abs(caught.x - held.x) < 1, `${caught.x} ${held.x}`);
    await finger.lift();
    await goes("let go, it goes on", "/?view=explore");
    await context.close();
  },

  "keeps": async () => {
    const { page, finger, context } = await start("/owner/requests?tab=received");
    await swipe(page, finger, true);
    await page.evaluate(() => { window.__panes = new Map([...document.querySelectorAll(".deck-pane")].map((el) => [el.dataset.pane, el])); scrollTo(0, 260); });
    await page.waitForTimeout(300);
    const read = (await deck(page)).top;
    await swipe(page, finger, false);
    check("the page before", (await deck(page)).url.includes("tab=received"), (await deck(page)).url);
    await swipe(page, finger, true);
    const back = await deck(page);
    check("back where it was being read", read > 0 && back.top === read && back.url.includes("tab=sent"), `${back.top} / ${read}`);
    check("the pages were kept, not rebuilt", await page.evaluate(() => [...document.querySelectorAll(".deck-pane")].filter((el) => window.__panes.has(el.dataset.pane)).every((el) => window.__panes.get(el.dataset.pane) === el)));
    check("one title, one heading, no id twice", await page.evaluate((here) => {
      const ids = [...document.querySelectorAll("[id]")].map((el) => el.id);
      return document.querySelectorAll("title").length === 1 && new Set(ids).size === ids.length && document.querySelectorAll(`${here} h1`).length === 1;
    }, HERE));
    await page.reload();
    await page.waitForTimeout(900);
    check("and after a reload", (await deck(page)).top === read, String((await deck(page)).top));
    await page.goto(`${BASE}/?view=explore&care=walk`);
    await page.waitForTimeout(1500);
    await swipe(page, finger, true);
    await swipe(page, finger, false);
    check("filters are kept", (await deck(page)).url.includes("care=walk"), (await deck(page)).url);
    await context.close();
  },

  "order": async () => {
    for (const [state, first, want] of [
      [owner, "/?view=animals", ["/?view=explore", "/owner/requests?tab=received", "/owner/requests?tab=sent", "/owner/requests?tab=validated", "/messages", "/notifications", "/account", "/account"]],
      [sitter, "/sitter/feed", ["/sitter/requests?tab=received", "/sitter/requests?tab=sent", "/sitter/requests?tab=validated", "/messages", "/notifications", "/account"]],
    ]) {
      const { page, finger, context } = await start(first, { state });
      const seen = [];
      for (let i = 0; i < want.length; i += 1) { await swipe(page, finger, true, 660); seen.push((await deck(page)).url); }
      check(`the ${state.activeWorkspace}'s pages, in the bar's order`, JSON.stringify(seen) === JSON.stringify(want), seen.join(" "));
      await page.goBack();
      check("Back is the page before", (await deck(page)).url === "/notifications", (await deck(page)).url);
      await context.close();
    }
  },

  "shares": async () => {
    const { page, finger, context } = await start("/?view=explore");
    const front = () => page.evaluate((here) => document.querySelector(`${here} .sitter-list > [data-current] h2`)?.textContent, HERE);
    const first = await front();
    await finger.down(200, 560); await finger.glide(200, { y: 320 });
    check("the stacked cards keep the vertical", !(await deck(page)).moving);
    await finger.lift(); await page.waitForTimeout(900);
    const second = await front();
    check("and turn", Boolean(second) && second !== first, `${first} → ${second}`);
    await page.goto(`${BASE}/messages`); await page.waitForTimeout(1200);
    const row = await page.locator(`${HERE} .swipe-row`).first().boundingBox();
    const x = row.x + row.width / 2, y = row.y + row.height / 2;
    await finger.down(x, y); await finger.glide(x - 120);
    check("a row uncovers its action", !(await deck(page)).moving);
    await finger.lift(); await page.waitForTimeout(450);
    await finger.down(x, y); await finger.glide(x + 110);
    check("and covers it again", !(await deck(page)).moving);
    await finger.lift(); await page.waitForTimeout(450);
    await finger.down(x, y); await finger.glide(x + 130);
    check("its other side moves the page", (await deck(page)).moving);
    await finger.cancel(); await landed(page);
    await finger.down(6, 600); await finger.glide(200);
    check("the screen's edge belongs to the system", !(await deck(page)).moving);
    await finger.lift();
    await page.goto(`${BASE}/?view=explore&display=map`); await page.waitForTimeout(3000);
    await finger.down(250, 420); await finger.glide(90);
    check("a map keeps its drag", !(await deck(page)).moving);
    await finger.lift();
    await page.goto(`${BASE}/?panel=add`); await page.waitForTimeout(1200);
    await finger.down(300, 500); await finger.glide(100);
    check("nothing moves behind an open panel", !(await deck(page)).moving);
    await finger.lift();
    await context.close();
  },

  /* Added 2026-12-28. The horizontal is the deck's everywhere on its pages, the
     empty space under a short one included; on what covers it, it is the
     browser's again. And the page covered is left alone: nothing it inherits
     changes (the bar's room, the header's height, what the finger may do), or
     the browser would style every element it holds again, both ways. */
  "covered": async () => {
    const { page, context } = await start("/notifications", { state: { ...owner, conversations: [], requests: [] } });
    const taken = () => page.evaluate(() => {
      const main = document.querySelector("main").getBoundingClientRect(), free = [], held = [];
      for (let y = Math.max(8, main.top + 4); y < innerHeight; y += 24) for (const x of [6, 195, 384]) {
        const at = document.elementFromPoint(x, y);
        if (!at?.closest("main")) continue;
        let el = at, vertical = false;
        for (; el; el = el.parentElement) { const says = getComputedStyle(el).touchAction; if (says !== "auto" && says !== "manipulation") vertical = true; }
        (vertical ? held : free).push(`${x},${y}`);
      }
      return { free, held };
    });
    for (const to of ["/notifications", "/account", "/messages", "/owner/requests"]) {
      await page.locator(`.workspace-bar a[href^='${to}']`).first().click();
      await landed(page); await page.waitForTimeout(500);
      const { free, held } = await taken();
      check(`the horizontal is the deck's all over ${to}`, free.length === 0 && held.length > 60, `${held.length} held, free: ${free.slice(0, 6).join(" ")}`);
    }
    await page.goto(`${BASE}/?view=explore`);
    await page.locator(`${HERE} .sitter-list > [data-current]`).waitFor();
    await page.waitForTimeout(900);
    const inherits = () => page.evaluate(() => {
      const el = document.querySelector(".deck-pane[data-pane*=explore] .sitter-list"), style = getComputedStyle(el);
      return ["--nav-space", "--header-height", "--tabs-height"].map((name) => `${name} ${style.getPropertyValue(name).trim()}`).join(" ");
    });
    const before = await inherits();
    await page.locator(`${HERE} .sitter-list > [data-current] a[href^='/sitters/']:not([data-service])`).first().click();
    await page.locator("article[data-profile-id]").waitFor(); await page.waitForTimeout(900);
    check("covered, the page inherits what it did", (await inherits()) === before, `${before} → ${await inherits()}`);
    const { free, held } = await taken();
    check("on a profile the horizontal is the browser's", held.length === 0 && free.length > 60, `held: ${held.slice(0, 6).join(" ")}`);
    await context.close();
  },

  "quiet": async () => {
    const still = await start("/?view=explore", { reducedMotion: "reduce" });
    await still.finger.down(330, 420); await still.finger.glide(110, { steps: 6 });
    check("reduced motion: it follows the finger", (await deck(still.page)).moving);
    await still.finger.lift(); await still.page.waitForTimeout(50);
    const after = await deck(still.page);
    check("and is there at once", !after.moving && after.url.startsWith("/owner/requests"), after.url);
    await still.context.close();
    const { page, context } = await open({ state: owner, touch: false });
    await page.goto(`${BASE}/`);
    check("with a mouse, pages are ordinary pages", (await page.locator(".deck").count()) === 0);
    await context.close();
  },
};

const queue = Object.keys(parts).filter((name) => only.test(name));
await Promise.all([1, 2, 3].map(async () => { for (let name = queue.shift(); name; name = queue.shift()) await parts[name](); }));
await done();
