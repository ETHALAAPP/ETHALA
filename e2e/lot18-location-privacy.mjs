import { ACCOUNT, BASE, check, done, isoIn, open, publishedSitter, seedState, storedState, placeWay } from "./lib.mjs";

const geolocation = { latitude: 36.752532, longitude: 3.042331, accuracy: 30 };
const sitter = publishedSitter();
const pet = { id: "location-pet", name: "Nemo", species: "fish", details: {}, care: {} };
const ownerState = seedState({
  account: ACCOUNT, pets: [pet],
  need: {
    petId: pet.id, species: pet.species, wilayaCode: "alger", communeCode: "kouba",
    dates: { start: isoIn(3), end: isoIn(6) }, careType: "atOwner",
  },
});
const sitterState = seedState({ account: ACCOUNT, sitter, capabilities: { owner: true, sitter: true }, activeWorkspace: "sitter" });
const path = "/sitter/apply/area";
const button = (page, name) => page.getByRole("button", { name, exact: true });

/* The one field for a place unfolds under its option (since the Onlook pass).
   Updated (map interactions): the approximate area (a ~1.4 km cell drawn as a
   3.8 km ring) is gone. The point the person confirms is the point, on the
   screen that says who will see it. What has not changed: a point stored
   without that confirmation is never published. */
const place = page => ({
  map: button(page, "Select on map"),
  confirm: button(page, "Confirm this precise location"),
  outcome: page.getByText(/^Near .+ · /),
});
/* The camera of the map on screen, read from the pins' own layer. */
const mapZoom = (page) => page.evaluate(() => {
  const el = document.querySelector("[data-pin-layer]");
  let fiber = el && el[Object.keys(el).find((k) => k.startsWith("__reactFiber"))];
  while (fiber && !fiber.memoizedProps?.map?.getZoom) fiber = fiber.return;
  return fiber?.memoizedProps.map.getZoom() ?? null;
});
{
  const old = publishedSitter({ wilayaCode: "alger", communeCode: "hydra", publicLocation: { mode: "gps", point: [geolocation.latitude, geolocation.longitude], confirmed: true } });
  const { page, context } = await open({ state: seedState({ account: ACCOUNT, sitter: old, capabilities: { owner: true, sitter: true }, activeWorkspace: "sitter" }), reducedMotion: "reduce" });
  await page.goto(BASE + path);
  /* Updated in ETHALA 2.0: the place already given comes first; « Edit » opens
     the three ways. */
  await page.locator("[data-place-row] button").click();
  check("the sitter's area offers the three ways to give it", await button(page, "GPS location").count() === 1 && await place(page).map.count() === 1 && await button(page, "Wilaya and commune").count() === 1);
  await button(page, "Continue").click();
  await page.waitForURL((url) => !url.pathname.endsWith("/area"));
  const before = (await storedState(page)).sitter.profile;
  check("a point stored without the choice is read as the administrative area, its coordinates gone", before.publicLocation?.mode === "administrative" && !JSON.stringify(before).includes(String(geolocation.latitude)));

  await page.goto(BASE + path);
  await placeWay(page, "map");
  await place(page).outcome.waitFor();
  check("no approximate area is offered: the point is the point", await page.getByRole("radio", { name: "Approximate area" }).count() === 0 && await page.getByText(/approximate area/i).count() === 0);
  check("the picker says who will see the exact point, before it is confirmed", await page.getByText(/Owners will see this exact point/).isVisible());
  await place(page).confirm.click();
  await button(page, "Continue").click();
  await page.waitForURL((url) => !url.pathname.endsWith("/area"));
  const chosen = (await storedState(page)).sitter.profile.publicLocation;
  check("the confirmed point is kept as chosen", chosen?.shared === "precise" && Array.isArray(chosen.point) && !("cell" in chosen), JSON.stringify(chosen));
  await context.close();
}
{
  const precise = publishedSitter({ wilayaCode: "alger", communeCode: "hydra", publicLocation: { mode: "gps", point: [geolocation.latitude, geolocation.longitude], confirmed: true } });
  const { page, context } = await open({ state: seedState({ account: ACCOUNT, sitter: precise, capabilities: { owner: true, sitter: false } }), reducedMotion: "reduce" });
  await page.goto(`${BASE}/search?wilaya=alger&display=map`);
  const carts = page.locator("[data-pin]:not([aria-hidden]), [data-pin-group]");
  await carts.first().waitFor();
  const labels = await carts.evaluateAll((pins) => pins.map((p) => p.getAttribute("aria-label") ?? ""));
  check("a point stored without the confirmation is not announced as a precise position", !labels.some((l) => /exact|precise/i.test(l)), labels.slice(0, 3).join(" | "));
  await context.close();
}

{
  const { page, context } = await open({ state: ownerState, reducedMotion: "reduce" });
  await page.goto(`${BASE}/owner/need/location?pet=${pet.id}&intent=publish`);
  const { map, confirm, outcome } = place(page);
  await placeWay(page, "map");
  await page.getByRole("button", { name: "Zoom in" }).waitFor();
  await outcome.waitFor();
  await page.locator(".maplibregl-canvas").focus();
  await page.keyboard.press("ArrowRight");
  await outcome.waitFor();
  await map.click();
  await confirm.waitFor({ state: "hidden" });
  check("folding the map without confirming preserves the owner's administrative value", (await storedState(page)).need.communeCode === "kouba");

  await map.click();
  await outcome.waitFor();
  await confirm.click();
  await button(page, "Continue").click();
  /* Updated in ETHALA 2.0: the steps are panels of Mes animaux, and what was
     just published is shown in the Sent tab. */
  await page.waitForURL(/panel=care/);
  await button(page, "Publish my request").click();
  await page.waitForURL(/panel=publish/);
  /* Updated: the step that publishes shows the exact point the owner gave. */
  check("the preview says the place is the precise point given", await page.getByText(/Precise location/).first().isVisible() && await page.getByText(/exact point you chose to share/i).isVisible() && await page.getByText(/approximate area/i).count() === 0);
  await button(page, "Publish my request").last().click();
  await page.waitForURL(/owner\/requests\?.*published=/);
  const state = await storedState(page);
  const published = state.posts[0]?.publicLocation;
  check("manual request publication stores the confirmed point, never in the address", published?.mode === "map" && published.shared === "precise" && Array.isArray(published.point) && !("cell" in published) && !decodeURIComponent(page.url()).includes(String(published.point[0])));
  await context.close();

  /* The same request in the sitter's feed: its pin says the point is exact,
     and a tap on it comes down to street level (16). */
  const feed = await open({ state: { ...state, capabilities: { owner: true, sitter: true }, activeWorkspace: "sitter", sitter: publishedSitter({ acceptedSpecies: ["dog", "fish"] }) }, viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
  await feed.page.goto(`${BASE}/sitter/feed?tab=all`);
  const id = state.posts[0].id;
  const exact = feed.page.locator(`[data-pin="${id}"]`);
  await exact.waitFor({ state: "attached", timeout: 15000 });
  /* Chosen from its card (it may share a pin with others at this zoom). */
  const list = feed.page.locator(".sitter-list");
  for (let i = 0; i < 12 && (await list.locator("> [data-current]").getAttribute("data-row-id")) !== id; i++) {
    await list.focus();
    await feed.page.keyboard.press("ArrowDown");
    await feed.page.waitForTimeout(120);
  }
  await list.locator(`[data-row-id="${id}"] h2 button`).click();
  await feed.page.waitForTimeout(400);
  check("its card flies the map to street level (16) and opens the pin", Math.abs((await mapZoom(feed.page)) - 16) < 0.05 && (await exact.getAttribute("data-open")) === "true", String(await mapZoom(feed.page)));
  check("the open pin says the point is exact", /precise location/.test(await exact.getAttribute("aria-label")));
  await feed.context.close();
}

{
  const { page, context } = await open({ state: ownerState, lang: "ar", viewport: { width: 320, height: 740 }, reducedMotion: "reduce" });
  await page.goto(`${BASE}/owner/need/location?pet=${pet.id}`);
  await placeWay(page, "map");
  await page.getByText(/^بالقرب من .+ · /).waitFor();
  const zoom = await button(page, "تكبير").boundingBox();
  check("Arabic picker uses RTL controls and has no horizontal overflow under reduced motion", await page.evaluate(() => document.dir === "rtl" && document.documentElement.scrollWidth <= innerWidth && matchMedia("(prefers-reduced-motion: reduce)").matches) && zoom?.x < 160);
  await context.close();
}

{
  const { page, context } = await open({ state: ownerState, reducedMotion: "reduce" });
  await page.goto(`${BASE}/search?wilaya=alger&display=map`);
  /* Updated (map interactions): a group zooms in until its pins part;
     pins on the very same spot spread around it on legs. Retired: « opening
     a group shows its members » — the floating list is gone. */
  const group = page.locator("[data-pin-group]").first();
  await group.waitFor();
  let spread = 0;
  for (let i = 0; i < 8 && !spread && (await page.locator("[data-pin-group]").count()); i++) {
    await page.locator("[data-pin-group]").first().click();
    await page.waitForTimeout(400);
    spread = await page.locator(".map-pin[data-spread]").count();
  }
  check("a group never opens a floating list", (await page.locator("[data-pin-member], .map-pin-list").count()) === 0);
  check("tapping groups zooms them apart or spreads the ones on one spot, each on a leg", spread === 0 ? (await page.locator("[data-pin-group]").count()) === 0 : (await page.locator(".map-spider line").count()) === spread && spread >= 2, `spread ${spread}`);
  await page.keyboard.press("Escape");
  check("Escape gathers a spread back into its pin", (await page.locator(".map-pin[data-spread]").count()) === 0);

  /* Updated in ETHALA 2.0: the place is the first group of « Filters ». */
  await page.getByRole("button", { name: /^Filters/ }).click();
  await button(page, "Select on map").click();
  const before = (await storedState(page)).need;
  /* Updated in ETHALA 2.0: pointed at on the explorer's own map. */
  await button(page, "Confirm location").click();
  const show = page.getByRole("dialog").getByRole("button", { name: /^Show / });
  if (await show.waitFor({ timeout: 1500 }).then(() => true, () => false)) await show.click();
  await page.waitForFunction(() => JSON.parse(localStorage.getItem("nidz.demo")).account.location?.point);
  const after = (await storedState(page)).need;
  check("manual search keeps its point out of the address and preserves the owner's publication location",
    before.wilayaCode === after.wilayaCode && before.communeCode === after.communeCode && !new URL(page.url()).searchParams.has("wilaya") && !/[?&](lat|lng|point)=/.test(page.url()));
  await context.close();
}

await done();
