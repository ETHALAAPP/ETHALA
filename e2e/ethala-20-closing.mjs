/* Closing a card: what heads the list comes back with the card's movement,
   evenly, in both spaces — also when the phone freezes at the start, when the
   closing is turned back, and when another tab interrupts it.
   `E2E_BROWSER=webkit` runs it in Safari's engine. `E2E_ONLY=name` runs one part. */
import { ACCOUNT, BASE, check, done, isoIn, open, publishedSitter, seedState } from "./lib.mjs";

/* Shown, and no longer moving. (Updated 2026-12-28: a profile is in the page a
   moment before it is shown, `components/layout/Cover.tsx`.) */
const standing = () => !document.documentElement.dataset.profileMotion && [...document.querySelectorAll("[data-profile-id], [data-request-detail]")].some((el) => !el.closest("[data-beside]"));

const phone = { width: 390, height: 844 }, desk = { width: 1280, height: 860 };
const pet = { id: "pet-rex", name: "Rex", age: "3 ans", sex: "male", notes: "", species: "dog", details: { size: "medium" } };
const request = {
  id: "r1", createdAt: new Date().toISOString(), sitterId: "yasmine-t", pet, careType: "boarding", dates: { start: isoIn(5), end: isoIn(8) },
  communeCode: "hydra", ownerName: "Lina K.", displayedRate: { amount: 900, careType: "boarding" }, status: "pending", respondedAt: null,
};
const owner = seedState({ account: ACCOUNT, capabilities: { owner: true, sitter: false }, activeWorkspace: "owner", pets: [{ ...pet, care: {} }], requests: [request] });
const sitter = seedState({ account: ACCOUNT, capabilities: { owner: true, sitter: true }, activeWorkspace: "sitter", sitter: publishedSitter(), requests: [{ ...request, sitterId: "sitter-local" }] });
const PROFILE = ".sitter-list a[href^='/sitters/']:not([data-service])", POST = ".sitter-list a[href*='/sitter/posts/']", REQUEST = "[data-request-card]";

/** A screen with one card open, and what watches its closing. */
async function opened({ state, viewport, lang = "fr", at, card, dark, calm }) {
  const { page, context } = await open({ state, viewport, lang, touch: viewport.width < 1024, ...(calm && { reducedMotion: "reduce" }) });
  if (dark) await page.addInitScript(() => localStorage.setItem("ethala.theme", "dark"));
  await page.goto(BASE + at);
  await page.waitForTimeout(900);
  await page.evaluate(() => {
    const root = document.documentElement;
    window.parts = () => document.getAnimations().filter((a) => a.effect?.pseudoElement?.startsWith("::view-transition"));
    window.seen = (name) => Number(getComputedStyle(root, `::view-transition-new(${name})`).opacity);
    window.press = (selector) => [...document.querySelectorAll(selector)].find((el) => el.getClientRects().length && !el.closest("[inert]")).click();
    /** Every frame of `ms`: how much of each bar is seen. `during(n)`: at the nth frame of the movement. */
    window.watch = (names, ms, during) => new Promise((ok) => {
      const frames = [], from = performance.now();
      let n = 0;
      const look = () => {
        const parts = window.parts();
        if (parts.length) {
          const held = new Set(parts.map((a) => a.effect.pseudoElement));
          frames.push({ at: performance.now(), held: parts.every((a) => a.playState === "paused"), ...Object.fromEntries(names.map((name) => [name, held.has(`::view-transition-new(${name})`) ? window.seen(name) : null])) });
          during?.(++n, frames.at(-1));
        }
        if (performance.now() - from < ms) requestAnimationFrame(look);
        else ok(frames);
      };
      requestAnimationFrame(look);
    });
  });
  await page.evaluate((selector) => window.press(selector), card);
  await page.waitForFunction(standing);
  await page.waitForTimeout(500);
  return { page, context };
}
const steps = (frames, name) => frames.map((f) => f[name]).filter((v) => v !== null);
const largest = (values) => Math.max(...values.slice(1).map((v, i) => Math.abs(v - values[i])), 0);
const said = (values) => values.map((v) => v.toFixed(2)).join(" ");
/** Goes back, and reads the closing with its clock held at each of `at`. */
const heldAt = (page, names, at) => page.evaluate(([names, at]) => new Promise((ok, no) => {
  const from = performance.now();
  const look = () => {
    const parts = window.parts();
    if (!parts.length || parts.some((a) => !(a.currentTime > 0))) {
      if (performance.now() - from > 5000) return no(new Error("no movement was seen"));
      return requestAnimationFrame(look);
    }
    /* All of it before the next frame: `steadyStart` moves the clock then. */
    parts.forEach((a) => a.pause());
    const top = () => new DOMMatrix(getComputedStyle(document.documentElement, "::view-transition-group(sitter-sheet)").transform).m42;
    const read = at.map((t) => { parts.forEach((a) => { a.currentTime = t; }); return { top: top(), ...Object.fromEntries(names.map((name) => [name, window.seen(name)])) }; });
    parts.forEach((a) => a.finish());
    ok(read);
  };
  history.back();
  look();
}), [names, at]);

async function comesBack(name, screen, bars) {
  const { page, context } = await opened(screen);
  /* 150 ms of work at the fourth frame: what painting the list costs a phone.
     What counts is the step across it, however busy this computer is. */
  const frozen = await page.evaluate((names) => new Promise((ok) => {
    let before = null, after = null;
    window.watch(names, 1500, (n, at) => {
      if (n === 4) { before = at; const until = performance.now() + 150; while (performance.now() < until); }
      /* The frame being drawn then, and the one after the freeze. */
      if (n === 6) after = at;
    }).then((frames) => ok({ before, after, first: frames[0] }));
    history.back();
  }), bars);
  for (const bar of bars) {
    const { first, before, after } = frozen;
    check(`${name}: ${bar} starts unseen, and a freeze does not bring it back at once`,
      first?.[bar] !== null && first?.[bar] < 0.05 && after?.[bar] - before[bar] < 0.4 && after[bar] < 0.6, [first?.[bar], before?.[bar], after?.[bar]].join(" "));
  }
  await page.waitForFunction(() => !window.parts().length && !document.documentElement.dataset.profileMotion);
  check(`${name}: nothing is left of the movement`, await page.evaluate(() => !document.querySelector("[data-band], [data-morph]")));

  await page.waitForTimeout(400);
  await page.evaluate((selector) => window.press(selector), screen.card);
  await page.waitForFunction(standing);
  await page.waitForTimeout(400);
  const read = await heldAt(page, bars, [1, 90, 180, 270, 359]);
  for (const bar of bars) {
    const values = read.map((r) => r[bar]);
    check(`${name}: ${bar} comes back evenly while the card closes`, [0, 0.25, 0.5, 0.75, 1].every((due, i) => Math.abs(values[i] - due) < 0.03), said(values));
  }
  check(`${name}: on the card's own clock`, /* One way only, towards its place: down on a phone held up, up on one on its side. */
    [1, -1].some((way) => read.every((r, i) => !i || way * (r.top - read[i - 1].top) >= 0) && way * (read.at(-1).top - read[0].top) > 0), read.map((r) => Math.round(r.top)).join(" "));
  await context.close();
}

async function turnedBack() {
  const { page, context } = await opened({ state: owner, viewport: phone, at: "/?view=explore", card: PROFILE });
  const frames = await page.evaluate((card) => {
    let turned = false;
    const watched = window.watch(["band-views"], 1300, (n, at) => {
      if (!turned && at["band-views"] > 0.4) { turned = true; window.press(card.replace(".sitter-list ", ".sitter-list [data-current] ")); }
    });
    history.back();
    return watched;
  }, PROFILE);
  const values = steps(frames, "band-views"), top = Math.max(...values);
  check("Turned back halfway: the views go away again from where they were", top > 0.4 && top < 0.8 && values.at(-1) < 0.15 && largest(values) < 0.25, said(values));
  await page.waitForTimeout(300);
  check("Turned back halfway: the profile is open", /\/sitters\//.test(page.url()) && await page.locator("article[data-profile-id]").isVisible());
  await context.close();
}

async function interrupted(name, viewport) {
  const { page, context } = await opened({ state: owner, viewport, at: "/?view=explore", card: PROFILE });
  const { before, after } = await page.evaluate(() => new Promise((ok) => {
    /* What is on the screen: the picture while there is one, or the bar itself. */
    const pictured = () => window.parts().some((a) => a.effect.pseudoElement === "::view-transition-new(band-views)");
    const shown = () => (pictured() ? window.seen("band-views") : Number(getComputedStyle([...document.querySelectorAll("main .workspace-tabs")].find((el) => el.getClientRects().length && !el.closest("[data-beside]"))).opacity));
    const after = [];
    let before = null;
    let from = 0;
    const look = () => { if (before !== null) after.push(shown()); if (performance.now() - from < 1100) requestAnimationFrame(look); else ok({ before, after }); };
    window.watch(["band-views"], 1000, (n, at) => {
      if (before === null && at["band-views"] > 0.3) { before = at["band-views"]; window.press("main .workspace-tabs [role=tab][aria-selected=false]"); }
    });
    from = performance.now();
    requestAnimationFrame(look);
    history.back();
  }));
  check(`Interrupted by another tab, ${name}: the views go on from where they were`, before < 0.6 && after[0] < 0.75 && largest([before, ...after]) < 0.25 && after.at(-1) > 0.95, `${before.toFixed(2)} | ${said(after)}`);
  await page.waitForTimeout(200);
  check(`Interrupted by another tab, ${name}: Mes animaux is there`, !page.url().includes("view=explore") && await page.evaluate(() => !window.parts().length));
  await context.close();
}

async function swiped() {
  const { page, context } = await opened({ state: owner, viewport: phone, at: "/?view=explore", card: PROFILE });
  const moved = await page.evaluate(() => new Promise((ok) => {
    /* What Safari says when its own swipe has already shown the screen. */
    Object.defineProperty(PopStateEvent.prototype, "hasUAVisualTransition", { configurable: true, get: () => true });
    const moved = new Set(), from = performance.now();
    const look = () => {
      if (window.parts().length) moved.add("transition");
      document.getAnimations().forEach((a) => { if (a.animationName === "page-in" || a.animationName === "screen-arrival") moved.add(a.animationName); });
      if (performance.now() - from < 700) requestAnimationFrame(look);
      else ok([...moved]);
    };
    history.back();
    requestAnimationFrame(look);
  }));
  check("Swiped back in Safari: the closing is not played a second time", moved.length === 0, moved.join(", "));
  check("Swiped back in Safari: the list is there", await page.evaluate(() => location.search.includes("view=explore") && [...document.querySelectorAll(".sitter-list")].some((el) => el.getClientRects().length)));
  await context.close();
}

/** Less movement asked for: nothing moves, and nothing is missing either. */
async function calm() {
  for (const [name, screen, selector] of [
    ["pet-sitter's card", { state: owner, at: "/?view=explore", card: PROFILE }, "main .workspace-tabs"],
    ["animal in the feed", { state: sitter, at: "/sitter/feed", card: POST }, "main .explore-tools"],
  ]) {
    const { page, context } = await opened({ ...screen, viewport: phone, calm: true });
    const played = await page.evaluate(() => { const seen = window.watch([], 700); history.back(); return seen; });
    check(`Less movement, ${name}: no movement of its own`, played.length === 0, `${played.length} frames`);
    check(`Less movement, ${name}: what heads the list is there`, await page.evaluate((sel) => [...document.querySelectorAll(sel)].some((el) => el.getClientRects().length && getComputedStyle(el).opacity === "1"), selector));
    await context.close();
  }
}

const PARTS = {
  "owner-phone": () => comesBack("A pet-sitter's card, phone", { state: owner, viewport: phone, at: "/?view=explore", card: PROFILE }, ["band-views", "band-tools", "tab-bar"]),
  "owner-desktop": () => comesBack("A pet-sitter's card, computer, Arabic", { state: owner, viewport: desk, lang: "ar", at: "/?view=explore", card: PROFILE }, ["band-views", "band-tools", "top-bar"]),
  "owner-request": () => comesBack("A request sent, phone", { state: owner, viewport: phone, at: "/owner/requests?tab=sent", card: REQUEST }, ["band-views", "tab-bar"]),
  "sitter-phone": () => comesBack("An animal in the feed, phone", { state: sitter, viewport: phone, at: "/sitter/feed", card: POST }, ["band-tools", "tab-bar"]),
  "sitter-desktop": () => comesBack("An animal in the feed, computer", { state: sitter, viewport: desk, at: "/sitter/feed", card: POST }, ["band-tools", "top-bar"]),
  "sitter-request": () => comesBack("A request received, phone", { state: sitter, viewport: phone, at: "/sitter/requests", card: REQUEST }, ["band-views", "tab-bar"]),
  "owner-dark": () => comesBack("A pet-sitter's card, dark", { state: owner, viewport: phone, dark: true, at: "/?view=explore", card: PROFILE }, ["band-views", "band-tools", "tab-bar"]),
  "sitter-dark": () => comesBack("An animal in the feed, dark, Arabic", { state: sitter, viewport: phone, dark: true, lang: "ar", at: "/sitter/feed", card: POST }, ["band-tools", "tab-bar"]),
  "owner-landscape": () => comesBack("A pet-sitter's card, phone on its side", { state: owner, viewport: { width: 844, height: 390 }, at: "/?view=explore", card: PROFILE }, ["band-tools"]),
  "sitter-landscape": () => comesBack("An animal in the feed, phone on its side", { state: sitter, viewport: { width: 844, height: 390 }, at: "/sitter/feed", card: POST }, ["band-tools"]),
  calm, turned: turnedBack, "interrupted-phone": () => interrupted("phone", phone), "interrupted-desktop": () => interrupted("computer", desk), swiped,
};
const todo = Object.entries(PARTS).filter(([name]) => !process.env.E2E_ONLY || process.env.E2E_ONLY.split(",").includes(name));
/* Two at a time: these read frames as they are drawn. */
await Promise.all([0, 1].map(async (lane) => {
  for (let i = lane; i < todo.length; i += 2) await todo[i][1]().catch((error) => check(`${todo[i][0]} ran`, false, String(error).slice(0, 220)));
}));
await done();
