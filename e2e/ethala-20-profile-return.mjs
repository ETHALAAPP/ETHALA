/* Closing a pet-sitter's profile: the page left is the page found. The same
   card in front, at the same place to the pixel, nothing that flashes, loads
   again or moves a second time — by the control at the top, by the browser's
   Back, by the phone's own gesture, and when the opening is turned back.
   `E2E_SITTERS=100` asks a benchmark build (`e2e/bench/build.mjs`) for that many.
   `E2E_ONLY=name` runs the ways whose name holds it. */
import { ACCOUNT, BASE, check, done, open, seedState } from "./lib.mjs";

const phone = { width: 390, height: 844 }, desk = { width: 1280, height: 860 };
const state = seedState({ account: ACCOUNT, capabilities: { owner: true, sitter: false }, activeWorkspace: "owner" });
const HERE = ".sitter-list:not([data-beside] *)";

async function explorer({ viewport, lang, turns = 3 }) {
  const touch = viewport.width < 1024;
  const { page, context } = await open({ state, viewport, lang, touch });
  if (process.env.E2E_SITTERS) await context.addInitScript((sitters) => { globalThis.__ETHALA_BENCH__ = { sitters }; }, Number(process.env.E2E_SITTERS));
  await page.goto(BASE + "/?view=explore");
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
        if (moving || !/view=explore/.test(location.search)) still = 0;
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

const openProfile = (page) => page.evaluate((HERE) => [...document.querySelectorAll(`${HERE} > [data-current] a[href^='/sitters/']:not([data-service])`)][0].click(), HERE);
const arrived = async (page) => {
  await page.waitForFunction(() => document.querySelector("article[data-profile-id]:not([data-beside] *)") && !document.documentElement.matches("[data-profile-motion]"));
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

async function way(name, viewport, lang) {
  const { page, context, touch } = await explorer({ viewport, lang });
  const said = `${touch ? "phone" : "desktop"} ${lang}, ${name}`;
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
  if (touch) check(`${said}: the page was kept, not made again`, after.kept);
  check(`${said}: no error`, page.errors.length === 0, page.errors.join(" | ").slice(0, 200));
  await context.close();
}

const todo = [
  ...Object.keys(WAYS).map((name) => [name, phone, "fr"]),
  ...["the control at the top", "the opening turned back"].map((name) => [name, phone, "ar"]),
  ...Object.keys(WAYS).filter((name) => !name.startsWith("the phone")).map((name) => [name, desk, "en"]),
].filter(([name]) => !process.env.E2E_ONLY || name.includes(process.env.E2E_ONLY));
await Promise.all([0, 1, 2].map(async (lane) => {
  for (let i = lane; i < todo.length; i += 3) await way(...todo[i]).catch((error) => check(`${todo[i].slice(0, 1)} ${todo[i][2]} ran`, false, String(error).slice(0, 300)));
}));
await done();
