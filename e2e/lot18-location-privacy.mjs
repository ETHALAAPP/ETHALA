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

/* Retired in ETHALA 1.2 (brief §2: « no exact address/GPS » on a sitter's
   public profile): « GPS permission alone cannot publish a sitter point »,
   « cancelling a precise draft preserves the saved sitter location »,
   « confirmed sitter GPS persists the chosen coordinates and consent », « a
   sitter can replace a public GPS point with an administrative area » and
   the four « GPS <failure>: actionable error » checks of the sitter picker.
   A sitter now states a wilaya and a commune only. What replaces them: */
{
  const precise = publishedSitter({ wilayaCode: "alger", communeCode: "hydra", publicLocation: { mode: "gps", point: [geolocation.latitude, geolocation.longitude], confirmed: true } });
  const { page, context } = await open({ state: seedState({ account: ACCOUNT, sitter: precise, capabilities: { owner: true, sitter: true }, activeWorkspace: "sitter" }) });
  await page.goto(BASE + path);
  check("the sitter's area step offers no GPS or map point", (await button(page, "GPS location").count()) === 0 && (await button(page, "Select on map").count()) === 0);
  await button(page, "Continue").click();
  await page.waitForURL((url) => !url.pathname.endsWith("/area"));
  const saved = (await storedState(page)).sitter.profile;
  check("a precise point stored before 1.2 is read as the administrative area, its coordinates gone", saved.publicLocation?.mode === "administrative" && !JSON.stringify(saved).includes(String(geolocation.latitude)));
  await context.close();
}
{
  const precise = publishedSitter({ wilayaCode: "alger", communeCode: "hydra", publicLocation: { mode: "gps", point: [geolocation.latitude, geolocation.longitude], confirmed: true } });
  const { page, context } = await open({ state: seedState({ account: ACCOUNT, sitter: precise, capabilities: { owner: true, sitter: false } }), reducedMotion: "reduce" });
  await page.goto(`${BASE}/search?wilaya=alger&display=map`);
  /* Updated in ETHALA 1.5: the owner's map draws cartouches and groups. */
  const carts = page.locator("[data-cartouche], [data-cartouche-group]");
  await carts.first().waitFor();
  const labels = await carts.evaluateAll((pins) => pins.map((p) => p.getAttribute("aria-label") ?? ""));
  check("no sitter marker is announced as a precise position", !labels.some((l) => /exact|precise/i.test(l)), labels.slice(0, 3).join(" | "));
  await context.close();
}

{
  const { page, context } = await open({ state: ownerState, reducedMotion: "reduce" });
  await page.goto(`${BASE}/owner/need/location?pet=${pet.id}`);
  await button(page, "Select on map").click();
  const dialog = page.getByRole("dialog");
  const confirm = button(page, "Confirm location");
  await dialog.getByRole("button", { name: "Zoom in" }).waitFor();
  await dialog.getByText(/Approximate area:/).waitFor();
  const canvas = dialog.locator(".maplibregl-canvas");
  await canvas.focus();
  await page.keyboard.press("ArrowRight");
  await dialog.getByText(/Approximate area:/).waitFor();
  await page.keyboard.press("Escape");
  await dialog.waitFor({ state: "hidden" });
  check("manual location cancellation preserves the owner's administrative value", (await storedState(page)).need.communeCode === "kouba");

  await button(page, "Select on map").click();
  await dialog.getByText(/Approximate area:/).waitFor();
  await confirm.click();
  await button(page, "Continue").click();
  await page.waitForURL(/need\/care/);
  await button(page, "Publish my request").click();
  await page.waitForURL(/need\/publish/);
  await button(page, "Continue").click();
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
  const dialog = page.getByRole("dialog");
  await dialog.getByText(/منطقة تقريبية:/).waitFor();
  const zoom = await dialog.locator(".maplibregl-ctrl-zoom-in").boundingBox();
  check("Arabic picker uses RTL controls and has no horizontal overflow under reduced motion", await page.evaluate(() => document.dir === "rtl" && document.documentElement.scrollWidth <= innerWidth && matchMedia("(prefers-reduced-motion: reduce)").matches) && zoom?.x < 160);
  await context.close();
}

{
  const { page, context } = await open({ state: ownerState, reducedMotion: "reduce" });
  await page.goto(`${BASE}/search?wilaya=alger&display=map`);
  /* Updated in ETHALA 1.5 (D11): a group of cartouches opens in place as a
     stack of its members (it no longer zooms). Retired: « zooming into a
     cluster replaces it with its expanded markers ». */
  const group = page.locator("[data-cartouche-group]").first();
  await group.waitFor();
  await group.click();
  check("opening a group shows its members, each a sitter cartouche", (await group.getAttribute("aria-expanded")) === "true" && (await page.locator("[data-cartouche-layer] ul [data-cartouche]").count()) >= 2);
  await page.keyboard.press("Escape");

  await page.getByRole("button", { name: /^Area:/ }).click();
  await button(page, "Select on map").click();
  await page.getByRole("dialog").locator("p:not(.sr-only)").filter({ hasText: "This point orders your results during this visit. It is not published." }).waitFor();
  const before = (await storedState(page)).need;
  await page.getByRole("dialog").getByRole("button", { name: "Zoom in" }).waitFor();
  await button(page, "Confirm location").click();
  await page.getByRole("button", { name: /Area: .*Point selected on the map/ }).waitFor();
  const after = (await storedState(page)).need;
  check("manual search uses a visit-only origin and preserves the owner's publication location",
    before.wilayaCode === after.wilayaCode && before.communeCode === after.communeCode && !new URL(page.url()).searchParams.has("wilaya") && !/[?&](lat|lng|point)=/.test(page.url()));
  await context.close();
}

await done();
