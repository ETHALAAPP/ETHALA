/* Closing a pet-sitter's profile: the page left is the page found. The same
   card in front, at the same place to the pixel, nothing that flashes, loads
   again or moves a second time — by the control at the top, by the browser's
   Back, by the phone's own gesture, and when the opening is turned back.
   `E2E_SITTERS=100` asks a benchmark build (`e2e/bench/build.mjs`) for that many.
   `E2E_ONLY=name` runs the ways whose name holds it. */
import { ACCOUNT, BASE, check, done, open, publishedSitter, seedState } from "./lib.mjs";

const phone = { width: 390, height: 844 }, desk = { width: 1280, height: 860 };
const state = seedState({ account: ACCOUNT, capabilities: { owner: true, sitter: false }, activeWorkspace: "owner" });
const sitting = seedState({ account: ACCOUNT, capabilities: { owner: true, sitter: true }, activeWorkspace: "sitter", sitter: publishedSitter() });
const HOME = "/?view=explore", SEARCH = "/search?wilaya=alger", FEED = "/sitter/feed?show=all";
const HERE = ".sitter-list:not([data-beside] *)";

/** Everyone here sees the same pet-sitters. */
const many = async (context) => {
  if (process.env.E2E_SITTERS) await context.addInitScript((sitters) => { globalThis.__ETHALA_BENCH__ = { sitters }; }, Number(process.env.E2E_SITTERS));
};

async function explorer({ viewport, lang, path = HOME, turns = 3 }) {
  const touch = viewport.width < 1024;
  const { page, context } = await open({ state: path === FEED ? sitting : state, viewport, lang, touch });
  await many(context);
  await page.goto(BASE + path);
  await page.locator(`${HERE} > [data-current]`).waitFor();
  await page.waitForTimeout(900);
  /* Not the first card: one the person has come to. */
  await page.locator(HERE).focus();
  for (let i = 0; i < turns; i++) { await page.keyboard.press("ArrowDown"); await page.waitForTimeout(450); }
  await page.evaluate(() => document.activeElement?.blur());
  await page.waitForTimeout(500);
  await page.evaluate((HERE) => {
    window.front = () => document.querySelector(`${HERE} > [data-current]`);
    window.place = () => {
      const card = window.front(), sheet = card?.querySelector(".sitter-sheet");
      if (!sheet?.getClientRects().length) return null;
      const of = (el) => { const { x, y, width, height } = el.getBoundingClientRect(); return [x, y, width, height].map((v) => Math.round(v * 10) / 10); };
      return { id: card.dataset.rowId, card: of(sheet), scroll: Math.round(scrollY),
        /* What the eye sees of the others: a card is faded by its own layers. */
        behind: [...document.querySelectorAll(`${HERE} > :not([data-current])`)].filter((el) => getComputedStyle(el).visibility !== "hidden" && getComputedStyle(el).opacity !== "0"
          && [...el.children].some((layer) => Number(getComputedStyle(layer).opacity) > 0.01)).map((el) => [el.dataset.rowId, ...of(el)].join(" ")).sort() };
    };
    window.left = window.front();
    window.from = location.pathname + location.search;
    window.canvas = document.querySelector(".maplibregl-canvas");
    /* What a screen made again does: its own entrance, its loading shape. */
    window.started = [];
    document.addEventListener("animationstart", (event) => { if (!event.pseudoElement?.startsWith("::view")) window.started.push(event.animationName); }, true);
    const start = document.startViewTransition?.bind(document);
    window.moves = 0;
    if (start) document.startViewTransition = (how) => { window.moves++; return start(how); };
    /** Every frame until `ms` after the movement has ended. Called as the way
        back is taken: the movements are counted from there. (Updated
        2026-12-28: they were from the press, and a profile is now made before
        its movement begins, `Cover.tsx`.) */
    window.watch = (ms) => new Promise((ok) => {
      const frames = [], root = document.documentElement, from = performance.now();
      window.asked = window.moves;
      let still = 0;
      const look = () => {
        const moving = root.matches("[data-profile-motion], [data-screen-motion], [data-tab-motion]") || Boolean(document.getAnimations().some((a) => a.effect?.pseudoElement?.startsWith("::view-transition")));
        if (moving || location.pathname + location.search !== window.from) still = 0;
        else {
          still ||= performance.now();
          const sheet = window.front()?.querySelector(".sitter-sheet");
          frames.push({ place: window.place(), loading: [...document.querySelectorAll("main [aria-busy=true]")].some((el) => el.getClientRects().length && !el.closest("[data-beside]")),
            seen: sheet ? Number(getComputedStyle(sheet).opacity) * Number(getComputedStyle(window.front()).opacity) : 0,
            pictures: sheet ? [...sheet.querySelectorAll("img")].every((img) => img.complete && img.naturalWidth > 0 && getComputedStyle(img).filter === "none") : false });
        }
        if (still && performance.now() - still > ms || performance.now() - from > 9000) ok(frames);
        else requestAnimationFrame(look);
      };
      requestAnimationFrame(look);
    });
  }, HERE);
  return { page, context, touch };
}

const openProfile = (page) => page.evaluate((HERE) => [...document.querySelectorAll(`${HERE} > [data-current] a:is([href^='/sitters/'], [href^='/sitter/posts/']):not([data-service])`)][0].click(), HERE);
const arrived = async (page) => {
  await page.waitForFunction(() => document.querySelector("main :is([data-profile-id], [data-request-detail]):not([data-beside] *)") && !document.documentElement.matches("[data-profile-motion]"));
  await page.waitForTimeout(1200);
};
const control = (page) => page.evaluate(() => [...document.querySelectorAll("header a, header button")].find((el) => el.getClientRects().length && el.closest("header").querySelector("[data-back-slot], .back-slot, a, button") && /retour|رجوع|back/i.test(el.getAttribute("aria-label") ?? el.textContent)).click());

const WAYS = {
  "the control at the top": async (page) => { await arrived(page); return [page.evaluate(() => window.watch(1500)), control(page)]; },
  "the browser's Back": async (page) => { await arrived(page); return [page.evaluate(() => window.watch(1500)), page.evaluate(() => history.back())]; },
  "Back after reading to the end": async (page) => {
    await arrived(page);
    await page.evaluate(() => scrollTo({ top: document.body.scrollHeight, behavior: "instant" }));
    await page.waitForTimeout(400);
    return [page.evaluate(() => window.watch(1500)), page.evaluate(() => history.back())];
  },
  "the phone's gesture": async (page) => {
    await arrived(page);
    /* What Safari says when its own swipe has already shown the screen. */
    await page.evaluate(() => Object.defineProperty(PopStateEvent.prototype, "hasUAVisualTransition", { configurable: true, get: () => true }));
    return [page.evaluate(() => window.watch(1500)), page.evaluate(() => history.back())];
  },
  "the opening turned back": async (page) => {
    await page.waitForFunction(() => document.getAnimations().some((a) => a.effect?.pseudoElement?.startsWith("::view-transition") && Number(a.currentTime) > 60));
    return [page.evaluate(() => window.watch(1500)), page.evaluate(() => history.back())];
  },
  "the opening left at once": async (page) => [page.evaluate(() => window.watch(1500)), page.evaluate(() => history.back())],
};

async function way(name, viewport, lang, path = HOME) {
  const { page, context, touch } = await explorer({ viewport, lang, path, turns: path === HOME ? 3 : 1 });
  const said = `${touch ? "phone" : "desktop"} ${lang}${path === HOME ? "" : ` ${path.split("?")[0]}`}, ${name}`;
  const before = await page.evaluate(() => window.place());
  await openProfile(page);
  const [frames] = await Promise.all(await WAYS[name](page).then(async (both) => { await page.evaluate(() => { window.started.length = 0; }).catch(() => {}); return both; }));
  const after = await page.evaluate(() => ({ place: window.place(), kept: window.front() === window.left, moves: window.moves - window.asked, started: window.started }));
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  check(`${said}: the same card is in front, where it was`, same(before, after.place), same(before, after.place) ? "" : JSON.stringify([before, after.place]).slice(0, 500));
  const off = frames.filter((frame) => !same(frame.place, before));
  check(`${said}: from the first frame on`, frames.length > 20 && off.length === 0, `${off.length} of ${frames.length} ${JSON.stringify(off[0]?.place ?? "").slice(0, 200)}`);
  check(`${said}: nothing flashes or loads again`, frames.every((frame) => frame.seen === 1 && frame.pictures && !frame.loading), JSON.stringify(frames.find((frame) => frame.seen !== 1 || !frame.pictures || frame.loading) ?? "").slice(0, 200));
  check(`${said}: one movement, and no entrance after it`, after.moves <= 1 && !after.started.some((one) => /page-in|arrival|enter|panel-in/.test(one)), `${after.moves} ${after.started.join(" ")}`);
  /* Updated 2026-12-28: on a computer too, and from any page. */
  check(`${said}: the page was kept, not made again`, after.kept);
  check(`${said}: no error`, page.errors.length === 0, page.errors.join(" | ").slice(0, 200));
  await context.close();
}

const todo = [
  ...Object.keys(WAYS).map((name) => [name, phone, "fr"]),
  ...["the control at the top", "the opening turned back"].map((name) => [name, phone, "ar"]),
  ...Object.keys(WAYS).filter((name) => !name.startsWith("the phone")).map((name) => [name, desk, "en"]),
  ...[[SEARCH, phone], [SEARCH, desk], [FEED, desk]].map(([path, viewport]) => ["the control at the top", viewport, "fr", path]),
].filter(([name]) => !process.env.E2E_ONLY || name.includes(process.env.E2E_ONLY));

/* The page kept under a profile is nobody's meanwhile, and only for the way back. */
async function under() {
  const { page, context } = await explorer({ viewport: desk, lang: "fr" });
  await openProfile(page);
  await arrived(page);
  const kept = await page.evaluate(() => {
    const seen = (el) => el.checkVisibility({ contentVisibilityAuto: true, opacityProperty: true });
    const all = [...document.querySelectorAll("main *")].filter((el) => el.parentElement.closest("main > *")?.contains(window.left)); /* its own box is empty */
    return { there: window.left.isConnected, seen: all.filter(seen).length, title: document.title, headings: [...document.querySelectorAll("h1")].filter(seen).length,
      height: document.documentElement.scrollHeight, sheet: Math.round(document.querySelector("main [data-profile-id]").getBoundingClientRect().height), padding: getComputedStyle(document.documentElement).scrollPaddingTop };
  });
  check("The page is under the profile, and nothing of it is seen", kept.there && kept.seen === 0 && kept.headings === 1, JSON.stringify(kept));
  check("The title is the profile's", !/explorer|trouver/i.test(kept.title) && kept.title.length > 5, kept.title);
  let inside = 0;
  for (let i = 0; i < 60; i++) { await page.keyboard.press("Tab"); inside += await page.evaluate(() => window.left.closest("main > *").contains(document.activeElement) ? 1 : 0); }
  check("Tab never enters it", inside === 0, String(inside));
  /* Straight to the profile: the same screen, with nothing under it. (By
     someone else: a second tab here would write their account again.) */
  const { page: alone, context: elsewhere } = await open({ state, viewport: desk, lang: "fr" });
  await many(elsewhere);
  await alone.goto(BASE + (await page.evaluate(() => location.pathname)));
  await alone.locator("main [data-profile-id]").first().waitFor();
  await alone.waitForTimeout(900);
  const bare = await alone.evaluate(() => ({ height: document.documentElement.scrollHeight, padding: getComputedStyle(document.documentElement).scrollPaddingTop }));
  check("The profile stands as it does alone", bare.height === kept.height && bare.padding === kept.padding, JSON.stringify([bare, kept]));
  await elsewhere.close();
  /* Back: its map is the one that was there, and nothing is lit that is not pointed at. */
  await page.mouse.move(2, 400);
  await page.evaluate(() => history.back());
  await page.waitForTimeout(1400);
  const back = await page.evaluate(() => ({ kept: window.left.isConnected, map: window.canvas !== null && document.querySelector(".maplibregl-canvas") === window.canvas, hot: document.querySelectorAll("main [data-hot]").length, title: document.title }));
  check("Coming back, the map is the one that was there", back.kept && back.map, JSON.stringify(back));
  check("And no pin is lit for nothing", back.hot === 0, String(back.hot));
  /* A link is a new visit: the page is made again, at its top. */
  await openProfile(page);
  await arrived(page);
  await page.evaluate(() => { const a = document.querySelector("header a[href='/']"); window.link = Boolean(a); a?.click(); });
  await page.waitForTimeout(1500);
  const fresh = await page.evaluate(() => ({ link: window.link, at: location.pathname, kept: window.left.isConnected, scroll: scrollY }));
  check("A link is a new visit, not a return", fresh.link && fresh.at === "/" && !fresh.kept && fresh.scroll === 0, JSON.stringify(fresh));
  check("Under a profile: no error", page.errors.length === 0, page.errors.join(" | ").slice(0, 200));
  await context.close();
}
await Promise.all([0, 1, 2].map(async (lane) => {
  for (let i = lane; i < todo.length; i += 3) await way(...todo[i]).catch((error) => check(`${todo[i].slice(0, 1)} ${todo[i][2]} ran`, false, String(error).slice(0, 300)));
}));
if (!process.env.E2E_ONLY || process.env.E2E_ONLY === "under") await under().catch((error) => check("under ran", false, String(error).slice(0, 300)));
await done();
