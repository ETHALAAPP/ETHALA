/* Opening a pet-sitter's profile: it is made out of sight under the page that
   is still there, then takes its place (`components/layout/Cover.tsx`). What
   is made is what is shown; until then it does nothing, says nothing, and
   whatever leaves first leaves no trace of it. */
import { ACCOUNT, BASE, check, done, open, seedState } from "./lib.mjs";

const phone = { width: 390, height: 844 }, desk = { width: 1280, height: 860 };
const state = seedState({ account: ACCOUNT, capabilities: { owner: true, sitter: false }, activeWorkspace: "owner" });
const HERE = ".sitter-list:not([data-beside] *)";

async function explorer(viewport, lang) {
  const { page, context } = await open({ state, viewport, lang, touch: viewport.width < 1024 });
  await page.goto(BASE + "/?view=explore");
  await page.locator(`${HERE} > [data-current]`).waitFor();
  await page.waitForTimeout(1200);
  await page.evaluate((HERE) => {
    window.front = () => document.querySelector(`${HERE} > [data-current]`);
    window.card = () => window.front().querySelector("a[href^='/sitters/']:not([data-service])");
    window.rate = () => window.front().querySelector(".sitter-rate");
    window.draft = () => JSON.parse(localStorage.getItem("nidz.demo")).requestDraft?.sitterId ?? null;
    window.moves = 0;
    const start = document.startViewTransition.bind(document);
    document.startViewTransition = (how) => { window.moves++; return start(how); };
    window.entrances = [];
    document.addEventListener("animationstart", (event) => { if (!event.pseudoElement?.startsWith("::view")) window.entrances.push(event.animationName); }, true);
    /** Runs `then` the moment a profile exists that is not shown yet. */
    window.whenMade = (then) => new Promise((ok, no) => {
      setTimeout(() => no(new Error("no profile was made out of sight")), 5000);
      const look = new MutationObserver(() => {
        const made = document.querySelector("[data-beside=cover] [data-profile-id]");
        if (!made) return;
        look.disconnect();
        made.dataset.sameOne = "";
        const box = made.closest("[data-beside=cover]"), sheet = window.front()?.querySelector(".sitter-sheet").getBoundingClientRect();
        queueMicrotask(() => ok({
          hidden: box.getAttribute("aria-hidden") === "true", seen: getComputedStyle(box).opacity, width: made.getBoundingClientRect().width,
          title: document.title, focusIn: box.contains(document.activeElement), draft: window.draft(), moves: window.moves,
          card: sheet && [sheet.x, sheet.y, sheet.width].map(Math.round).join(" "), did: then?.(),
        }));
      });
      look.observe(document.querySelector("main"), { childList: true, subtree: true });
    });
    /** Every frame until the profile's movement begins: is the page still whole? */
    window.meanwhile = () => new Promise((ok) => {
      const frames = [], look = () => {
        if (document.documentElement.hasAttribute("data-profile-motion") || frames.length > 600) return ok(frames);
        const sheet = window.front()?.querySelector(".sitter-sheet").getBoundingClientRect();
        frames.push(sheet ? [sheet.x, sheet.y, sheet.width].map(Math.round).join(" ") : "none");
        requestAnimationFrame(look);
      };
      requestAnimationFrame(look);
    });
  }, HERE);
  return { page, context };
}
const landed = async (page) => {
  await page.waitForFunction(() => document.querySelector("[data-profile-id]:not([data-beside] *)") && !document.documentElement.matches("[data-profile-motion]"));
  await page.waitForTimeout(500);
};
const nothingLeft = () => ({ profiles: document.querySelectorAll("[data-profile-id]").length, moves: window.moves, at: location.pathname + location.search, draft: window.draft(),
  card: (() => { const s = window.front()?.querySelector(".sitter-sheet").getBoundingClientRect(); return s && [s.x, s.y, s.width].map(Math.round).join(" "); })() });

/** React says which components each update drew: those already there, and new ones. */
const drawn = () => {
  window.drawn = [];
  const walk = (at, said) => {
    if ([0, 1, 11, 14, 15].includes(at.tag) && (at.flags & 1)) said[at.alternate ? "again" : "fresh"]++;
    if (at.child && (!at.alternate || at.child !== at.alternate.child)) for (let c = at.child; c; c = c.sibling) if (!c.alternate || c !== c.alternate) walk(c, said);
  };
  window.__REACT_DEVTOOLS_GLOBAL_HOOK__ = { renderers: new Map(), supportsFiber: true, inject: () => 1, onCommitFiberUnmount() {}, onPostCommitFiberRoot() {},
    onCommitFiberRoot(_, tree) { const said = { again: 0, fresh: 0, cover: Boolean(document.querySelector("[data-beside=cover]")) }; walk(tree.current, said); window.drawn.push(said); } };
};

const PARTS = {
  /* Added 2026-12-28: the bars, their tabs and the deck were all drawn again
     with each profile made ready, though nothing in them changes. */
  async alone(viewport) {
    const { page, context } = await open({ state, viewport, lang: "fr", touch: viewport.width < 1024 });
    await context.addInitScript(drawn);
    await page.goto(BASE + "/?view=explore");
    await page.locator(`${HERE} > [data-current]`).waitFor();
    await page.waitForTimeout(1200);
    await page.evaluate((HERE) => { window.drawn.length = 0; document.querySelector(`${HERE} > [data-current] a[href^='/sitters/']:not([data-service])`).click(); }, HERE);
    await landed(page);
    const made = await page.evaluate(() => window.drawn.find((one) => one.cover && one.fresh > 50));
    check(`${viewport.width}px: a profile made ready is all that is drawn`, made?.again <= 6, JSON.stringify(made));
    await context.close();
  },
  async opens(viewport, lang) {
    const { page, context } = await explorer(viewport, lang), said = `${viewport.width}px ${lang}`;
    const [made, frames] = await page.evaluate(() => { const both = Promise.all([window.whenMade(), window.meanwhile()]); window.card().click(); return both; });
    check(`${said}: made out of sight, and out of reach`, made.hidden && made.seen === "0" && !made.focusIn && made.moves === 0, JSON.stringify(made));
    check(`${said}: the page stays where it was meanwhile`, frames.length > 0 && frames.every((one) => one === made.card), `${frames.length} frames ${[...new Set(frames)].join(" / ")}`);
    await landed(page);
    const now = await page.evaluate(() => {
      const el = document.querySelector("[data-profile-id]:not([data-beside] *)");
      return { same: "sameOne" in el.dataset, one: document.querySelectorAll("[data-profile-id]").length, width: el.getBoundingClientRect().width, moves: window.moves, top: scrollY,
        focus: document.activeElement?.matches("h1") && el.contains(document.activeElement), hidden: Boolean(el.closest("[inert], [aria-hidden]")), waiting: Boolean(document.querySelector("[data-beside=cover]")), entrances: window.entrances.filter((name) => /page-in|arrival/.test(name)) };
    });
    check(`${said}: what was made is what is shown, at the same width`, now.same && now.one === 1 && now.width === made.width, JSON.stringify(now));
    check(`${said}: one movement, at the top, without an entrance of its own`, now.moves === 1 && now.top === 0 && !now.entrances.length, JSON.stringify(now));
    check(`${said}: it is within reach, and its name has the focus`, now.focus && !now.hidden && !now.waiting, JSON.stringify(now));
    check(`${said}: no error`, page.errors.length === 0, page.errors.join(" | ").slice(0, 200));
    await context.close();
  },
  async "opens on its request"(viewport, lang) {
    const { page, context } = await explorer(viewport, lang), said = `${viewport.width}px ${lang}, a rate`;
    const made = await page.evaluate(() => {
      window.focused = [];
      document.addEventListener("focusin", (event) => window.focused.push(event.target.closest(".booking-panel") ? "request" : event.target.tagName), true);
      const seen = window.whenMade(); window.rate().click(); return seen;
    });
    check(`${said}: no bookmark and no focus before it is reached`, made.draft === null && !made.focusIn, JSON.stringify(made));
    await landed(page);
    const now = await page.evaluate(() => ({ draft: window.draft(), focus: window.focused.join(" "), panel: Math.round(document.querySelector(".booking-panel").getBoundingClientRect().top), same: "sameOne" in document.querySelector("[data-profile-id]").dataset }));
    /* The request is read first, then the screen's name, as on any arrival. */
    check(`${said}: then both, and it stands at the request`, now.draft !== null && now.focus === "request H1" && now.same && now.panel >= 0 && now.panel < 200, JSON.stringify(now));
    await context.close();
  },
  async "left by Back before it is shown"(viewport, lang) {
    const { page, context } = await explorer(viewport, lang), said = `${viewport.width}px ${lang}, Back at once`;
    const before = await page.evaluate(nothingLeft);
    await page.evaluate(() => { const seen = window.whenMade(() => history.back()); window.rate().click(); return seen; });
    await page.waitForTimeout(1300);
    const after = await page.evaluate(nothingLeft);
    check(`${said}: nothing of it is left, the card has not moved`, JSON.stringify(before) === JSON.stringify(after) && after.profiles === 0, JSON.stringify([before, after]));
    await page.evaluate(() => window.card().click());
    await landed(page);
    check(`${said}: and it opens again`, (await page.evaluate(() => window.moves)) === 1 && page.errors.length === 0, page.errors.join(" | "));
    await context.close();
  },
  /* The movement has been asked for, and its first picture is not taken yet:
     what is on screen is still the page. */
  async "left by Back as its movement begins"(viewport, lang) {
    const { page, context } = await explorer(viewport, lang), said = `${viewport.width}px ${lang}, Back as it begins`;
    const before = await page.evaluate(nothingLeft);
    const frames = await page.evaluate(() => {
      const start = document.startViewTransition;
      return new Promise((ok) => {
        document.startViewTransition = (how) => {
          document.startViewTransition = start;
          const movement = start(how), frames = [], until = performance.now() + 1500;
          history.back();
          const look = () => {
            const sheet = window.front()?.querySelector(".sitter-sheet").getBoundingClientRect();
            frames.push(sheet ? [sheet.x, sheet.y, sheet.width].map(Math.round).join(" ") : "none");
            if (performance.now() < until) requestAnimationFrame(look); else ok([...new Set(frames)]);
          };
          requestAnimationFrame(look);
          return movement;
        };
        window.card().click();
      });
    });
    const after = await page.evaluate(nothingLeft);
    check(`${said}: the page never moved, and nothing of the profile is left`, frames.join() === before.card && JSON.stringify({ ...after, moves: 0 }) === JSON.stringify(before), JSON.stringify([frames, before, after]));
    check(`${said}: no second movement`, after.moves === 1, String(after.moves));
    await page.evaluate(() => { window.moves = 0; window.card().click(); });
    await landed(page);
    check(`${said}: and it opens again`, (await page.evaluate(() => window.moves)) === 1 && page.errors.length === 0, page.errors.join(" | "));
    await context.close();
  },
  async "left by the bar before it is shown"(viewport, lang) {
    const { page, context } = await explorer(viewport, lang), said = `${viewport.width}px ${lang}, the bar at once`;
    await page.evaluate(() => {
      const seen = window.whenMade(() => [...document.querySelectorAll("header nav a[href='/owner/requests'], .workspace-bar a[href='/owner/requests']")].find((a) => a.getClientRects().length).click());
      window.card().click();
      return seen;
    });
    await page.waitForTimeout(1300);
    const after = await page.evaluate(nothingLeft);
    check(`${said}: the tab opens, the profile does not`, after.at.startsWith("/owner/requests") && after.profiles === 0 && page.errors.length === 0, JSON.stringify(after) + page.errors.join(" | "));
    await context.close();
  },
  async "pressed again before it is shown"(viewport, lang) {
    const { page, context } = await explorer(viewport, lang), said = `${viewport.width}px ${lang}, a second press`;
    const before = await page.evaluate(() => history.length);
    await page.evaluate(() => { const seen = window.whenMade(() => { window.card().click(); window.rate().click(); }); window.card().click(); return seen; });
    await landed(page);
    const after = await page.evaluate(() => ({ steps: history.length, moves: window.moves, at: location.search, same: "sameOne" in document.querySelector("[data-profile-id]").dataset }));
    check(`${said}: opens it once`, after.steps === before + 1 && after.moves === 1 && after.same && !/booking/.test(after.at), JSON.stringify([before, after]));
    await context.close();
  },
};

const todo = Object.keys(PARTS).flatMap((name) => [[name, phone, "fr"], [name, desk, "en"], ...(name === "opens" ? [[name, phone, "ar"]] : [])])
  .filter(([name]) => !process.env.E2E_ONLY || name.includes(process.env.E2E_ONLY));
await Promise.all([0, 1, 2].map(async (lane) => {
  for (let i = lane; i < todo.length; i += 3) await PARTS[todo[i][0]](todo[i][1], todo[i][2]).catch((error) => check(`${todo[i][0]} ${todo[i][1].width}px ${todo[i][2]} ran`, false, String(error).slice(0, 300)));
}));
await done();
