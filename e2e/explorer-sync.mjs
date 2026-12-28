/* The Explorer of both spaces (owner: pet-sitters, sitter: requests): the map
   pins and the card stack are one selection, kept with the screen.
   SHOTS=<dir> also writes what it looks like. */
import { ACCOUNT, BASE, check, clean, done, isoIn, open, publishedSitter, seedState } from "./lib.mjs";

const shots = process.env.SHOTS;
/* `node e2e/explorer-sync.mjs owner` runs one space; both without it. */
const only = process.argv[2];
const wanted = ([space]) => !only || space === only;
const settle = (page, ms = 1700) => page.waitForTimeout(ms);
const shot = (page, name) => shots && page.screenshot({ path: `${shots}/${name}.png` });

const rex = { id: "pet-rex", name: "Rex", age: "3 ans", sex: "male", notes: "", species: "dog", details: { size: "medium", neutered: "yes", goodWithDogs: "yes", goodWithCats: "unknown", goodWithChildren: "yes", walksPerDay: 2, leashNotes: "" }, care: { feeding: "", medication: "", vet: "", emergencyContact: "" } };
const owner = seedState({ account: ACCOUNT, pets: [rex], capabilities: { owner: true, sitter: false } });
const PHOTO = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";
const sitter = seedState({ account: ACCOUNT, pets: [rex], capabilities: { owner: true, sitter: true }, activeWorkspace: "sitter", sitter: publishedSitter() });

const front = (page) => page.locator(".sitter-list > [data-current]").getAttribute("data-row-id");
const pinOf = (page, id) => page.locator(`[data-pin="${id}"]`);
const openPin = (page) => page.locator('[data-pin][data-open="true"]');

for (const [space, state, path, icon] of [
  ["owner", owner, "/?view=explore", "img.sitter-pin"],
  ["sitter", sitter, "/sitter/feed?show=all", "[data-portrait] img"],
].filter(wanted)) {
  const { page, context } = await open({ viewport: { width: 1440, height: 900 }, lang: "fr", state });
  await page.goto(BASE + path);
  await page.locator("[data-pin]:not([aria-hidden])").first().waitFor();
  await settle(page, 900);

  const cards = await page.locator(".sitter-list > li").evaluateAll((els) => els.map((el) => el.dataset.rowId));
  const lone = await page.locator("[data-pin]:not([data-pin-group]):not([tabindex='-1'])").evaluateAll((els) => els.map((el) => el.dataset.pin));
  /* Updated 2026-12-28: the page holds the pins that are seen. One that hides
     others says how many they are with it: together, they are every card. */
  const pins = await page.locator("[data-pin]").evaluateAll((els) => els.map((el) => Number(el.querySelector(".map-pin-count")?.textContent ?? 1)));
  check(`${space}: every card is on the map`, pins.reduce((sum, count) => sum + count, 0) === cards.length, `${pins.join(" + ")} for ${cards.length}`);
  check(`${space}: each pin holds its ${icon}`, (await page.locator(`[data-pin] .map-pin-art ${icon}`).count()) === pins.length);
  check(`${space}: closed pins show no words`, await pinOf(page, lone[0]).evaluate((el) => el.offsetWidth) <= 46);
  check(`${space}: pin fill matches the food-provided yellow`, await page.locator("#map-pin-yellow feFlood")
    .evaluate(el => getComputedStyle(el).floodColor === "rgb(247, 202, 124)" /* Updated in ETHALA 2.0: Soft Amber #F7CA7C */));
  if (space === "sitter") {
    check("pins use the same species and framing as illustrated cards", await page.locator("[data-pin]").evaluateAll(pins => pins.every(pin => {
      const portrait = pin.querySelector("[data-portrait]");
      const card = document.querySelector(`[data-row-id="${pin.dataset.pin}"] [data-portrait]`);
      const image = portrait?.querySelector("img");
      return image?.naturalWidth && getComputedStyle(image).objectFit === "contain"
        && (!card || (card.dataset.portrait === portrait.dataset.portrait
          && getComputedStyle(card.querySelector("img")).scale === getComputedStyle(image).scale))
        && getComputedStyle(pin.querySelector(".map-pin-art"), "::before").backgroundImage.includes("animal-pin");
    })));
  }
  await shot(page, `${space}-0`);

  /* Pin → camera, words, card. */
  const target = lone.find((id) => id !== cards[0]) ?? lone[0];
  await pinOf(page, target).click();
  await page.waitForTimeout(150);
  await shot(page, `${space}-1-moving`);
  await settle(page);
  check(`${space}: a pin opens on the name and the place`, (await openPin(page).getAttribute("data-pin")) === target && await pinOf(page, target).evaluate((el) => el.offsetWidth) > 90, `${clean(await pinOf(page, target).innerText()).replace(/\n/g, " | ")} ${await pinOf(page, target).evaluate((el) => el.offsetWidth)}px`);
  check(`${space}: its card comes to the front`, (await front(page)) === target);
  const box = await pinOf(page, target).boundingBox();
  const frame = await page.locator("[data-pin-layer]").boundingBox();
  check(`${space}: the camera centres the open pin`, Math.abs(box.x + box.width / 2 - frame.x - frame.width / 2) < 12 && Math.abs(box.y + box.height - frame.y - frame.height / 2) < 14);
  await shot(page, `${space}-2-open`);

  /* Card → pin: the arrow brings another card, a click on it does the same. */
  if (cards.length > 1) {
    await page.locator(".sitter-list").focus();
    await page.keyboard.press("ArrowDown");
    await settle(page);
    const next = await front(page);
    const still = await pinOf(page, target).boundingBox();
    check(space + ": scrolling leaves the camera and selection alone", next !== target && (await openPin(page).getAttribute("data-pin")) === target && Math.hypot(still.x-box.x, still.y-box.y)<2);
    await shot(page, `${space}-3-next`);

    /* Rapid changes of mind: the last one wins, nothing piles up. */
    for (const key of ["ArrowDown", "ArrowDown", "ArrowUp", "ArrowDown"]) { await page.keyboard.press(key); await page.waitForTimeout(60); }
    await settle(page, 2200);
    check(space + ": rapid scrolling keeps the selection", await openPin(page).getAttribute("data-pin") === target);
    const chosen = await front(page);
    if (chosen !== target) {
      await page.locator('[data-row-id="' + chosen + '"] h2 button').click();
      await settle(page);
      check(space + ": explicit card click moves the map", await openPin(page).getAttribute("data-pin") === chosen);
    }
  }

  /* Leaving and coming back by the bar: the same card, pin and camera. */
  const kept = await openPin(page).getAttribute("data-pin");
  const at = await pinOf(page, kept).boundingBox();
  const canvas = await page.locator(".maplibregl-canvas").evaluate((el) => { el.dataset.mark = "1"; return true; });
  await page.locator("header nav a").nth(3).click();
  await page.waitForURL(/\/account/);
  await settle(page, 700);
  await page.locator("header nav a").first().click();
  await page.locator("[data-pin]:not([aria-hidden])").first().waitFor();
  await settle(page, 900);
  const back = await pinOf(page, kept).boundingBox();
  check(`${space}: coming back, the selection and its card are the same`, (await openPin(page).getAttribute("data-pin")) === kept && (await front(page)) === kept);
  check(`${space}: coming back, the camera has not moved`, back && Math.hypot(back.x - at.x, back.y - at.y) < 3, back ? `${Math.round(back.x - at.x)},${Math.round(back.y - at.y)}` : "no pin");
  check(`${space}: the map instance is the same one`, canvas && await page.locator('.maplibregl-canvas[data-mark="1"]').count() === 1);
  await shot(page, `${space}-4-back`);

  /* A reload too, from storage. */
  await page.reload();
  await page.locator("[data-pin]:not([aria-hidden])").first().waitFor();
  await settle(page, 1200);
  check(`${space}: a reload finds it again`, (await openPin(page).getAttribute("data-pin").catch(() => null)) === kept);

  /* The map itself lets go. */
  const layer = await page.locator("[data-pin-layer]").boundingBox();
  await page.mouse.click(layer.x + 30, layer.y + layer.height - 60);
  await page.waitForTimeout(400);
  check(`${space}: a tap on the map closes the pin`, (await openPin(page).count()) === 0);
  check(`${space}: no error`, page.errors.length === 0, page.errors.slice(0, 2).join(" | "));
  await context.close();
}

/* The photograph stays on the card; the pin keeps the species' picture. */
if (only !== "owner") {
  const post = { id: "post-own", createdAt: "2026-12-20T10:00:00.000Z", petId: "pet-rex", pet: { ...rex, care: undefined }, careType: "boarding", dates: { start: isoIn(5), end: isoIn(8) }, wilayaCode: "alger", communeCode: null, publicLocation: { mode: "administrative" }, ownerName: "Lina K.", status: "open", closedAt: null };
  const { page, context } = await open({ viewport: { width: 1440, height: 900 }, lang: "fr", state: { ...sitter, pets: [{ ...rex, photoUrl: PHOTO }], posts: [post] } });
  await page.goto(BASE + "/sitter/feed?show=all");
  await page.locator("[data-pin]:not([aria-hidden])").first().waitFor();
  const own = page.locator('[data-row-id="post-own"]');
  if (await own.count()) {
    check("the card shows the animal's own photograph", (await own.locator("img.sitter-portrait").getAttribute("src")) === PHOTO);
    check("the pin shows the species' illustration", !(await page.locator('[data-pin="post-own"] img').getAttribute("src")).startsWith("data:image/png"));
  } else console.log("note: own posts are not listed to their owner");
  await context.close();
}

/* A phone: one view at a time, the same selection. */
for (const [space, state, path] of [["owner", owner, "/?view=explore&display=map"], ["sitter", sitter, "/sitter/feed?show=all&display=map"]].filter(wanted)) {
  const { page, context } = await open({ viewport: { width: 390, height: 844 }, lang: "fr", state });
  await page.goto(BASE + path);
  await page.locator("[data-pin]:not([aria-hidden])").first().waitFor();
  await settle(page, 900);
  const target = await page.locator("[data-pin]:not([data-pin-group]):not([tabindex='-1'])").last().getAttribute("data-pin");
  await pinOf(page, target).click();
  await settle(page);
  check(`${space}, phone: the pin opens on the map`, (await openPin(page).getAttribute("data-pin")) === target);
  await shot(page, `${space}-phone-open`);
  await page.getByRole("button", { name: "Voir dans la liste" }).click();
  await settle(page, 500);
  check(`${space}, phone: « Voir dans la liste » shows its card in front`, (await front(page)) === target);
  await shot(page, `${space}-phone-list`);
  check(`${space}, phone: nothing scrolls sideways`, await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  check(`${space}, phone: no error`, page.errors.length === 0, page.errors.slice(0, 2).join(" | "));
  await context.close();
}
await done();
