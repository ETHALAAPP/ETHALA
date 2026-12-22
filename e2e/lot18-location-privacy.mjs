import { ACCOUNT, BASE, check, done, isoIn, open, publishedSitter, seedState, storedState } from "./lib.mjs";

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

/* The one field for a place unfolds under its option (since the Onlook pass);
   the point is approximate unless the person chooses « Precise location » on a
   screen that says who will see it. Updated: until then a sitter could only
   give a wilaya and a commune (ETHALA 1.2). What has not changed: a point
   stored without that choice is never published. */
const place = page => ({
  map: button(page, "Select on map"),
  confirm: button(page, "Confirm location"),
  outcome: page.getByText(/Approximate area:/),
});
{
  const old = publishedSitter({ wilayaCode: "alger", communeCode: "hydra", publicLocation: { mode: "gps", point: [geolocation.latitude, geolocation.longitude], confirmed: true } });
  const { page, context } = await open({ state: seedState({ account: ACCOUNT, sitter: old, capabilities: { owner: true, sitter: true }, activeWorkspace: "sitter" }), reducedMotion: "reduce" });
  await page.goto(BASE + path);
  check("the sitter's area offers the three ways to give it", await button(page, "GPS location").count() === 1 && await place(page).map.count() === 1 && await button(page, "Wilaya and commune").count() === 1);
  await button(page, "Continue").click();
  await page.waitForURL((url) => !url.pathname.endsWith("/area"));
  const before = (await storedState(page)).sitter.profile;
  check("a point stored without the choice is read as the administrative area, its coordinates gone", before.publicLocation?.mode === "administrative" && !JSON.stringify(before).includes(String(geolocation.latitude)));

  await page.goto(BASE + path);
  await place(page).map.click();
  await place(page).outcome.waitFor();
  check("approximate is what is offered first, and says what owners will see", await page.getByRole("radio", { name: "Approximate area" }).isChecked() && await page.getByText(/Owners will see an approximate area/).isVisible());
  await page.getByRole("radio", { name: "Precise location" }).click();
  check("precise says who will see the exact point, before it is confirmed", await page.getByText(/Owners will see this exact point/).isVisible());
  await button(page, "Confirm this precise location").click();
  await button(page, "Continue").click();
  await page.waitForURL((url) => !url.pathname.endsWith("/area"));
  const chosen = (await storedState(page)).sitter.profile.publicLocation;
  check("a precise place is kept only with the choice that shared it", chosen?.shared === "precise" && Array.isArray(chosen.point), JSON.stringify(chosen));
  await context.close();
}
{
  const precise = publishedSitter({ wilayaCode: "alger", communeCode: "hydra", publicLocation: { mode: "gps", point: [geolocation.latitude, geolocation.longitude], confirmed: true } });
  const { page, context } = await open({ state: seedState({ account: ACCOUNT, sitter: precise, capabilities: { owner: true, sitter: false } }), reducedMotion: "reduce" });
  await page.goto(`${BASE}/search?wilaya=alger&display=map`);
  const carts = page.locator("[data-pin]:not([aria-hidden]), [data-pin-group]");
  await carts.first().waitFor();
  const labels = await carts.evaluateAll((pins) => pins.map((p) => p.getAttribute("aria-label") ?? ""));
  check("no sitter marker is announced as a precise position", !labels.some((l) => /exact|precise/i.test(l)), labels.slice(0, 3).join(" | "));
  await context.close();
}

{
  const { page, context } = await open({ state: ownerState, reducedMotion: "reduce" });
  await page.goto(`${BASE}/owner/need/location?pet=${pet.id}`);
  const { map, confirm, outcome } = place(page);
  await map.click();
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
  await page.waitForURL(/need\/care/);
  await button(page, "Publish my request").click();
  await page.waitForURL(/need\/publish/);
  /* Updated: the step that publishes says so, and says the area is approximate. */
  check("the preview says the place is approximate", await page.getByText(/Approximate area/).isVisible() && await page.getByText(/approximate area only/i).isVisible());
  await button(page, "Publish my request").last().click();
  await page.waitForURL(/owner\/posts\//);
  const state = await storedState(page);
  const published = state.posts[0]?.publicLocation;
  check("manual request publication stores only the public cell", published?.mode === "map" && Object.keys(published).sort().join(",") === "cell,mode" && !decodeURIComponent(page.url()).includes(published.cell));
  await context.close();
}

{
  const { page, context } = await open({ state: ownerState, lang: "ar", viewport: { width: 320, height: 740 }, reducedMotion: "reduce" });
  await page.goto(`${BASE}/owner/need/location?pet=${pet.id}`);
  await button(page, "اختيار نقطة على الخريطة").click();
  await page.getByText(/منطقة تقريبية:/).waitFor();
  const zoom = await button(page, "تكبير").boundingBox();
  check("Arabic picker uses RTL controls and has no horizontal overflow under reduced motion", await page.evaluate(() => document.dir === "rtl" && document.documentElement.scrollWidth <= innerWidth && matchMedia("(prefers-reduced-motion: reduce)").matches) && zoom?.x < 160);
  await context.close();
}

{
  const { page, context } = await open({ state: ownerState, reducedMotion: "reduce" });
  await page.goto(`${BASE}/search?wilaya=alger&display=map`);
  /* Updated in ETHALA 1.5 (D11): a shared pin opens in place as a
     list of its members (it no longer zooms). Retired: « zooming into a
     cluster replaces it with its expanded markers ». */
  const group = page.locator("[data-pin-group]").first();
  await group.waitFor();
  await group.click();
  check("opening a group shows its members, each by name", (await group.getAttribute("aria-expanded")) === "true" && (await page.locator("[data-pin-layer] ul [data-pin-member]").count()) >= 2);
  await page.keyboard.press("Escape");

  await page.getByRole("button", { name: /^Area:/ }).click();
  await button(page, "Select on map").click();
  /* Updated: the place given is also kept, as its area, in the settings. */
  await page.getByRole("dialog").getByText("This point orders the results. Only its approximate area is kept in your settings.").waitFor();
  const before = (await storedState(page)).need;
  await page.getByRole("dialog").getByRole("button", { name: "Zoom in" }).waitFor();
  await button(page, "Confirm location").click();
  await page.getByRole("button", { name: /Area: .*Point selected on the map/ }).waitFor();
  const after = (await storedState(page)).need;
  check("manual search keeps its point out of the address and preserves the owner's publication location",
    before.wilayaCode === after.wilayaCode && before.communeCode === after.communeCode && !new URL(page.url()).searchParams.has("wilaya") && !/[?&](lat|lng|point)=/.test(page.url()));
  await context.close();
}

await done();
