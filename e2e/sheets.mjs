/* The sheets of a phone: their handle is real. What is checked is what the
   finger feels — the sheet is where it is, in both directions, at each move —
   and what must not be lost: the scroll inside, and an animal being described. */
import { ACCOUNT, BASE, check, done, fingerOn, open, publishedSitter, seedState } from "./lib.mjs";

const only = process.env.E2E_ONLY ? new RegExp(process.env.E2E_ONLY) : /./;
const rex = { id: "pet-rex", name: "Rex", age: "3 ans", sex: "male", notes: "", species: "dog", details: { size: "medium" } };
const both = { account: ACCOUNT, capabilities: { owner: true, sitter: true }, sitter: publishedSitter(), pets: [rex, { ...rex, id: "pet-max", name: "Max" }] };
const owner = seedState({ ...both, activeWorkspace: "owner" });
const sitter = seedState({ ...both, activeWorkspace: "sitter" });

const SHEET = "[data-sheet]";
/* The browser keeps the first pixels of a touch to itself: the sheet is taken
   at this move, and follows one for one from there. */
const CLAIM = 20;
const start = async (path, state = owner, options = {}) => {
  const { page, context } = await open({ lang: "fr", viewport: { width: 390, height: 664 }, touch: true, state, ...options });
  page.setDefaultTimeout(Number(process.env.E2E_TIMEOUT) || 6000);
  await page.goto(BASE + path);
  await page.waitForTimeout(900);
  return { page, context, finger: await fingerOn(page) };
};
const where = (page) => page.evaluate((sel) => {
  const el = document.querySelector(sel);
  if (!el) return null;
  const at = new DOMMatrixReadOnly(getComputedStyle(el).transform).m42;
  const inner = [...el.querySelectorAll("*")].find((x) => x.scrollTop > 0);
  return { y: Math.round(at * 10) / 10, top: Math.round(el.getBoundingClientRect().top), height: el.offsetHeight, scrim: +(+getComputedStyle(document.querySelector("[data-scrim]")).opacity).toFixed(2), scrolled: el.scrollTop || inner?.scrollTop || 0 };
}, SHEET);
const raised = async (page) => { await page.locator(SHEET).waitFor(); await page.waitForFunction((sel) => { const el = document.querySelector(sel); return el && !el.getAnimations().length; }, SHEET); };
/* Thrown: lifted while it moves. A busy computer lifts it late, and a finger
   that rested has thrown nothing (`DECK.rest`): then it is done again. */
const thrown = async (page, finger, y) => {
  for (let tries = 0; tries < 6; tries += 1) {
    await page.evaluate(() => {
      window.rested = 0;
      let last = 0;
      const move = (event) => { last = event.timeStamp; };
      window.addEventListener("touchmove", move, { capture: true, passive: true });
      window.addEventListener("touchend", (event) => { window.rested = event.timeStamp - last; window.removeEventListener("touchmove", move, true); }, { capture: true, once: true });
    });
    await finger.down(195, y);
    for (const d of [10, 50, 100, 150]) { await finger.move(195, y + d); await page.waitForTimeout(12); }
    await finger.lift();
    if (await page.evaluate(() => window.rested < 50)) return;
    await raised(page);
  }
};
const gone = (page) => page.locator(SHEET).waitFor({ state: "detached", timeout: 1500 }).then(() => true, () => false);

/* Every sheet of the two spaces, and how it is opened. */
const sheets = {
  "owner: an animal's profile": [owner, "/", (page) => page.getByRole("button", { name: "Consulter le profil" }).first().click()],
  "owner: add an animal": [owner, "/", (page) => page.getByRole("link", { name: "Ajouter un animal" }).click()],
  "owner: filters": [owner, "/?view=explore", (page) => page.locator("[data-filters-trigger]:visible").first().click()],
  "sitter: filters": [sitter, "/sitter/feed", (page) => page.locator("[data-filters-trigger]:visible").first().click()],
  "sitter: a section of the profile": [sitter, "/sitter/profile", (page) => page.locator('[data-hub-row="services"]').click()],
};

const parts = {
  ...Object.fromEntries(Object.entries(sheets).map(([name, [state, path, press]]) => [name, async () => {
    const { page, finger, context } = await start(path, state);
    await press(page);
    await raised(page);
    const at = await where(page);
    const grip = await page.locator("[data-sheet-grip] > span").boundingBox();
    check(`${name}: a handle, in the middle, at the top`, grip && Math.abs(grip.x + grip.width / 2 - 195) < 1 && grip.y - at.top < 16, JSON.stringify(grip));
    const y = at.top + 12;
    await finger.down(195, y);
    await finger.move(195, y + CLAIM);
    const seen = [];
    for (const d of [40, 160, 70, 220, 30]) { await finger.move(195, y + CLAIM + d); seen.push([d, (await where(page)).y]); }
    check(`${name}: the sheet is where the finger is, both ways`, seen.every(([want, is]) => Math.abs(want - is) < 1), JSON.stringify(seen));
    await finger.move(195, y + CLAIM + at.height / 2);
    const half = await where(page);
    check(`${name}: the page behind clears as it goes`, Math.abs(half.scrim - 0.5) < 0.03, String(half.scrim));
    await finger.move(195, y + CLAIM + 60);
    await page.waitForTimeout(120);
    await finger.lift();
    await raised(page);
    check(`${name}: let go near its place, it comes back`, (await where(page)).y === 0);
    await thrown(page, finger, y);
    check(`${name}: thrown down, it leaves`, await gone(page));
    await page.waitForTimeout(150);
    check(`${name}: the page behind answers again`, await page.evaluate(() => getComputedStyle(document.body).pointerEvents !== "none" && !document.querySelector("[data-scrim]")));
    check(`${name}: no error`, page.errors.length === 0, page.errors.join(" | ").slice(0, 200));
    await context.close();
  }])),

  "scroll": async () => {
    const { page, finger, context } = await start("/?view=explore");
    await page.locator("[data-filters-trigger]:visible").first().click();
    await raised(page);
    const at = await where(page), y = at.top + at.height / 2;
    await finger.down(195, y + 100);
    await finger.glide(195, { y: y - 60, steps: 12 });
    await finger.lift();
    await page.waitForTimeout(500);
    const read = await where(page);
    check("inside, an upward finger reads", read.y === 0 && read.scrolled > 40, JSON.stringify(read));
    await finger.down(195, y);
    await finger.glide(195, { y: y + 30, steps: 6 });
    const back = await where(page);
    await finger.lift();
    check("a downward one brings back what was scrolled, not the sheet", back.y === 0 && back.scrolled < read.scrolled, JSON.stringify(back));
    await page.evaluate(() => document.querySelectorAll("[data-sheet], [data-sheet] *").forEach((el) => { el.scrollTop = 0; }));
    await page.waitForTimeout(200);
    await finger.down(195, y);
    await finger.glide(195, { y: y + 90, steps: 8 });
    const pulled = await where(page);
    check("with nothing left above, the same finger takes the sheet", pulled.y > 60, JSON.stringify(pulled));
    await finger.cancel();
    await raised(page);
    check("a touch taken away by the system puts it back", (await where(page)).y === 0);
    await context.close();
  },

  /* A press sends the sheet away quickly; what it covered comes back evenly.
     Kept to the sheet's place, the veil gave the bar at the top back in 80 ms. */
  ...Object.fromEntries(Object.entries(sheets).map(([name, [state, path, press]]) => [`veil, ${name}`, async () => {
    const { page, context } = await start(path, state);
    const film = (act) => page.evaluate(async ([sel, act]) => {
      const seen = [], from = performance.now();
      if (act) [...document.querySelectorAll(`${sel} button`)].find((b) => /^(Fermer|Quitter|Annuler)/.test(b.getAttribute("aria-label") ?? b.textContent.trim())).click();
      for (let last = 0; performance.now() - from < 1600;) {
        /* Once the frame is done: what moves it may be heard after this. */
        const now = await new Promise((ok) => requestAnimationFrame((at) => setTimeout(ok, 0, at)));
        const el = document.querySelector(sel), veil = document.querySelector("[data-scrim]");
        if (el && veil) seen.push({ took: last ? now - last : 0, down: new DOMMatrixReadOnly(getComputedStyle(el).transform).m42 / el.offsetHeight, veil: +getComputedStyle(veil).opacity });
        else if (seen.length) break;
        last = now;
      }
      return seen;
    }, [SHEET, act]);
    /* An even veil moves by a twentieth in a frame of 60 Hz. Over three frames:
       read between two, the browser's clock may already be at the next. */
    const harsh = (seen) => Math.max(...seen.slice(3).map((f, i) => Math.abs(f.veil - seen[i].veil) / Math.max(3, seen.slice(i + 1, i + 4).reduce((ms, one) => ms + one.took, 0) / 16.7)));
    const opening = film(false);
    await press(page);
    const rise = await opening;
    await raised(page);
    const fall = await film(true);
    /* Tied to the sheet, the veil and the way done always make one. */
    const behind = Math.max(...fall.filter((f) => f.down > 0.6 && f.down < 0.99).map((f) => f.veil + f.down - 1)), end = fall[fall.length - 1];
    const say = (seen) => seen.map((f) => `${f.down.toFixed(2)}/${f.veil.toFixed(2)}`).join(" ").slice(0, 260);
    check(`${name}: closing, the veil clears after the sheet has left`, behind > 0.35, `${behind.toFixed(2)}: ${say(fall)}`);
    check(`${name}: evenly, down to nothing`, harsh(fall) < 0.085 && end.veil < 0.25, `${harsh(fall).toFixed(3)}, ends at ${end.veil.toFixed(2)}`);
    check(`${name}: opening, it darkens evenly too`, harsh(rise) < 0.085, `${harsh(rise).toFixed(3)}: ${say(rise)}`);
    await context.close();
  }])),

  "caught": async () => {
    const { page, finger, context } = await start("/");
    await page.getByRole("button", { name: "Consulter le profil" }).first().click();
    await page.locator(SHEET).waitFor();
    await page.waitForTimeout(90);
    const box = await where(page);
    /* Read as the finger lands, before the sheet hears it, and after. */
    await page.evaluate(() => {
      const veil = () => +getComputedStyle(document.querySelector("[data-scrim]")).opacity;
      window.addEventListener("touchstart", () => { window.caught = [veil()]; requestAnimationFrame(() => window.caught.push(veil())); }, { capture: true, once: true });
    });
    await finger.down(195, 640);
    const held = await where(page);
    await page.waitForTimeout(120);
    const still = await where(page);
    check("caught while it rises, it stops under the finger", held.y > 1 && still.y === held.y, JSON.stringify({ box: box.y, held: held.y, still: still.y }));
    const caught = await page.evaluate(() => window.caught);
    check("the veil stops with it, as it was", Math.abs(caught[0] - caught[1]) < 0.02 && still.scrim === held.scrim && held.scrim < 1, JSON.stringify({ caught, held: held.scrim, still: still.scrim }));
    await finger.lift();
    await raised(page);
    check("and goes on to its place", (await where(page)).y === 0);
    await page.keyboard.press("Escape");
    await page.waitForTimeout(80);
    await page.getByRole("button", { name: "Consulter le profil" }).first().click();
    await raised(page);
    check("opened again while it leaves, it turns back", (await where(page)).y === 0 && (await page.locator(SHEET).count()) === 1);
    await context.close();
  },

  "unsaved": async () => {
    const { page, finger, context } = await start("/?panel=add");
    await raised(page);
    await page.getByRole("radio", { name: "Chat" }).or(page.getByRole("button", { name: "Chat" })).first().click();
    await page.waitForTimeout(400);
    const at = await where(page);
    await finger.down(195, at.top + 12);
    for (const d of [10, 60, 120, 200]) { await finger.move(195, at.top + 12 + d); await page.waitForTimeout(12); }
    await finger.lift();
    await page.getByRole("alertdialog").waitFor();
    await page.waitForTimeout(600);
    check("an animal being described: it asks, and the sheet is back in its place", (await where(page)).y === 0 && (await page.locator(SHEET).count()) === 1);
    await context.close();
  },

  "welcome": async () => {
    const { page, finger, context } = await start("/welcome", undefined, { state: null });
    await page.evaluate(() => document.getElementById("journeys").scrollIntoView({ behavior: "instant" }));
    await page.locator(".welcome-footer[data-peek]").waitFor();
    await page.waitForTimeout(700);
    const body = () => page.evaluate(() => {
      const el = document.querySelector(".welcome-footer-body"), scrim = getComputedStyle(document.querySelector(".welcome-footer-scrim"));
      return { top: Math.round(el.getBoundingClientRect().top * 10) / 10, height: el.offsetHeight, shown: getComputedStyle(el).visibility === "visible", scrim: scrim.visibility === "visible" ? +(+scrim.opacity).toFixed(2) : 0, still: !el.getAnimations().length };
    });
    const landed = async () => { await page.waitForFunction(() => !document.querySelector(".welcome-footer").hasAttribute("data-moving")); return body(); };
    const bar = await page.locator(".welcome-footer-bar").boundingBox();
    const low = await body(), y = bar.y + 22, raisedTop = bar.y - low.height;
    check("welcome: lowered, the footer is out of sight", !low.shown && low.scrim === 0, JSON.stringify(low));
    await finger.down(195, y);
    await finger.move(195, y - CLAIM);
    const from = (await body()).top, seen = [];
    for (const d of [40, 180, 90, 240]) { await finger.move(195, y - CLAIM - d); const at = await body(); seen.push([d, Math.round((from - at.top) * 10) / 10, at.scrim]); }
    check("welcome: drawn up from its bar, it follows the finger both ways", seen.every(([want, is]) => Math.abs(want - is) < 1), JSON.stringify(seen));
    await finger.lift();
    const up = await landed();
    check("welcome: let go past its share, it is raised", Math.abs(up.top - raisedTop) < 1 && up.scrim === 1, JSON.stringify(up));
    await finger.down(195, up.top + 20);
    for (const d of [20, 80, 160, 240]) { await finger.move(195, up.top + 20 + d); await page.waitForTimeout(8); }
    await finger.lift();
    const down = await landed();
    check("welcome: thrown down, it goes back under its bar", !down.shown && down.scrim === 0 && (await page.locator(".welcome-footer-body").getAttribute("inert")) !== null, JSON.stringify(down));
    await page.locator(".welcome-footer-handle").click();
    check("welcome: the handle still raises it", Math.abs((await landed()).top - raisedTop) < 1 && (await page.locator(".welcome-footer-handle").getAttribute("aria-expanded")) === "true");
    await page.touchscreen.tap(195, 60);
    check("welcome: a tap on the page lowers it", !(await landed()).shown);
    await page.locator(".welcome-footer-handle").click();
    await page.waitForTimeout(80);
    await page.locator(".welcome-footer-handle").click();
    check("welcome: pressed again on its way, it turns back", !(await landed()).shown);
    check("welcome: no error", page.errors.length === 0, page.errors.join(" | ").slice(0, 200));
    await context.close();
  },

  /* (Added 2026-12-28.) A sheet is built after the press that asks for it, in
     pieces the page can be drawn between, and rises once it is whole. What a
     person does meanwhile counts: closed before it was there, it never comes. */
  "built": async () => {
    for (const [name, [state, path, press]] of Object.entries(sheets)) {
      const { page, context } = await start(path, state);
      const left = () => page.evaluate((sel) => ({ sheets: document.querySelectorAll(sel).length, veils: document.querySelectorAll("[data-scrim]").length, locked: document.body.hasAttribute("data-scroll-locked"), hidden: document.getElementById("root").getAttribute("aria-hidden") === "true", dead: getComputedStyle(document.body).pointerEvents === "none" }), SHEET);
      const nothing = { sheets: 0, veils: 0, locked: false, hidden: false, dead: false };
      /* What there is when the press has been heard, and what the sheet rises from. */
      await page.evaluate((sel) => {
        window.heard = null; window.rises = 0; window.travels = [];
        document.addEventListener("click", () => queueMicrotask(() => { window.heard = !!document.querySelector(sel); }), { once: true });
        const real = Element.prototype.animate;
        Element.prototype.animate = function (frames, timing) { if (this.matches?.(sel)) { window.rises += 1; window.travels.push(String(frames[0].transform)); } return real.call(this, frames, timing); };
      }, SHEET);
      await press(page);
      await raised(page);
      check(`${name}: the press is heard before the sheet is built`, await page.evaluate(() => window.heard) === false);
      const height = await page.evaluate((sel) => document.querySelector(sel).offsetHeight, SHEET);
      const rises = await page.evaluate(() => ({ rises: window.rises, travels: window.travels }));
      check(`${name}: it rises once, from the edge`, rises.rises === 1 && rises.travels[0] === `translate3d(0,${height}px,0)`, JSON.stringify(rises));
      check(`${name}: the focus is in it`, await page.evaluate((sel) => document.querySelector(sel).contains(document.activeElement), SHEET));
      await page.keyboard.press("Escape");
      check(`${name}: closed`, await gone(page));

      for (const wait of [0, 30, 90]) {
        const deep = await page.evaluate(() => history.state?.idx ?? 0);
        await press(page);
        if (wait) await page.waitForTimeout(wait);
        /* By the browser's Back where opening it was a step of the history. */
        const stepped = await page.evaluate((was) => { const further = (history.state?.idx ?? 0) > was; if (further) history.back(); return further; }, deep);
        if (!stepped) await page.keyboard.press("Escape");
        await page.waitForTimeout(900);
        const after = await left();
        check(`${name}: closed ${wait} ms after the press, nothing is left`, JSON.stringify(after) === JSON.stringify(nothing), JSON.stringify(after));
      }
      /* The very moment it is there, before the dialog has begun to listen. */
      await page.evaluate((sel) => new MutationObserver((_, watch) => {
        if (!document.querySelector(sel)) return;
        watch.disconnect();
        document.activeElement.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
      }).observe(document.body, { childList: true }), SHEET);
      await press(page);
      await page.waitForTimeout(900);
      const caught = await left();
      check(`${name}: closed as it appears, nothing is left`, JSON.stringify(caught) === JSON.stringify(nothing), JSON.stringify(caught));
      await press(page);
      await raised(page);
      check(`${name}: and it opens again`, (await where(page)).y === 0 && (await left()).sheets === 1);
      check(`${name}: no error`, page.errors.length === 0, page.errors.join(" | "));
      await context.close();
    }
  },

  /* Seen in Safari's engine only: run it with `E2E_BROWSER=webkit` too. */
  "still": async () => {
    const { page, context } = await open({ lang: "fr", viewport: { width: 390, height: 664 }, touch: true, state: owner, reducedMotion: "reduce" });
    await page.goto(BASE + "/");
    await page.waitForTimeout(900);
    await page.getByRole("button", { name: "Consulter le profil" }).first().click();
    await raised(page);
    /* Whatever puts it away writes the veil's last value: nothing may start
       from the one before it, or the page is covered again for a moment. */
    const { seen: veils, answers } = await page.evaluate(async (sel) => {
      const veil = document.querySelector("[data-scrim]"), seen = [];
      const read = () => { if (veil.isConnected) seen.push(+(+getComputedStyle(veil).opacity).toFixed(2)); };
      new MutationObserver(read).observe(veil, { attributes: true, attributeFilter: ["style"] });
      [...document.querySelectorAll(`${sel} button`)].find((b) => /^Fermer/.test(b.getAttribute("aria-label") ?? b.textContent.trim())).click();
      let answers = null;
      /* (Updated 2026-12-28.) With less movement the veil lasts 150 ms, as long
         as the page waits to answer: which of the two is first is chance. What
         a person feels is when it answers. */
      for (const from = performance.now(); (veil.isConnected || answers === null) && performance.now() - from < 900;) {
        await new Promise((ok) => requestAnimationFrame(() => setTimeout(ok, 0)));
        read();
        if (answers === null && document.getElementById("root").contains(document.elementFromPoint(innerWidth / 2, 30))) answers = Math.round(performance.now() - from);
      }
      return { seen, answers };
    }, SHEET);
    check("closing, the page behind answers at once", answers !== null && answers < 400, `${answers} ms`);
    check("closed, the veil only clears", veils.length > 1 && veils.every((v, i) => i === 0 || v <= veils[i - 1] + 0.01), veils.join(" "));
    await context.close();
  },

  "calm": async () => {
    const { page, finger, context } = await start("/", owner, { reducedMotion: "reduce" });
    await page.getByRole("button", { name: "Consulter le profil" }).first().click();
    await page.locator(SHEET).waitFor();
    const moved = await page.evaluate(async (sel) => { let far = 0; for (let i = 0; i < 12; i++) { await new Promise(requestAnimationFrame); const el = document.querySelector(sel); if (el) far = Math.max(far, new DOMMatrixReadOnly(getComputedStyle(el).transform).m42); } return far; }, SHEET);
    check("less movement: it appears in its place", moved === 0, String(moved));
    const at = await where(page);
    await finger.down(195, at.top + 12); await finger.move(195, at.top + 12 + CLAIM); await finger.move(195, at.top + 12 + CLAIM + 120);
    check("and still follows a finger", Math.abs((await where(page)).y - 120) < 1);
    await finger.cancel();
    await context.close();
  },
};

/* Each has its own browser context: several at once. */
const queue = Object.entries(parts).filter(([name]) => only.test(name));
await Promise.all(Array.from({ length: Number(process.env.E2E_WORKERS) || 3 }, async () => {
  for (let next = queue.shift(); next; next = queue.shift()) {
    try { await next[1](); } catch (error) { check(`${next[0]} ran to its end`, false, String(error).split("\n").slice(0, 3).join(" ")); }
  }
}));
await done();
