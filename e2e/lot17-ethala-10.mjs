/* ETHALA 1.0 — the shared explorer (place, « Filtres », count, List/Map),
   the Mapbox map with its fallbacks, and « À proximité de moi » in the
   explorer. Every map here is answered by `mockMapbox` (lib.mjs): no check
   spends a real map load. The real service is exercised only by
   `e2e/mapbox-smoke.mjs`, run by hand. One PASS/FAIL line per check. */
import { ACCOUNT, BASE, check, clean, done, mockMapbox, open, seedState } from "./lib.mjs";

const owner = () => seedState({ account: ACCOUNT, capabilities: { owner: true, sitter: false } });
const names = async (page) => (await page.locator("main ul[role=list] > li h2").allInnerTexts()).map((s) => clean(s).trim());
const params = (page) => new URL(page.url()).searchParams;
const pins = (page) => page.locator(".ethala-pin");

/* 1. Accueil's explorer: the compact header and the shared bar. */
{
  const { page, context } = await open({ state: owner() });
  const mapboxRequests = [];
  page.on("request", (r) => {
    if (/mapbox/.test(r.url())) mapboxRequests.push(r.url());
  });
  await page.goto(`${BASE}/?view=explore`);
  const main = clean(await page.locator("main").innerText());
  check("explorer: no « Hello, Lina » greeting", !/Hello,? Lina/.test(main));
  check("explorer: the two views stay (My animals / Explore sitters)", (await page.getByRole("tab", { name: "My animals" }).count()) === 1 && (await page.getByRole("tab", { name: "Explore sitters" }).count()) === 1);
  check("explorer: a place button and a « Filters » button on one row", await (async () => {
    const place = await page.getByRole("button", { name: /^Area:/ }).boundingBox();
    const filters = await page.getByRole("button", { name: /^Filters/ }).boundingBox();
    return place && filters && Math.abs(place.y - filters.y) < 4;
  })());
  check("explorer: « Detailed search » is gone, « Filters » replaces it", !/Detailed search/i.test(main) && (await page.getByRole("button", { name: /^Filters/ }).count()) === 1);
  check("explorer: List is the default view", (await page.getByRole("button", { name: "List" }).getAttribute("aria-pressed")) === "true");
  check("explorer: a result count is announced", /\d+ sitters?/.test(clean(await page.locator('p[role="status"]').first().innerText())));
  check("explorer: the map is not downloaded while the list shows", mapboxRequests.length === 0, mapboxRequests.slice(0, 2).join(" "));
  await context.close();
}

/* 2. Filters: animal, care, prices; the badge; reset. */
{
  const { page, context } = await open({ state: owner() });
  await page.goto(`${BASE}/?view=explore`);
  const before = (await names(page)).length;
  await page.getByRole("button", { name: /^Filters/ }).click();
  const sheet = page.getByRole("dialog");
  await sheet.getByRole("radio", { name: "Cat", exact: true }).click();
  await sheet.getByRole("radio", { name: "Boarding at the sitter's home", exact: true }).click();
  await sheet.getByLabel("Minimum").selectOption("600");
  await sheet.getByLabel("Maximum").selectOption("1500");
  await sheet.getByRole("button", { name: "Show results" }).click();
  await page.waitForFunction(() => location.search.includes("species=cat"));
  const q = params(page);
  check("filters: animal, care and both prices reach the address", q.get("species") === "cat" && q.get("care") === "boarding" && q.get("min") === "600" && q.get("max") === "1500" && q.get("view") === "explore", page.url());
  check(
    "filters: the button carries the number of active filters",
    await page.getByRole("button", { name: /^Filters, 4 active/ }).waitFor({ timeout: 5000 }).then(() => true, () => false),
  );
  const prices = await page.locator("main ul[role=list] > li article .text-price").allInnerTexts();
  check("filters: every price shown is inside the range", prices.every((p) => { const n = Number(p.replace(/[^\d]/g, "")); return n >= 600 && n <= 1500; }), prices.join(", "));
  check("filters: fewer results than unfiltered", (await names(page)).length < before);
  await page.getByRole("button", { name: /^Filters/ }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Reset" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Show results" }).click();
  await page.waitForFunction(() => !location.search.includes("species"));
  check("filters: Reset then Show results clears them", !params(page).has("care") && !params(page).has("min"));
  /* A closed sheet discards its edit. */
  await page.getByRole("button", { name: /^Filters/ }).click();
  await page.getByRole("dialog").getByRole("radio", { name: "Dog", exact: true }).click();
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: /^Filters/ }).click();
  check("filters: dismissing the sheet does not keep an unapplied choice", (await page.getByRole("dialog").getByRole("radio", { name: "All animals" }).getAttribute("aria-checked")) === "true");
  await page.keyboard.press("Escape");
  check("filters: no page errors", page.errors.length === 0, page.errors.join(" | "));
  await context.close();
}

/* 3. The map: markers, selection, preview → profile, list/map keep criteria. */
{
  const { page, context } = await open({ state: owner() });
  await page.goto(`${BASE}/search?species=dog`);
  const listNames = await names(page);
  await page.getByRole("button", { name: "Map" }).click();
  await page.waitForFunction(() => location.search.includes("display=map"));
  await pins(page).first().waitFor({ timeout: 15000 });
  check("map: the toggle writes display=map and keeps the criteria", params(page).get("species") === "dog");
  check("map: markers are buttons with a name", await pins(page).evaluateAll((els) => els.length > 0 && els.every((e) => e.tagName === "BUTTON" && e.getAttribute("role") !== "img" && (e.getAttribute("aria-label") ?? "").length > 3)));
  const labels = await pins(page).evaluateAll((els) => els.map((e) => e.getAttribute("aria-label")));
  check("map: a single result's marker names its area, not an address", labels.some((l) => / area$/.test(l)), labels.join(" | "));
  check("map: the caption says the zones are approximate", /Approximate areas/.test(clean(await page.locator('p[role="status"]').first().innerText())));
  /* Expand any cluster first, then pick a zone with one sitter. */
  for (let i = 0; i < 4 && (await page.locator('.ethala-pin[data-variant="cluster"]').count()) > 0; i += 1) {
    await page.locator('.ethala-pin[data-variant="cluster"]').first().click();
    await page.waitForTimeout(700);
  }
  const zone = page.locator('.ethala-pin:not([data-variant="cluster"])').first();
  await zone.click();
  check("map: the chosen marker is pressed", (await zone.getAttribute("aria-pressed")) === "true");
  const preview = page.locator('a[href^="/sitters/"]').first();
  await preview.waitFor();
  const previewName = clean((await preview.locator("bdi").first().innerText()).trim());
  check("map: the preview names a sitter of the list", listNames.includes(previewName), previewName);
  await page.getByRole("button", { name: "Close" }).click();
  check("map: Close dismisses the preview", (await page.locator('a[href^="/sitters/"]').count()) === 0);
  await zone.click();
  await page.locator('a[href^="/sitters/"]').first().click();
  await page.waitForURL(/\/sitters\//);
  check("map: the preview opens the profile with the search kept", page.url().includes("species=dog"));
  await page.goBack();
  await page.getByRole("button", { name: "List" }).click();
  await page.waitForFunction(() => !location.search.includes("display=map"));
  check("map → list: the same results", (await names(page)).join("|") === listNames.join("|"));
  check("map: no page errors", page.errors.length === 0, page.errors.join(" | "));
  await context.close();
}

/* 4. « Search this area »: only after the person moved the map. */
{
  const { page, context } = await open({ state: owner() });
  await page.goto(`${BASE}/?view=explore&display=map`);
  await pins(page).first().waitFor({ timeout: 15000 });
  check("area: no « Search this area » before the map is moved", (await page.getByRole("button", { name: "Search this area" }).count()) === 0);
  const box = await page.locator(".mapboxgl-canvas").boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 + 140, box.y + box.height / 2 + 60, { steps: 8 });
  await page.mouse.up();
  await page.getByRole("button", { name: "Search this area" }).waitFor({ timeout: 5000 });
  await page.getByRole("button", { name: "Search this area" }).click();
  await page.waitForFunction(() => location.search.includes("area="));
  const area = params(page).get("area");
  check("area: the bounding box is in the address, rounded to 2 decimals", /^-?\d+(\.\d{1,2})?(,-?\d+(\.\d{1,2})?){3}$/.test(area ?? ""), area);
  check("area: a removable « Map area » chip shows", (await page.getByRole("button", { name: /Map area/ }).count()) === 1);
  await page.getByRole("button", { name: /Map area/ }).click();
  await page.waitForFunction(() => !location.search.includes("area="));
  check("area: removing the chip removes the area", !params(page).has("area"));
  await context.close();
}

/* 5. Fallbacks: the map says why it is missing and hands back to the list. */
for (const [label, setup, text] of [
  ["refused token", (c) => mockMapbox(c, { status: 401 }), /not set up in this environment/],
  ["quota", (c) => mockMapbox(c, { status: 429 }), /usage limit/],
  ["network", (c) => mockMapbox(c, { abort: true }), /could not load|No connection/],
  [
    "no WebGL",
    async (c) => {
      await mockMapbox(c);
      await c.addInitScript(() => {
        const original = HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext = function (type, ...rest) {
          return /webgl/.test(type) ? null : original.call(this, type, ...rest);
        };
      });
    },
    /cannot display the map/,
  ],
]) {
  const { page, context } = await open({ state: owner(), map: setup });
  await page.goto(`${BASE}/?view=explore&display=map`);
  await page.getByText("The map is not available").waitFor({ timeout: 20000 }).catch(() => {});
  const shown = clean(await page.locator("main").innerText());
  check(`fallback (${label}): says the map is not available, and why`, /The map is not available/.test(shown) && text.test(shown), shown.slice(0, 160));
  await page.getByRole("button", { name: "Show the list" }).click().catch(() => {});
  await page.waitForFunction(() => !location.search.includes("display=map")).catch(() => {});
  check(`fallback (${label}): « Show the list » shows the same results`, (await names(page)).length > 0);
  check(`fallback (${label}): no crash screen`, !(await page.getByText(/Something went wrong/i).count()));
  await context.close();
}

/* 6. « Near me » in the explorer: asked on the tap, no coordinates kept. */
{
  const { page, context } = await open({ state: owner() });
  await context.grantPermissions(["geolocation"], { origin: BASE });
  await context.setGeolocation({ latitude: 36.7525, longitude: 3.04197, accuracy: 900 });
  await page.goto(`${BASE}/?view=explore`);
  await page.getByRole("button", { name: /^Area:/ }).click();
  await page.getByRole("dialog").getByRole("button", { name: /Near me/ }).click();
  await page.getByRole("dialog").getByText(/Not stored, never shared/).waitFor({ timeout: 8000 });
  await page.getByRole("dialog").getByRole("button", { name: "Apply" }).click();
  await page.waitForFunction(() => location.search.includes("near=me"));
  const url = page.url();
  check("near me: the address says near=me and holds no coordinates", !/36\.7|3\.04|lat|lng/.test(url), url);
  /* Waits for the sheet to finish closing: while it is open, the page
     behind it is hidden from the accessibility tree. */
  check("near me: the place button says « Near me »", await page.getByRole("button", { name: /^Area: [\u2066-\u2069]*Near me/ }).waitFor({ timeout: 5000 }).then(() => true, () => false));
  check("near me: the order is an estimate from the person", /Nearest to you first \(estimate\)/.test(clean(await page.locator('p[role="status"]').first().innerText())));
  const stored = await page.evaluate(() => localStorage.getItem("nidz.demo") ?? "");
  check("near me: no coordinates in storage", !/36\.75|3\.04/.test(stored));
  await context.close();
}
{
  const { page, context } = await open({ state: owner() });
  await page.goto(`${BASE}/?view=explore`);
  await page.getByRole("button", { name: /^Area:/ }).click();
  await page.getByRole("dialog").getByRole("button", { name: /Near me/ }).click();
  await page.getByRole("dialog").getByText(/refused/).waitFor({ timeout: 8000 }).catch(() => {});
  check("near me refused: says so", (await page.getByRole("dialog").getByText(/refused/).count()) > 0);
  check("near me refused: Apply is disabled until a place is chosen", await page.getByRole("dialog").getByRole("button", { name: "Apply" }).isDisabled());
  await page.getByRole("dialog").getByRole("button", { name: /Choose by hand/ }).click();
  check("near me refused: choosing by hand enables Apply", await page.getByRole("dialog").getByRole("button", { name: "Apply" }).isEnabled());
  await context.close();
}

/* 7. « Edit » on a profile's brief opens Filters on the results. */
{
  const { page, context } = await open({ state: owner() });
  await page.goto(`${BASE}/sitters/amina-b?species=dog&care=walk`);
  await page.getByRole("link", { name: /Edit my search/ }).first().click();
  await page.waitForURL(/\/search\?/);
  check("profile « Edit » → results with Filters open", await page.getByRole("dialog").getByText("Filters", { exact: true }).isVisible().catch(() => false));
  await page.keyboard.press("Escape");
  await page.reload();
  check("…and a reload does not reopen them", (await page.getByRole("dialog").count()) === 0);
  await context.close();
}

/* 8. Arabic: the explorer and the map hold together right to left. */
for (const width of [320, 390]) {
  const { page, context } = await open({ lang: "ar", state: owner(), viewport: { width, height: 760 } });
  await page.goto(`${BASE}/?view=explore`);
  check(`ar ${width}: no horizontal scroll on the list`, await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
  check(`ar ${width}: no raw i18n key`, !/\b(explore|map|search)\.[a-zA-Z]+/.test(await page.locator("main").innerText()));
  await page.goto(`${BASE}/?view=explore&display=map`);
  await pins(page).first().waitFor({ timeout: 15000 });
  const zoom = await page.locator(".mapboxgl-ctrl-zoom-in").boundingBox();
  check(`ar ${width}: the zoom control sits on the left`, zoom && zoom.x < width / 2);
  check(`ar ${width}: no horizontal scroll on the map`, await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
  await context.close();
}

await done();
