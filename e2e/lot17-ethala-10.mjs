/* Shared explorer and feed regression checks. Map resources are mocked here.
   The separate OpenStreetMap smoke (`osm-smoke.mjs`) exercises the live service. */
import { ACCOUNT, BASE, check, clean, done, isoIn, mockMapTiles, open, publishedSitter, seedState, filterGroup } from "./lib.mjs";

const owner = () => seedState({ account: ACCOUNT, capabilities: { owner: true, sitter: false } });
const names = async (page) => (await page.locator("main ul[role=list] > li h2").allInnerTexts()).map((s) => clean(s).trim());
const params = (page) => new URL(page.url()).searchParams;
const pins = (page) => page.locator(".ethala-pin");
const carts = (page) => page.locator("[data-pin]:not([aria-hidden])");
const lone = (page) => page.locator("[data-pin]:not([aria-hidden]):not([data-pin-group])");

/* 1. Accueil's explorer: the compact header and the shared bar. */
{
  const { page, context } = await open({ state: owner() });
  const providerRequests = [];
  page.on("request", (r) => {
    if (/openstreetmap|MapLibreMap/.test(r.url())) providerRequests.push(r.url());
  });
  await page.goto(`${BASE}/?view=explore`);
  const main = clean(await page.locator("main").innerText());
  check("explorer: no « Hello, Lina » greeting", !/Hello,? Lina/.test(main));
  check("explorer: the two views stay (My animals / Explore sitters)", (await page.getByRole("tab", { name: "My animals" }).count()) === 1 && (await page.getByRole("tab", { name: "Explore sitters" }).count()) === 1);
  /* Updated in ETHALA 2.0: the place is asked in « Filters »; the row is
     List / Map and « Filters ». On a phone « Filters » stands beside the two
     views (the bars have no names there) and List / Map just under it. */
  check("explorer: « Filters » beside the two views, List / Map just under it", await (async () => {
    const middle = (b) => b.y + b.height / 2;
    const views = await page.getByRole("tab", { name: "Explore sitters" }).boundingBox();
    const view = await page.getByRole("button", { name: "Map", exact: true }).boundingBox();
    const filters = await page.getByRole("button", { name: /^Filters/ }).boundingBox();
    return views && view && filters && Math.abs(middle(views) - middle(filters)) < 4 && view.y >= filters.y + filters.height
      && Math.abs(view.x + view.width - filters.x - filters.width) < 6;
  })());
  check("explorer: « Detailed search » is gone, « Filters » replaces it", !/Detailed search/i.test(main) && (await page.getByRole("button", { name: /^Filters/ }).count()) === 1);
  check("explorer: List is the default view", (await page.getByRole("button", { name: "List" }).getAttribute("aria-pressed")) === "true");
  check("explorer: a result count is announced", /\d+ sitters?/.test(clean(await page.locator('p[role="status"]').first().innerText())));
  check("explorer: the map is not downloaded while the list shows", providerRequests.length === 0, providerRequests.slice(0, 2).join(" "));
  await context.close();
}

/* 2. Filters: animal, care, prices; the badge; reset. */
{
  const { page, context } = await open({ state: owner() });
  await page.goto(`${BASE}/?view=explore`);
  const before = (await names(page)).length;
  await page.getByRole("button", { name: /^Filters/ }).click();
  const sheet = page.getByRole("dialog");
  /* Updated in ETHALA 2.0: each criterion is folded under its name. */
  await filterGroup(page, "Animal");
  await sheet.getByRole("radio", { name: "Cat", exact: true }).click();
  await filterGroup(page, "Service");
  await sheet.getByRole("radio", { name: "Boarding at the sitter's home", exact: true }).click();
  await filterGroup(page, "Price");
  await sheet.getByLabel("Minimum").selectOption("600");
  await sheet.getByLabel("Maximum").selectOption("1500");
  await sheet.getByRole("button", { name: /^Show \d+ result/ }).click();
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
  await page.getByRole("dialog").getByRole("button", { name: /^Show \d+ result/ }).click();
  await page.waitForFunction(() => !location.search.includes("species"));
  check("filters: Reset then Show results clears them", !params(page).has("care") && !params(page).has("min"));
  /* A closed sheet discards its edit. */
  await page.getByRole("button", { name: /^Filters/ }).click();
  await (await filterGroup(page, "Animal")).getByRole("radio", { name: "Dog", exact: true }).click();
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: /^Filters/ }).click();
  await filterGroup(page, "Animal");
  check("filters: dismissing the sheet does not keep an unapplied choice", (await page.getByRole("dialog").getByRole("radio", { name: "All animals" }).getAttribute("aria-checked")) === "true");
  await page.keyboard.press("Escape");
  check("filters: no page errors", page.errors.length === 0, page.errors.join(" | "));
  await context.close();
}

/* 3. A marker opens its row directly. Profile and Back keep criteria. */
{
  const { page, context } = await open({ state: owner() });
  await page.goto(`${BASE}/search?species=dog`);
  const listNames = await names(page);
  await page.getByRole("button", { name: "Map" }).click();
  await page.waitForFunction(() => location.search.includes("display=map"));
  await carts(page).first().waitFor({ timeout: 15000 });
  check("map: the toggle writes display=map and keeps the criteria", params(page).get("species") === "dog");
  check("map: pins are buttons with a name", await carts(page).evaluateAll((els) => els.length > 0 && els.every((e) => e.tagName === "BUTTON" && (e.getAttribute("aria-label") ?? "").length > 3)));
  const labels = await lone(page).evaluateAll((els) => els.map((e) => e.getAttribute("aria-label")));
  check("map: a pin says who and the area, never an address", labels.length > 0 && labels.every((l) => /, .+ area$/.test(clean(l)) && !/\d+ (rue|street)/i.test(l)), labels.join(" | "));
  check("map: the region is named", await page.getByRole("region", { name: "Map of pet sitters" }).first().isVisible());
  check("map: nothing is written over the map but the pins", (await page.locator("[data-pin-layer] p, .maplibregl-map [role=status]").count()) === 0);

  /* Updated (map interactions): pins at one spot spread around it on legs
     and gather with Escape, back on the pin (pins that a closer view would
     part zoom in instead). Retired: « a shared pin lists its people ». */
  for (let i = 0; i < 6 && (await page.locator("[data-pin-group]").count()) && !(await page.locator(".map-pin[data-spread]").count()); i++) {
    await page.locator("[data-pin-group]").first().click();
    await page.waitForTimeout(1500);
  }
  if (await page.locator(".map-pin[data-spread]").count()) {
    check("map: pins on one spot spread, each with its leg", (await page.locator(".map-spider line").count()) === (await page.locator(".map-pin[data-spread]").count()));
    await page.locator(".map-pin[data-spread] [data-pin]").first().focus();
    await page.keyboard.press("Escape");
    check("map: Escape gathers them and returns to the pin", (await page.locator(".map-pin[data-spread]").count()) === 0 && (await page.evaluate(() => document.activeElement?.hasAttribute("data-pin"))));
  }

  /* Updated: on a phone the pin opens where it is; the row under the map
     leads to the card or to the profile. */
  const cart = lone(page).first();
  const id = await cart.getAttribute("data-pin");
  await cart.click();
  await page.waitForTimeout(1500);
  check("map: the pin opens in place", (await page.locator(`[data-pin="${id}"]`).getAttribute("data-open")) === "true" && params(page).get("display") === "map");
  await page.getByRole("button", { name: "Show in the list" }).click();
  await page.waitForFunction(() => !location.search.includes("display=map"));
  const picked = page.locator(`[data-row-id="${id}"]`);
  check("map: the selected row is focused", await picked.locator("h2 button").evaluate(el => el.matches(":focus") && el.getAttribute("aria-pressed") === "true"));
  check("map: matching name", listNames.includes(clean(await picked.locator("h2").innerText()).trim()));
  await picked.getByRole("link", { name: /View profile/ }).click();
  await page.waitForURL(/\/sitters\//);
  check("map: « View profile » opens that profile with the search kept", page.url().includes(`/sitters/${id}`) && page.url().includes("species=dog"));
  await page.goBack();
  await picked.waitFor();
  check("map: back from the profile, the same sitter is still selected (D10)", await picked.locator("h2 button").getAttribute("aria-pressed") === "true");
  /* Given back on the frame after the return. */
  check("map: …and focus is on the link that was followed", await page.waitForFunction(() => document.activeElement?.tagName === "A" && document.activeElement.getAttribute("href")?.startsWith("/sitters/"), null, { timeout: 2000 }).then(() => true, () => false));
  check("map → list: the same results", (await names(page)).join("|") === listNames.join("|"));
  check("map: no page errors", page.errors.length === 0, page.errors.join(" | "));
  await context.close();
}

/* 4. « Search this area »: only after the person moved the map. */
{
  const { page, context } = await open({ state: owner() });
  await page.goto(`${BASE}/?view=explore&display=map`);
  await carts(page).first().waitFor({ timeout: 15000 });
  check("area: no « Search this area » before the map is moved", (await page.getByRole("button", { name: "Search this area" }).count()) === 0);
  const box = await page.locator(".maplibregl-canvas").boundingBox();
  /* A drag that starts on a pin moves the map too (the layer sits in
     the map's own container). */
  const start = await carts(page).first().boundingBox();
  await page.mouse.move(start.x + start.width / 2, start.y + start.height / 2);
  await page.mouse.down();
  await page.mouse.move(start.x + start.width / 2 + 140, start.y + start.height / 2 + 60, { steps: 8 });
  await page.mouse.up();
  await page.getByRole("button", { name: "Search this area" }).waitFor({ timeout: 5000 });
  await page.getByRole("button", { name: "Search this area" }).click();
  await page.waitForFunction(() => location.search.includes("area="));
  const area = params(page).get("area");
  check("area: the bounding box is in the address, rounded to 2 decimals", /^-?\d+(\.\d{1,2})?(,-?\d+(\.\d{1,2})?){3}$/.test(area ?? ""), area);
  /* Updated in ETHALA 2.0: the area is named beside the count and taken off
     where every criterion is, in « Filters ». */
  check("area: « Map area » is named beside the count", /Map area/.test(clean(await page.locator("main").innerText())));
  await page.getByRole("button", { name: /^Filters/ }).click();
  await page.locator("[data-side-panel], [role=dialog]").getByRole("button", { name: "Remove the map area" }).click();
  await page.getByRole("button", { name: /^Show / }).click();
  await page.waitForFunction(() => !location.search.includes("area="));
  check("area: taking it off in « Filters » removes the area", !params(page).has("area"));
  await context.close();
}

/* 5. Fallbacks: the map says why it is missing and hands back to the list. */
for (const [label, setup, text] of [
  ["provider unavailable", (c) => mockMapTiles(c, { status: 503 }), /could not load/],
  ["provider rate limit", (c) => mockMapTiles(c, { status: 429 }), /could not load/],
  ["network", (c) => mockMapTiles(c, { abort: true }), /could not load|No connection/],
  [
    "no WebGL",
    async (c) => {
      await mockMapTiles(c);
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
  /* Updated in ETHALA 2.0: the place is the first group of « Filters ». */
  await page.getByRole("button", { name: /^Filters/ }).click();
  /* Updated (map interactions): the sheet says the position found is kept,
     as it is, in the settings — no longer « the area around it ». */
  await page.getByRole("dialog").getByRole("button", { name: /GPS location/ }).click();
  await page.getByRole("dialog").getByText(/^Position found\. It will be kept in Settings/).waitFor({ timeout: 8000 });
  await page.getByRole("dialog").getByRole("button", { name: /^Show \d+ result/ }).click();
  await page.waitForFunction(() => location.search.includes("near=me"));
  const url = page.url();
  check("near me: the address says near=me and holds no coordinates", !/36\.7|3\.04|lat|lng/.test(url), url);
  /* Waits for the sheet to finish closing: while it is open, the page
     behind it is hidden from the accessibility tree. */
  check("near me: « Filters » counts the place", await page.getByRole("button", { name: /^Filters, 1 active/ }).waitFor({ timeout: 5000 }).then(() => true, () => false));
  check("near me: the order is said, in one line on a phone", /Nearest (to you |to your area )?first/.test(clean(await page.locator('p[role="status"]').first().innerText())));
  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem("nidz.demo") ?? "{}"));
  const { location, ...account } = stored.account ?? {};
  check("near me: the point is kept in the account's own settings and nowhere else", Array.isArray(location?.point)
    && !/36\.75|3\.04/.test(JSON.stringify({ ...stored, account })), JSON.stringify(location));
  await context.close();
}
{
  const { page, context } = await open({ state: owner() });
  await page.goto(`${BASE}/?view=explore`);
  /* Updated in ETHALA 2.0: the place is the first group of « Filters ». */
  await page.getByRole("button", { name: /^Filters/ }).click();
  await page.getByRole("dialog").getByRole("button", { name: /GPS location/ }).click();
  await page.getByRole("dialog").getByText(/refused/).waitFor({ timeout: 8000 }).catch(() => {});
  check("near me refused: says so", (await page.getByRole("dialog").getByText(/refused/).count()) > 0);
  /* Retired in ETHALA 2.0: « Apply », disabled until a place is chosen. The
     sheet's one action shows the results of what is chosen; a refused position
     chooses nothing, so they stay as they were. */
  await page.getByRole("dialog").getByRole("button", { name: /^Show \d+ result/ }).waitFor();
  check("near me refused: no place is chosen", !page.url().includes("near="));
  await page.getByRole("dialog").getByRole("button", { name: /Wilaya and commune/ }).click();
  check("near me refused: a place can be chosen by hand", await page.getByRole("dialog").getByRole("combobox").first().isVisible());
  await context.close();
}

/* 7. « Edit » on a profile's brief opens Filters on the results. */
{
  const { page, context } = await open({ state: owner() });
  await page.goto(`${BASE}/sitters/amina-b?species=dog&care=walk`);
  await page.getByRole("link", { name: /Edit my search/ }).first().click();
  /* Updated in ETHALA 2.0: the results are the owner's second view. */
  await page.waitForURL(/view=explore/);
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
  await carts(page).first().waitFor({ timeout: 15000 });
  const zoom = await page.getByRole("button", { name: "تكبير", exact: true }).boundingBox();
  check(`ar ${width}: the zoom control sits on the left`, zoom && zoom.x < width / 2);
  check(`ar ${width}: no horizontal scroll on the map`, await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
  await context.close();
}

/* 9. The sitter's profile (§5.2): a focus screen — no main navigation, one
   pinned action bar — and a calendar that never promises availability. */
{
  const { page, context } = await open({ state: owner() });
  await page.goto(`${BASE}/sitters/amina-b`);
  check("profile: no main navigation bar", (await page.locator("nav.md\\:hidden").count()) === 0);
  check("profile: a Back control in the header", (await page.getByRole("button", { name: /Back/ }).count()) + (await page.getByRole("link", { name: /Back/ }).count()) >= 1);
  check("profile: ONE « Request care » action", (await page.getByRole("link", { name: "Request care" }).count()) === 1);
  check("profile: the message action names the sitter", (await page.getByRole("link", { name: /^Ask Amina B\. a question$/ }).count()) === 1);
  check("profile: the action bar stays pinned at the bottom", await page.evaluate(() => {
    /* Updated in ETHALA 1.5: the wide-screen request panel carries a hidden
       copy of the action, so the visible link is the one in the bar. */
    const link = [...document.querySelectorAll("a")].find((a) => a.textContent?.trim() === "Request care" && a.getClientRects().length > 0);
    const bar = link?.closest(".fixed");
    if (!bar) return false;
    window.scrollTo(0, document.body.scrollHeight);
    return Math.abs(bar.getBoundingClientRect().bottom - window.innerHeight) < 2;
  }));
  check("profile: the open sections, in order", await (async () => {
    const heads = (await page.locator("article h2").allInnerTexts()).map((h) => clean(h).trim());
    const want = ["Services and rates", "Hosting & compatibility", "Availability", "Experience & background", "Reviews & experiences"];
    const at = want.map((w) => heads.findIndex((h) => h.startsWith(w)));
    return at.every((i) => i >= 0) && at.every((i, k) => k === 0 || i > at[k - 1]);
  })());
  const days = page.locator('[data-iso]');
  check("calendar: days are buttons named with their state", /, (to confirm|unavailable \(declared\))$/.test((await days.nth(10).getAttribute("aria-label")) ?? ""));
  check("calendar: no day is ever called available", (await page.locator('[data-iso][aria-label*="available" i]:not([aria-label*="unavailable" i])').count()) === 0);
  const day = page.locator('[data-iso][tabindex="0"]');
  await day.click();
  /* Updated: the shorter sentence says the same — the day is to confirm. */
  check("calendar: tapping a day says where it stands, promising nothing", /Confirm .+ with the pet sitter|marked unavailable/.test(clean(await page.locator("article").innerText())));
  const iso = await day.getAttribute("data-iso");
  await page.keyboard.press("ArrowRight");
  /* The calendar moves the focus on the next frame: wait for it, briefly. */
  await page.waitForFunction((from) => (document.activeElement?.getAttribute("data-iso") ?? "") !== from, iso, { timeout: 2000 }).catch(() => {});
  const next = await page.evaluate(() => document.activeElement?.getAttribute("data-iso"));
  check("calendar: the arrows move the focus by a day", Boolean(next) && next > iso, `${iso} → ${next}`);
  check("profile: no page errors", page.errors.length === 0, page.errors.slice(0, 2).join(" | "));
  await context.close();
}

/* 10. Request tracking (§5.3): a timeline built from what is stored, the
   owner's confirmation, a review marked as a simulation, a terracotta
   cancel behind a confirmation, and proposals laid out to compare. */
{
  const at = (d) => new Date(Date.now() + d * 864e5).toISOString();
  const pet = { id: "pet-rex", name: "Rex", age: "", sex: "male", notes: "", needsStatus: "nothing", species: "dog", details: { size: "unknown", neutered: "unknown", goodWithDogs: "unknown", goodWithCats: "unknown", goodWithChildren: "unknown", walksPerDay: null, leashNotes: "" } };
  const req = (id, over) => ({ id, createdAt: at(-6), sitterId: "sitter-local", pet, careType: "boarding", dates: { start: isoIn(5), end: isoIn(8) }, communeCode: null, ownerName: "Lina K.", displayedRate: { amount: 900, careType: "boarding" }, status: "pending", respondedAt: null, ...over });
  const state = seedState({
    account: ACCOUNT,
    capabilities: { owner: true, sitter: true },
    activeWorkspace: "owner",
    sitter: publishedSitter(),
    /* Pre-beta: a proposal is accepted for an animal whose sheet is there and
       complete. */
    pets: [pet],
    requests: [
      req("r-pending", {}),
      /* Updated in ETHALA 1.2: the reviewed care is with another sitter —
         nobody reviews their own sitter profile (`r-self` checks that). */
      req("r-ended", { sitterId: "amina-b", status: "accepted", respondedAt: at(-5), dates: { start: isoIn(-3), end: isoIn(-1) } }),
      req("r-self", { status: "accepted", respondedAt: at(-5), dates: { start: isoIn(-3), end: isoIn(-1) }, completion: { confirmedAt: at(-0.5), review: null } }),
      req("r-soon", { status: "accepted", respondedAt: at(-1) }),
    ],
    posts: [
      { id: "post-open", createdAt: at(-3), updatedAt: at(-3), pet, petId: pet.id, careType: "boarding", dates: { start: isoIn(10), end: isoIn(14) }, wilayaCode: "alger", communeCode: null, ownerName: "Lina K.", status: "open", acceptedProposalId: null },
    ],
    proposals: [
      { id: "pr-1", postId: "post-open", sitterId: "amina-b", createdAt: at(-2), message: "", displayedRate: { amount: 1200, careType: "boarding" }, status: "pending", respondedAt: null, simulated: true },
      { id: "pr-2", postId: "post-open", sitterId: "karim-b", createdAt: at(-1), message: "", displayedRate: { amount: 900, careType: "boarding" }, status: "pending", respondedAt: null, simulated: true },
    ],
  });
  const { page, context } = await open({ state });
  const flat = (text) => clean(text).replace(/\s+/g, " ").trim();
  /* Updated in ETHALA 1.6: the tracking panel shows one step at a time, as
     the booking panel does. Each step is read by opening it from the
     stepper; a locked step (nothing to say yet) is read from its label. */
  const steps = async () => {
    const knots = page.locator(".request-tracking .booking-knot");
    const out = [];
    for (let i = 0; i < await knots.count(); i++) {
      const knot = knots.nth(i);
      if (await knot.getAttribute("aria-disabled")) {
        out.push(flat((await knot.getAttribute("aria-label")).replace(" · ", " ")));
        continue;
      }
      await knot.click();
      out.push(flat(await page.locator("[data-tracking-step]").innerText()).replace(/^\d+ \/ \d+ /, ""));
    }
    return out;
  };
  const stored = () => page.evaluate(() => JSON.parse(localStorage.getItem("nidz.demo")));

  await page.goto(`${BASE}/owner/requests/r-pending`);
  let s = await steps();
  /* Updated in ETHALA 1.5: on the « Le Fil » rail the state is a visible line
     under each step's label (it was a hidden « — state » suffix). Same intent:
     each step says, in words, whether it is done, current or to come. */
  check("pending: four steps, the answer in progress", s.length === 4 && /^Request sent/.test(s[0]) && /^The sitter's answer Current step/i.test(s[1]) && /Care completed Step to come/i.test(s[3]), s.join(" / "));
  check("pending: the status is said once, in the header", (await page.getByText("Waiting", { exact: true }).count()) === 1);
  check("pending: withdrawing is the terracotta ending action", await page.getByRole("button", { name: "Withdraw the request" }).evaluate((b) => getComputedStyle(b).color !== getComputedStyle(document.body).color));

  await page.goto(`${BASE}/owner/requests/r-soon`);
  s = await steps();
  check("accepted, before the last day: « Care completed » not reached, and not offered yet", /Care completed Step to come/i.test(s[3]) && /You can confirm it from/.test(s[3]) && (await page.getByRole("button", { name: "Confirm the care took place" }).count()) === 0);
  check("accepted: next step is to agree on care details", /Agree on the care details together/.test(s[1]));
  await page.getByRole("button", { name: "Cancel the arrangement" }).click();
  const dialog = page.getByRole("alertdialog");
  check("cancel: asks first", await dialog.isVisible());
  await dialog.getByRole("button", { name: "Cancel", exact: true }).click();
  await dialog.waitFor({ state: "hidden" });
  check("cancel: backing out changes nothing", (await stored()).requests.find((r) => r.id === "r-soon").status === "accepted");

  await page.goto(`${BASE}/owner/requests/r-ended`);
  check("last day come: the confirmation is offered", await page.getByRole("button", { name: "Confirm the care took place" }).isVisible());
  check("…and no review before it", (await page.getByRole("button", { name: "Save my review" }).count()) === 0);
  await page.getByRole("button", { name: "Confirm the care took place" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Yes, it took place" }).click();
  await page.getByRole("button", { name: "Save my review" }).waitFor({ timeout: 5000 });
  s = await steps();
  check("confirmed: every step reached, « Care completed » dated", s.length === 4 && /^Care completed Step completed/i.test(s[3]) && /You confirmed the care/.test(s[3]), s[3]);
  check("confirmed: the header reads « Care completed »", (await page.locator("header").getByText("Care completed", { exact: true }).count()) === 1);
  check("confirmed: cancelling is no longer offered", (await page.getByRole("button", { name: "Cancel the arrangement" }).count()) === 0);
  check("confirmed: still « accepted » in storage, with the owner's statement", await stored().then((st) => {
    const r = st.requests.find((x) => x.id === "r-ended");
    return r.status === "accepted" && typeof r.completion?.confirmedAt === "string" && r.completion.review === null;
  }));
  check("review: no local notice", !(await page.getByText(/This review stays in this browser/).count()));
  await page.getByRole("button", { name: "Save my review" }).click();
  check("review: a rating is required, said in words", await page.getByRole("alert").filter({ hasText: "Choose a rating" }).isVisible());
  await page.locator("label").filter({ hasText: "4 stars" }).click();
  await page.getByLabel("Your comment (optional)").fill("  Rex came home calm.  ");
  await page.getByRole("button", { name: "Save my review" }).click();
  await page.getByText(/Saved on /).waitFor({ timeout: 5000 });
  check("review: saved once, trimmed, and shown back", await stored().then((st) => {
    const r = st.requests.find((x) => x.id === "r-ended").completion.review;
    return r.rating === 4 && r.body === "Rex came home calm.";
  }) && (await page.getByRole("button", { name: "Save my review" }).count()) === 0);
  check("review: shown on the sitter's profile, without a device label", await (async () => {
    await page.goto(`${BASE}/sitters/amina-b`);
    const all = page.getByRole("button", { name: /Show all \d+ reviews|Show the review/ });
    if (await all.count()) await all.first().click();
    const text = await page.locator("main").innerText();
    return /Rex came home calm/.test(text) && !/Review left on this device \(demo\)/.test(text) && /Lina K\./.test(text);
  })());
  await page.goto(`${BASE}/owner/requests/r-self`);
  check("no review of one's own sitter profile: the form is not offered, and why", (await page.getByRole("button", { name: "Save my review" }).count()) === 0 && (await page.getByText(/you cannot review yourself/).isVisible()));

  await page.goto(`${BASE}/owner/posts/post-open`);
  check("post: proposals lead, with the rate range to compare", /Rates: .*900.* to .*1,200.* per night/.test(flat(await page.locator("#post-proposals").locator("..").innerText())));
  check("post: each proposal shows its rate in the same place", (await page.locator("main li.rounded-3xl").filter({ hasText: "per night" }).count()) === 2);
  await page.locator("main li.rounded-3xl").filter({ hasText: "Karim B." }).getByRole("button", { name: "Accept" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Accept this proposal" }).click();
  await page.locator("#tracking-sitter").waitFor({ timeout: 5000 });
  check("post accepted: the chosen sitter's card leads", /Your pet sitter.*Karim B\./.test(flat(await page.locator("#tracking-sitter").locator("..").innerText())));
  check("post accepted: the other proposal folds away, not retained", await (async () => {
    const toggle = page.getByRole("button", { name: /Other offer \(1\)/ });
    if ((await toggle.getAttribute("aria-expanded")) !== "false") return false;
    await toggle.click();
    return (await page.locator("#post-other-proposals").getByText("Not chosen").count()) === 1;
  })());
  check("tracking: no page errors", page.errors.length === 0, page.errors.slice(0, 2).join(" | "));
  await context.close();
}

/* 11. The sitter's Accueil (§6): two tabs on the shared bar, the filters in
   the address and on both views, what does not fit said in words, compact
   empty states that never ask to accept more animals, animal markers. */
{
  const distantDog = {
    id: "post-distant-dog", createdAt: new Date().toISOString(), ownerName: "Amel H.",
    pet: { id: "pet-distant-dog", name: "Atlas", species: "dog", details: {} },
    careType: "boarding", dates: { start: isoIn(4), end: isoIn(8) },
    wilayaCode: "tamanrasset", communeCode: "tamanrasset", status: "open",
  };
  const sitterState = (extra) => seedState({
    account: ACCOUNT, capabilities: { owner: true, sitter: true }, activeWorkspace: "sitter",
    sitter: publishedSitter(extra), posts: [distantDog],
  });
  const { page, context } = await open({ state: sitterState() });
  const cards = page.locator("main ul[role=list] > li");
  const fits = () => page.getByText("Matches the animals you accept");
  const notThisAnimal = () => page.getByText("You do not accept this animal");
  await page.goto(`${BASE}/sitter/feed`);
  await cards.first().waitFor();
  check("feed: no big title — the h1 is for assistive technology", await page.locator("h1").evaluate((h) => h.classList.contains("sr-only")));
  /* Updated in ETHALA 1.6: the sitter's Accueil takes the owner Explorer's
     layout — no « For you / All requests » tabs; that choice is in Filters,
     « For you » by default. */
  check("feed: no tabs — « For you » is the default, chosen in Filters", (await page.getByRole("tab").count()) === 0 && !params(page).has("tab"));
  const forYou = await cards.count();
  /* Updated in the pre-beta: what the two declarations leave open is « to be
     confirmed », with its reason on the card; a refusal never is. */
  check("feed: « For you » holds only what fits the profile", forYou >= 1 && (await cards.evaluateAll((lis) => lis.every((li) => ["confirmed", "unknown"].includes(li.querySelector("[data-compat]")?.dataset.compat ?? "unknown")))) && (await notThisAnimal().count()) === 0, `${forYou} cards`);
  /* Retired in ETHALA 1.6: « a fit is never said to be availability » read a
     notice the feed no longer drew before this release; the cards say
     « Matches the animals you accept », never « available ». */
  check("feed: the shared bar — place, Filters, count, List/Map", (await page.getByRole("button", { name: /^Filters/ }).count()) === 1 && (await page.getByRole("button", { name: "Map" }).count()) === 1 && /\d+ requests?|No requests/.test(clean(await page.locator("main").innerText())));
  /* Updated in ETHALA 1.6: a snap card — the name selects it (and its map
     pin), « View request » is its one link. */
  check("feed: each card has one link to the request and a name that selects it", await cards.evaluateAll((lis) => lis.every((li) => li.querySelectorAll("a").length === 1 && li.querySelector("a").getAttribute("href").startsWith("/sitter/posts/") && li.querySelector("h2 button[aria-pressed]"))));
  check("feed: a card gives the animal, the service, the dates and an approximate zone", await cards.first().evaluate((li) => li.querySelectorAll(".sitter-rate svg").length === 2 && li.querySelectorAll(".sitter-identity svg").length >= 2 && Boolean(li.querySelector("img"))));

  await page.getByRole("button", { name: /^Filters/ }).click();
  await page.getByRole("dialog").getByRole("radio", { name: "All requests" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Show requests" }).click();
  await page.waitForFunction(() => location.search.includes("tab=all"));
  await page.getByRole("dialog").waitFor({ state: "hidden" });
  check("filters: « All requests » counts on the Filters badge", (await page.getByRole("button", { name: "Filters, 1 active" }).count()) === 1);
  const all = await cards.count();
  check("feed: « All requests » shows more, each saying what does not fit", all > forYou && (await notThisAnimal().count()) >= 1, `${forYou} → ${all}`);
  check("distance fixture: the distant dog appears without the distance filter", await cards.getByText("Atlas", { exact: true }).isVisible());

  /* Filters: written to the address, applied to the list and the map alike. */
  await page.getByRole("button", { name: /^Filters/ }).click();
  const sheet = page.getByRole("dialog");
  await sheet.waitFor();
  check("filters: opening the sheet does not focus a field (no keyboard, no picker)", await page.evaluate(() => !["INPUT", "SELECT", "TEXTAREA"].includes(document.activeElement?.tagName ?? "")));
  check("filters: animal, care, dates and approximate public distances", (await sheet.getByText("Maximum distance").count()) === 1 && (await sheet.getByText(/Distances are estimates.*public area/).count()) === 1);
  await sheet.getByRole("radio", { name: "Dog" }).click();
  await sheet.getByRole("radio", { name: "Up to ~100 km" }).click();
  await sheet.getByRole("button", { name: "Show requests" }).click();
  await sheet.waitFor({ state: "hidden" });
  check("filters: written to the address", params(page).get("species") === "dog" && params(page).get("dist") === "100");
  check("filters: the badge counts what is set", (await page.getByRole("button", { name: "Filters, 3 active" }).count()) === 1);
  const filtered = await cards.count();
  check(
    "filters: only dogs within ~100 km remain",
    filtered >= 1 && filtered < all && (await cards.evaluateAll((lis) => lis.every((li) => /\bDog\b/.test(li.innerText))))
      && (await cards.getByText("Atlas", { exact: true }).count()) === 0,
    `${filtered}`,
  );
  await page.getByRole("button", { name: "Map" }).click();
  await carts(page).first().waitFor({ timeout: 15000 });
  const onMap = await page.locator("[data-pin]").count();
  check("filters: the map holds the same requests as the list", onMap === filtered && params(page).get("species") === "dog", `${onMap} vs ${filtered}`);

  /* The map: animal markers, the same criteria, an approximate zone. */
  await page.goto(`${BASE}/sitter/feed?tab=all`);
  await page.getByRole("button", { name: "Map" }).click();
  await page.waitForFunction(() => location.search.includes("display=map") && location.search.includes("tab=all"));
  await carts(page).first().waitFor({ timeout: 15000 });
  await page.waitForTimeout(500);
  check("map: pins carry the animal's illustration", await page.locator("[data-pin]:not([aria-hidden]) img").count() >= 1);
  const zone = lone(page).first();
  const label = clean((await zone.getAttribute("aria-label")) ?? "");
  check("map: a pin names an area, never an address", / area$/.test(label), label);
  const picked = await zone.getAttribute("data-pin");
  await zone.click();
  await page.waitForTimeout(1500);
  await page.getByRole("button", { name: "Show in the list" }).click();
  await page.waitForFunction(() => !location.search.includes("display=map"));
  const current = page.locator("main ul[role=list] > li[data-current]");
  await current.waitFor();
  check("map: the pin brings its card forward", (await current.getAttribute("data-row-id")) === picked && (await current.locator("h2 button").getAttribute("aria-pressed")) === "true");
  check("map: the card opens the request", (await current.locator("a").getAttribute("href")) === `/sitter/posts/${picked}`);
  check("map: no page errors", page.errors.length === 0, page.errors.join(" | "));

  /* Empty « For you » with a distance: widen or see all — nothing else. */
  await page.goto(`${BASE}/sitter/feed?dist=commune`);
  await page.getByRole("button", { name: "Widen the search" }).waitFor();
  check("empty: offers to widen or to see every request", (await page.getByRole("button", { name: "See all requests" }).count()) === 1);
  check("empty: never sends the sitter to accept more animals", (await page.locator('main a[href="/sitter/profile/animals"]').count()) === 0);
  await page.getByRole("button", { name: "Widen the search" }).click();
  await page.waitForFunction(() => !location.search.includes("dist="));
  check("empty: widening removes the distance", (await cards.count()) === forYou);
  await context.close();
}

/* 12. A profile with no animal declared: « For you » says why; Arabic holds. */
{
  const state = seedState({ account: ACCOUNT, capabilities: { owner: true, sitter: true }, activeWorkspace: "sitter", sitter: publishedSitter({ acceptedSpecies: [] }) });
  const { page, context } = await open({ state });
  await page.goto(`${BASE}/sitter/feed`);
  await page.getByText("Which animals do you accept?").waitFor();
  check("undeclared: « For you » explains and offers « All requests »", (await page.getByRole("button", { name: "See all requests" }).count()) === 1);
  await page.getByRole("button", { name: "See all requests" }).click();
  await page.waitForFunction(() => location.search.includes("tab=all"));
  check("undeclared: every request is listed, no compatibility claimed", (await page.locator("main ul[role=list] > li").count()) >= 1 && (await page.getByText("Matches the animals you accept").count()) === 0);
  await context.close();

  const ar = await open({ state: seedState({ account: ACCOUNT, capabilities: { owner: true, sitter: true }, activeWorkspace: "sitter", sitter: publishedSitter() }), lang: "ar" });
  await ar.page.goto(`${BASE}/sitter/feed?tab=all`);
  await ar.page.locator("main ul[role=list] > li").first().waitFor();
  check("feed (ar): right to left, nothing wider than the screen", await ar.page.evaluate(() => document.documentElement.dir === "rtl" && document.documentElement.scrollWidth <= window.innerWidth));
  await ar.context.close();
}

/* 13. Messages (§7): the two views centred on the page, content-wide, the
   same weight — in both spaces, phone and desktop. Updated: the title is for
   assistive technology only (the tab already names the page), so the views
   are centred on the column rather than under it. */
for (const [space, width] of [["owner", 390], ["sitter", 320], ["owner", 1280]]) {
  const state = seedState({ account: ACCOUNT, capabilities: { owner: true, sitter: true }, activeWorkspace: space, sitter: publishedSitter() });
  const { page, context } = await open({ state, viewport: { width, height: 800 } });
  await page.goto(`${BASE}/messages`);
  const list = page.getByRole("tablist", { name: "Messages" });
  await list.waitFor();
  const [box, main, tabs] = await Promise.all([list.boundingBox(), page.locator("main").boundingBox(), page.getByRole("tab").evaluateAll((els) => els.map((e) => e.getBoundingClientRect().width))]);
  const centre = (b) => b.x + b.width / 2;
  check(`messages (${space}, ${width}px): centred on the page`, Math.abs(centre(box) - centre(main)) <= 2, `${centre(box)} vs ${centre(main)}`);
  check(`messages (${space}, ${width}px): content-wide, not the full width`, width < 400 || box.width < 480, `${box.width}`);
  check(`messages (${space}, ${width}px): both views the same width`, tabs.length === 2 && Math.abs(tabs[0] - tabs[1]) <= 1, tabs.join(" / "));
  check(`messages (${space}, ${width}px): nothing wider than the screen`, await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
  await context.close();
}

await done();
