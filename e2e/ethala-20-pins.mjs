/* The pins of the map, however many there are (docs/ETHALA-2.0-DESIGN-SYSTEM.md,
   « Fluidity »): the page holds the ones that are seen, and nothing shows it.

   - one that others hide, or that is out of the frame, is not in the page;
   - it comes out from under another, and folds back, as it always did;
   - moved out of the frame and back, it is simply there again;
   - a card chosen in the list opens its pin wherever it was;
   - pins on one spot leave it to spread, and go back to it;
   - Tab goes through them in the list's order, and the one that has the focus
     stays while the map moves. */
import { ACCOUNT, BASE, check, done, isoIn, open, publishedSitter, seedState } from "./lib.mjs";

const state = seedState({ account: ACCOUNT, capabilities: { owner: true, sitter: false }, activeWorkspace: "owner" });
/* Three requests of one commune, for the pet-sitter: three pins on one spot. */
const rex = { name: "Rex", age: "3 ans", sex: "male", notes: "", species: "dog", details: { size: "medium" } };
const beside = seedState({
  account: ACCOUNT, capabilities: { owner: true, sitter: true }, activeWorkspace: "sitter", sitter: publishedSitter(),
  pets: [0, 1, 2].map((i) => ({ ...rex, id: `pet-${i}` })),
  posts: [0, 1, 2].map((i) => ({
    id: `post-${i}`, createdAt: "2026-12-20T10:00:00.000Z", petId: `pet-${i}`, pet: { ...rex, id: `pet-${i}` }, careType: "boarding", dates: { start: isoIn(5 + i), end: isoIn(8 + i) },
    wilayaCode: "alger", communeCode: null, publicLocation: { mode: "administrative" }, ownerName: "Lina K.", status: "open", closedAt: null,
  })),
});
const WIDE = { lang: "fr", viewport: { width: 1440, height: 900 } };
const PHONE = { lang: "fr", viewport: { width: 390, height: 844 }, touch: true };

/* Every frame: each pin that can be seen, how much of it, and where. */
const film = () => {
  const frames = [];
  window.roll = () => { frames.length = 0; };
  window.pins = () => {
    const map = document.querySelector(".map-frame")?.getBoundingClientRect();
    if (!map?.width) return null;
    return Object.fromEntries([...document.querySelectorAll(".map-pin")].map((pin) => {
      const { x, y } = pin.getBoundingClientRect(), style = getComputedStyle(pin.querySelector(".map-pin-body"));
      const inside = x >= map.x && x <= map.right && y >= map.y && y <= map.bottom;
      return [pin.querySelector("[data-pin]").dataset.pin, { x: Math.round(x), y: Math.round(y), inside, opacity: style.visibility === "hidden" ? 0 : Number(style.opacity) }];
    }));
  };
  window.film = (id) => frames.map((frame) => frame[id]).filter(Boolean);
  const see = () => { const now = window.pins(); if (now) frames.push(now); requestAnimationFrame(see); };
  requestAnimationFrame(see);
};

async function explorer(how, path = "/?view=explore") {
  const { page, context } = await open({ state, ...how });
  await page.addInitScript(film);
  await page.goto(BASE + path);
  if (how.touch) {
    await page.locator(".sitter-list > [data-current]").first().waitFor();
    await page.getByRole("radio", { name: "Carte" }).or(page.getByRole("button", { name: "Carte" })).filter({ visible: true }).first().tap();
  }
  await page.locator(".map-pin").first().waitFor({ state: "attached" });
  await page.waitForTimeout(1500);
  const press = (name) => page.getByRole("button", { name, exact: true }).filter({ visible: true }).first().click();
  const during = async (act) => { await page.evaluate(() => window.roll()); await act(); await page.waitForTimeout(1200); };
  const all = () => page.evaluate(() => window.pins());
  const hidden = (pins) => Object.entries(pins).filter(([, pin]) => pin.opacity === 0).map(([id]) => id);
  return { page, context, press, during, all, hidden };
}
const seen = (pins, id) => pins[id]?.opacity > 0;

for (const [said, how] of [["on a computer", WIDE], ["on a phone", PHONE]]) {
  const { page, context, press, during, all, hidden } = await explorer(how);
  const first = await all();
  const total = await page.evaluate(() => Number(document.querySelector("main").textContent.match(/(\d+) pet-sitters?/)?.[1]));
  check(`${said}: as it opens, only the pins that are seen are there`, hidden(first).length === 0 && Object.keys(first).length > 0 && Object.keys(first).length < total, `${Object.keys(first).length} of ${total}, hidden: ${hidden(first).join(" ")}`);

  await during(async () => { await press("Zoomer"); await page.waitForTimeout(600); await press("Zoomer"); });
  const closer = await all();
  const fresh = Object.keys(closer).filter((id) => closer[id].inside && seen(closer, id) && !seen(first, id));
  const out = await page.evaluate((ids) => ids.map((id) => window.film(id)), fresh);
  check(`${said}: closer, one comes out from under another`, fresh.length > 0 && out.every((frames) => frames[0].opacity < 0.5 && frames.at(-1).opacity === 1), JSON.stringify(out.map((frames) => frames.slice(0, 4).map((f) => f.opacity))));
  /* It is held by its place: between two frames it goes no further than its neighbours. */
  const lead = Object.keys(closer).find((id) => closer[id].inside && seen(closer, id) && seen(first, id));
  const kept = await page.evaluate(([a, b]) => { const [x, y] = [window.film(a), window.film(b)], n = Math.min(x.length, y.length); return [x.slice(-n), y.slice(-n)].map((frames) => Math.max(...frames.slice(1).map((f, i) => Math.hypot(f.x - frames[i].x, f.y - frames[i].y)))); }, [fresh[0], lead]);
  check(`${said}: and it is at its own place from the first`, kept[0] <= kept[1] + 40, `${kept.map(Math.round).join(" and ")} px at most in a frame`);
  check(`${said}: nothing hidden is kept`, hidden(closer).length === 0, hidden(closer).join(" "));

  await during(async () => { await press("Dézoomer"); await page.waitForTimeout(600); await press("Dézoomer"); });
  const back = await all();
  const folding = await page.evaluate((ids) => ids.map((id) => window.film(id).map((f) => f.opacity)), fresh);
  check(`${said}: back out, it folds under the other before it goes`, folding.every((line) => line.some((o) => o > 0 && o < 1)) && fresh.length > 0 && fresh.every((id) => !seen(back, id)), JSON.stringify([folding.map((line) => line.slice(-4)), Object.keys(back)]));

  await context.close();
}

{
  const { page, context, press, during, all, hidden } = await explorer(WIDE);
  const map = await page.locator(".map-frame").boundingBox();
  const [x, y] = [map.x + map.width / 2, map.y + map.height / 2];
  const drag = async (by) => {
    await page.mouse.move(x - by / 2, y);
    await page.mouse.down();
    await page.mouse.move(x + by / 2, y, { steps: 6 });
    await page.waitForTimeout(120);
    await page.mouse.up();
  };
  /* Out of the frame, and back. */
  await press("Zoomer");
  await page.waitForTimeout(900);
  const before = await all();
  const one = Object.keys(before).filter((id) => before[id].inside && seen(before, id)).sort((a, b) => before[b].x - before[a].x)[0];
  await drag(600);
  await page.waitForTimeout(1200);
  const gone = await all();
  check("Out of the frame, a pin is not in the page", !gone[one], JSON.stringify(gone));
  await during(() => drag(-600));
  const again = await page.evaluate((id) => window.film(id), one);
  check("Back in it, it is simply there", again.length > 0 && again.every((f) => f.opacity === 1), JSON.stringify(again.slice(0, 3)));

  /* The list opens a pin the map does not hold. */
  await press("Dézoomer");
  await page.waitForTimeout(1200);
  const now = await all(), held = Object.keys(now).filter((id) => seen(now, id));
  const under = await page.evaluate((ids) => [...document.querySelectorAll(".sitter-list [data-row-id]")].map((el) => el.dataset.rowId).find((id) => !ids.includes(id)), held);
  for (let i = 0; i < 12 && (await page.locator(".sitter-list > [data-current]").getAttribute("data-row-id")) !== under; i++) {
    await page.locator(".sitter-list").focus();
    await page.keyboard.press("ArrowDown");
    await page.waitForTimeout(700);
  }
  await during(async () => { await page.locator(`[data-row-id="${under}"] .sitter-sheet`).click({ position: { x: 12, y: 12 } }); await page.waitForTimeout(3500); });
  const chosen = await page.evaluate((id) => {
    const pin = document.querySelector(`[data-pin="${id}"]`), frame = document.querySelector(".map-frame").getBoundingClientRect(), box = pin?.getBoundingClientRect();
    return pin && { open: pin.dataset.open, words: pin.querySelector(".map-pin-words").getBoundingClientRect().width > 40, off: Math.round(box.x + box.width / 2 - frame.x - frame.width / 2), under: "under" in pin.closest(".map-pin").dataset };
  }, under);
  check("A card opens the pin another one hid, in the middle of the map", chosen?.open === "true" && chosen.words && !chosen.under && Math.abs(chosen.off) < 3, JSON.stringify([under, chosen]));
  check("And only what is seen is left", hidden(await all()).length === 0, hidden(await all()).join(" "));
  await context.close();
}

{
  const { page, context, press } = await explorer(WIDE);
  const order = await page.evaluate(() => [...document.querySelectorAll('[data-pin][tabindex="0"], [data-pin]:not([tabindex])')].map((pin) => pin.dataset.pin));
  await page.locator(`[data-pin="${order[0]}"]`).focus();
  const walked = [];
  for (const id of order) { walked.push(await page.evaluate(() => document.activeElement?.dataset.pin)); if (id !== order.at(-1)) await page.keyboard.press("Tab"); }
  check("Tab goes through the pins in the list's order", order.length > 2 && walked.join() === order.join(), walked.join(" "));
  const last = order.at(-1);
  await press("Zoomer");
  await page.locator(`[data-pin="${last}"]`).focus().catch(() => {});
  const had = await page.evaluate(() => document.activeElement?.dataset?.pin ?? null);
  await page.waitForTimeout(1200);
  check("The pin that has the focus keeps it while the map moves", had === null || (await page.evaluate(() => document.activeElement?.dataset?.pin)) === had, had ?? "not in the frame");

  await context.close();
}

{
  /* Pins on one spot: closer until only a spread parts them. */
  const { page, context, during, all } = await explorer({ ...WIDE, state: beside }, "/sitter/feed?show=all");
  for (let i = 0; i < 8 && await page.locator("[data-pin-group]").count() && !(await page.locator(".map-pin[data-spread]").count()); i++) {
    await during(() => page.locator("[data-pin-group]").filter({ visible: true }).first().click());
    await page.waitForTimeout(900);
  }
  const spread = await page.evaluate(() => [...document.querySelectorAll(".map-pin[data-spread] [data-pin]")].map((pin) => pin.dataset.pin));
  check("Three requests of one place spread around it", spread.length === 3, spread.join(" "));
  if (spread.length) {
    const lines = await page.evaluate((ids) => ids.map((id) => window.film(id)), spread);
    const steps = lines.map((frames) => { const from = frames[0], to = frames.at(-1); return { far: Math.round(Math.hypot(to.x - from.x, to.y - from.y)), partway: frames.some((f) => Math.hypot(f.x - from.x, f.y - from.y) > 4 && Math.hypot(f.x - to.x, f.y - to.y) > 4) }; });
    check("Pins on one spot glide out from it", spread.length > 1 && steps.every((s) => s.far > 20 && s.partway), JSON.stringify(steps));
    await page.locator(".map-pin[data-spread] [data-pin]").first().focus();
    await during(() => page.keyboard.press("Escape"));
    const pins = await all();
    const home = await page.evaluate((id) => window.film(id), spread[1]);
    check("And glide back to it, then under one", !seen(pins, spread[1]) && home.some((f) => f.opacity > 0 && f.opacity < 1), JSON.stringify(home.slice(-3)));
  }
  await context.close();
}

await done();
