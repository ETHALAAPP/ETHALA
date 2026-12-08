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
const path = "/sitter/join/location";
const button = (page, name) => page.getByRole("button", { name, exact: true });

{
  const { page, context } = await open({ state: sitterState });
  await context.grantPermissions(["geolocation"], { origin: BASE });
  await context.setGeolocation(geolocation);
  await page.goto(BASE + path);
  await button(page, "GPS location").click();
  const before = await storedState(page);
  await button(page, "Use my position").click();
  const consent = page.getByRole("checkbox");
  await consent.waitFor();
  const confirm = button(page, "Confirm public location");
  check("GPS permission alone cannot publish a sitter point", await confirm.isDisabled() && !JSON.stringify(await storedState(page)).includes(String(geolocation.latitude)));
  await page.keyboard.press("Escape");
  await page.getByRole("dialog").waitFor({ state: "hidden" });
  check("cancelling a precise draft preserves the saved sitter location", JSON.stringify((await storedState(page)).sitter.profile) === JSON.stringify(before.sitter.profile));

  await button(page, "GPS location").click();
  await button(page, "Use my position").click();
  await consent.check();
  await confirm.click();
  await button(page, "Continue").click();
  await page.waitForURL((url) => !url.pathname.endsWith("/location"));
  const saved = (await storedState(page)).sitter.profile;
  check("confirmed sitter GPS persists the chosen coordinates and consent", saved.publicLocation.mode === "gps" && saved.publicLocation.confirmed && saved.publicLocation.point[0] === geolocation.latitude);

  await page.goto(BASE + path);
  await button(page, "Wilaya or commune").click();
  await button(page, "Continue").click();
  await page.waitForURL((url) => !url.pathname.endsWith("/location"));
  const administrative = (await storedState(page)).sitter.profile;
  check("a sitter can replace a public GPS point with an administrative area", administrative.publicLocation.mode === "administrative" && !JSON.stringify(administrative).includes(String(geolocation.latitude)));
  await context.close();
}

for (const failure of ["timeout", "unavailable", "inaccurate", "outside"]) {
  const { page, context } = await open({ state: sitterState });
  await context.addInitScript(({ failure, geolocation }) => {
    Object.defineProperty(navigator.geolocation, "getCurrentPosition", {
      value: (success, error) => failure === "timeout" || failure === "unavailable"
        ? error({ code: failure === "timeout" ? 3 : 2 })
        : success({ coords: failure === "outside" ? { latitude: 36.8, longitude: 10.2, accuracy: 20 } : { ...geolocation, accuracy: 2000 } }),
    });
  }, { failure, geolocation });
  await page.goto(BASE + path);
  await button(page, "GPS location").click();
  await button(page, "Use my position").click();
  check(`GPS ${failure}: actionable error and confirmation disabled`, await page.getByRole("alert").isVisible() && await button(page, "Confirm public location").isDisabled());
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
  const cluster = page.locator('.ethala-pin[data-variant="cluster"]').first();
  await cluster.waitFor();
  const originalLabel = await cluster.getAttribute("aria-label");
  await cluster.click();
  await page.waitForFunction((label) => {
    const pins = [...document.querySelectorAll(".ethala-pin")];
    return pins.length > 0 && !pins.some((pin) => pin.getAttribute("aria-label") === label);
  }, originalLabel);
  check("zooming into a cluster replaces it with its expanded markers", true);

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
