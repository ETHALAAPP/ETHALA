/* A stack of cards costs what it shows, not what it holds — and nobody can
   tell. Sixty animals: a card is made as the stack comes near it, every one of
   them is reached by the same gestures, the whole stack is laid out by its
   tallest card wherever that one is, and its place and the total are said.
   Written before the change, 2026-12-28. */
import { record } from "./bench/trace.mjs";
import { ACCOUNT, BASE, check, clean, done, open, seedState } from "./lib.mjs";

const MANY = 60, TALLEST = 41;
const pets = Array.from({ length: MANY }, (_, i) => ({
  id: `pet-${i}`, name: `Animal ${i + 1}`, age: "3 ans", sex: i % 2 ? "male" : "female", species: ["dog", "cat", "rabbit"][i % 3], photoUrl: null, kindId: null,
  /* One long note among short ones, out of sight and out of reach at first. */
  notes: i === TALLEST ? "Très attaché à ses habitudes, il lui faut deux longues promenades par jour, un coin calme et beaucoup de patience avec les inconnus. ".repeat(2) : `Note ${i + 1}`,
  details: { size: "medium", neutered: "yes", goodWithDogs: "yes", goodWithCats: "yes", goodWithChildren: "yes", walksPerDay: 2, leashNotes: "" }, care: { feeding: "", medication: "", vet: "", emergencyContact: "" },
}));
const state = seedState({ account: ACCOUNT, pets, capabilities: { owner: true, sitter: false } });

const cards = ".deck-pane:not([data-beside]) .sitter-list > li, main > div:not(.deck) .sitter-list > li";
const front = (page) => page.locator(".sitter-list > [data-current]").first();
const at = async (page) => Number((await front(page).getAttribute("data-row-id")).split("-")[1]);
const layout = (page) => page.evaluate(() => {
  const list = [...document.querySelectorAll(".sitter-list")].find((el) => !el.closest("[data-beside]"));
  const shown = [...list.children].filter((el) => getComputedStyle(el).opacity !== "0");
  const front = list.querySelector("[data-current]"), r = front.getBoundingClientRect();
  return { center: list.style.getPropertyValue("--loop-center"), stage: list.style.height, middle: Math.round((r.top + r.bottom) / 2), shown: shown.length, made: list.children.length };
});
/** From now, at every frame: how many cards show, and whether one covers the
    middle of the stage. */
const watch = (page) => page.evaluate(() => {
  const list = [...document.querySelectorAll(".sitter-list")].find((el) => !el.closest("[data-beside]"));
  const seen = { frames: 0, least: 99, empty: 0, most: 0 };
  let on = true;
  const look = () => {
    if (!on) return;
    seen.frames++;
    const boxes = [...list.children].filter((el) => el.style.opacity !== "0").map((el) => el.getBoundingClientRect());
    seen.least = Math.min(seen.least, boxes.length);
    seen.most = Math.max(seen.most, list.children.length);
    const stage = list.getBoundingClientRect(), middle = stage.top + parseFloat(list.style.getPropertyValue("--loop-center"));
    if (!boxes.some((r) => r.top <= middle && r.bottom >= middle)) seen.empty++;
    requestAnimationFrame(look);
  };
  requestAnimationFrame(look);
  window.__seen = () => { on = false; return seen; };
});

for (const [where, viewport, touch, lang] of [["phone", { width: 390, height: 844 }, true, "fr"], ["phone, Arabic", { width: 390, height: 844 }, true, "ar"], ["desktop", { width: 1440, height: 900 }, false, "en"]]) {
  const { page, context } = await open({ viewport, touch, lang, state });
  await page.goto(BASE + "/");
  await front(page).waitFor();
  await page.waitForTimeout(900);
  const status = async () => clean(await page.locator(".sitter-list + [aria-live]").first().textContent());

  const start = await layout(page);
  check(`${where}: far cards are not made`, start.made < 20 && start.made >= 5, `${start.made} of ${MANY}`);
  check(`${where}: the front card says its place and the total`, (await front(page).getAttribute("aria-posinset")) === "1" && (await front(page).getAttribute("aria-setsize")) === String(MANY), `${await front(page).getAttribute("aria-posinset")} / ${await front(page).getAttribute("aria-setsize")}`);
  check(`${where}: …and so does what is announced`, /Animal 1, 1 \/ 60$/.test(await status()), await status());

  /* The keyboard, one card at a time, faster than the stack comes to rest. */
  await page.locator(".sitter-list").first().focus();
  await watch(page);
  for (let i = 0; i < 12; i++) { await page.keyboard.press("ArrowDown"); await page.waitForTimeout(60); }
  await page.waitForTimeout(1200);
  let seen = await page.evaluate(() => window.__seen());
  check(`${where}: twelve arrows, twelve cards`, (await at(page)) === 12, `${await at(page)}`);
  check(`${where}: …never an empty stack on the way`, seen.empty === 0 && seen.least >= 3, JSON.stringify(seen));
  check(`${where}: …announced as the thirteenth`, /Animal 13, 13 \/ 60$/.test(await status()) && (await front(page).getAttribute("aria-posinset")) === "13", await status());
  const middle = await layout(page);
  check(`${where}: the stack is laid out by its tallest card, made or not`, middle.center === start.center && middle.stage === start.stage, `${start.center} → ${middle.center}`);
  check(`${where}: still as few cards`, middle.made < 20, `${middle.made}`);

  /* A hard throw: many cards, every one of them there as it passes. */
  if (touch) {
    const session = await context.newCDPSession(page);
    const finger = (type, y) => session.send("Input.dispatchTouchEvent", { type, touchPoints: y ? [{ x: 160, y }] : [] });
    const throwUp = async () => {
      await finger("touchStart", 640);
      for (let y = 560; y > 100; y -= 90) { await finger("touchMove", y); await page.waitForTimeout(8); }
      await finger("touchEnd");
    };
    const before = await at(page);
    await watch(page);
    await throwUp();
    await page.waitForTimeout(2200);
    seen = await page.evaluate(() => window.__seen());
    const after = await at(page);
    check(`${where}: a throw goes several cards along`, after - before >= 5, `${before} → ${after}`);
    check(`${where}: …with no hole on the way`, seen.empty === 0 && seen.least >= 3, JSON.stringify(seen));
    check(`${where}: …and lets go of the cards it left`, (await layout(page)).made < 20, `${(await layout(page)).made}, ${seen.most} at most`);
  }

  /* Straight to a card far away. */
  await watch(page);
  await page.evaluate(() => { history.pushState({ idx: 1 }, "", "/?animal=pet-55"); dispatchEvent(new PopStateEvent("popstate", { state: { idx: 1 } })); });
  await page.waitForTimeout(1800);
  seen = await page.evaluate(() => window.__seen());
  check(`${where}: straight to a card far away`, (await at(page)) === 55 && (await front(page).getAttribute("aria-posinset")) === "56", `${await at(page)}`);
  check(`${where}: …never an empty stack on the way`, seen.empty === 0, JSON.stringify(seen));
  check(`${where}: …no more cards than before`, seen.most < 30, `${seen.most} at most`);
  await page.keyboard.press("Escape");
  await page.waitForTimeout(900);
  const far = await layout(page);
  check(`${where}: …at the same place as the first`, far.center === start.center && Math.abs(far.middle - start.middle) <= 1, `${start.middle} → ${far.middle}`);

  /* The last card is an end, and a reload of the page starts from the first. */
  await page.locator(".sitter-list").first().focus();
  for (let i = 0; i < 6; i++) { await page.keyboard.press("ArrowDown"); await page.waitForTimeout(350); }
  await page.waitForTimeout(700);
  check(`${where}: the last card is an end`, (await at(page)) === MANY - 1, `${await at(page)}`);
  const end = await layout(page);
  check(`${where}: …with the cards before it behind it`, end.shown >= 3 && end.made < 20, JSON.stringify(end));
  check(`${where}: no error`, page.errors.length === 0, page.errors.slice(0, 2).join(" | "));
  await context.close();
}

/* A card that arrives is the only one worked out (added 2026-12-28). A rule of
   the form « what follows a brother » made the browser go over every element of
   every card each time one was added or taken away, in the middle of a throw. */
{
  const { page, context } = await open({ viewport: { width: 390, height: 844 }, touch: true, lang: "fr", state });
  await page.goto(BASE + "/");
  await front(page).waitFor();
  await page.waitForTimeout(1500);
  const whole = await page.evaluate(() => [...document.querySelectorAll(".sitter-list")].find((el) => !el.closest("[data-beside]")).querySelectorAll("*").length);
  const session = await context.newCDPSession(page), root = await context.browser().newBrowserCDPSession();
  const finger = (type, y) => session.send("Input.dispatchTouchEvent", { type, touchPoints: y ? [{ x: 160, y }] : [] });
  const events = await record(root, page, async () => {
    for (let turn = 0; turn < 3; turn++) {
      await finger("touchStart", 640);
      for (let i = 1; i <= 5; i++) { await finger("touchMove", 640 - 76 * i); await page.waitForTimeout(8); }
      await finger("touchEnd");
      await page.waitForTimeout(1500);
    }
  });
  const passes = events.filter((e) => e.name === "UpdateLayoutTree" && e.ph === "X").map((e) => e.args.elementCount ?? 0);
  check("a throw brings new cards", (await at(page)) >= 6, `${await at(page)}`);
  check("…and never has the whole stack worked out again", passes.length > 5 && Math.max(...passes) < whole, `at most ${Math.max(...passes)} elements at once, the stack has ${whole}`);
  await context.close();
}

/* On a slow phone (added 2026-12-28): the movement is the browser's, and goes on
   whatever the page does. A card that is late is made between two frames, never
   in one: there it reached the screen no sooner, and held it twice as long.
   (Under the finger it cannot wait: only what follows is counted.) */
{
  const { page, context } = await open({ viewport: { width: 390, height: 844 }, touch: true, lang: "fr", state });
  await page.addInitScript(() => {
    let inFrame = false;
    const ask = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (run) => ask((time) => { inFrame = true; try { run(time); } finally { inFrame = false; } });
    window.__made = { inFrame: 0, between: 0 };
    for (const name of ["insertBefore", "appendChild"]) {
      const real = Node.prototype[name];
      Node.prototype[name] = function (...args) {
        if (window.__thrown && this.matches?.(".sitter-list:not([data-dragging])")) window.__made[inFrame ? "inFrame" : "between"]++;
        return real.apply(this, args);
      };
    }
  });
  await page.goto(BASE + "/");
  await front(page).waitFor();
  await page.waitForTimeout(1500);
  const session = await context.newCDPSession(page);
  const finger = (type, y) => session.send("Input.dispatchTouchEvent", { type, touchPoints: y ? [{ x: 160, y }] : [] });
  /* Slowed as the finger lifts: before, the finger itself would be slower. */
  await finger("touchStart", 640);
  for (let i = 1; i <= 5; i++) { await finger("touchMove", 640 - 76 * i); await page.waitForTimeout(8); }
  await page.evaluate(() => { window.__thrown = true; });
  await finger("touchEnd");
  await session.send("Emulation.setCPUThrottlingRate", { rate: 6 });
  await page.waitForTimeout(3500);
  await session.send("Emulation.setCPUThrottlingRate", { rate: 1 });
  await page.waitForTimeout(500);
  const made = await page.evaluate(() => window.__made), here = await at(page);
  check("a slow phone: a throw still goes several cards along", here >= 6 && made.between + made.inFrame >= 6, `card ${here}, ${JSON.stringify(made)}`);
  check("…and makes none of them in a frame", made.inFrame === 0, JSON.stringify(made));
  const rest = await page.evaluate(() => {
    const list = [...document.querySelectorAll(".sitter-list")].find((el) => !el.closest("[data-beside]")), front = list.querySelector("[data-current]");
    const z = (el) => Number(el.style.zIndex || 0), shown = [...list.children].filter((el) => getComputedStyle(el).opacity !== "0" && getComputedStyle(el).visibility !== "hidden");
    return { fronts: list.querySelectorAll("[data-current]").length, inert: front.inert, highest: shown.every((el) => el === front || z(el) < z(front)), shown: shown.length };
  });
  check("…and stops on one front card, above the others, that answers", rest.fronts === 1 && !rest.inert && rest.highest && rest.shown >= 3, JSON.stringify(rest));
  await context.close();
}
await done();
