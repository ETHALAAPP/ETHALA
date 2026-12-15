/* Live Positron check, deliberately outside the offline regression suite. */
import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { ACCOUNT, BASE, check, done, isoIn, open, publishedSitter, seedState } from "./lib.mjs";

const out = process.argv[2] ?? "/tmp/ethala-map-smoke";
await mkdir(out, { recursive: true });
const pet = { id: "smoke-pet", name: "Nemo", species: "fish", details: {}, care: {} };
const post = {
  id: "smoke-post", pet, careType: "atOwner", wilayaCode: "alger", communeCode: null,
  dates: { start: isoIn(2), end: isoIn(5) }, createdAt: new Date().toISOString(),
  status: "open", ownerName: "Lina K.", publicLocation: { mode: "gps", cell: "north:396:190" },
};
const profile = publishedSitter();
const shared = {
  account: ACCOUNT, capabilities: { owner: true, sitter: true }, pets: [pet],
  sitter: profile, posts: [post],
};
const success = (status) => status >= 200 && status < 300;
const resourcePatterns = {
  style: /\/styles\/positron$/,
  tile: /\/\d+\/\d+\/\d+\.(pbf|png|webp|jpg)(?:\?|$)/,
  glyph: /\/fonts\/.+\.pbf(?:\?|$)/,
  spriteMetadata: /\/sprites\/.+\.json(?:\?|$)/,
  spriteImage: /\/sprites\/.+\.png(?:\?|$)/,
};
const mapbox = /(?:^|\.)mapbox\.com$|(?:^|\.)mapbox\.cn$/;
const liveProvider = process.env.ETHALA_SMOKE_USE_NODE_PROXY === "1"
  ? async (context) => {
      // Managed runtimes can expose a proxy CA to Node but not to system Chromium.
      // Pass the live bytes through with TLS verification and no browser credentials.
      await context.route("https://tiles.openfreemap.org/**", async (route) => {
        try {
          const response = await fetch(route.request().url(), { redirect: "error", signal: AbortSignal.timeout(12_000) });
          await route.fulfill({
            status: response.status,
            headers: { "access-control-allow-origin": "*", "content-type": response.headers.get("content-type") ?? "application/octet-stream" },
            body: Buffer.from(await response.arrayBuffer()),
          });
        } catch {
          await route.abort("failed");
        }
      });
    }
  : "real";

for (const workspace of ["owner", "sitter"]) {
  const { page, context } = await open({ map: liveProvider, reducedMotion: "reduce", state: seedState({ ...shared, activeWorkspace: workspace }) });
  const resources = [];
  const oldRequests = [];
  page.on("request", (request) => {
    if (mapbox.test(new URL(request.url()).hostname)) oldRequests.push(request.url());
  });
  page.on("response", (response) => resources.push([response.url(), response.status()]));
  const missing = () => Object.entries(resourcePatterns).filter(([, pattern]) =>
    !resources.some(([url, status]) => url.startsWith("https://tiles.openfreemap.org/") && pattern.test(url) && success(status)),
  ).map(([kind]) => kind);
  await page.goto(`${BASE}${workspace === "owner" ? "/?view=explore&display=map" : "/sitter/feed?tab=all&species=fish&display=map"}`);
  /* Updated in ETHALA 1.5: the owner's map draws cartouches, not markers. */
  const pin = workspace === "owner"
    ? page.locator("[data-cartouche-layer] > div > [data-cartouche]").first()
    : page.locator(".ethala-pin").filter({ has: page.locator("img") }).and(page.getByRole("button", { name: /Nemo.*area/ })).first();
  const pinVisible = await pin.waitFor({ timeout: 30000 }).then(() => true, () => false);
  for (let i = 0; i < 16 && pinVisible && missing().length; i += 1) await page.waitForTimeout(250);
  check(`${workspace}: Positron style, tiles, glyphs and sprite loaded`, missing().length === 0, missing().join(", "));
  const attribution = await page.locator(".maplibregl-ctrl-attrib").allTextContents();
  check(`${workspace}: OpenFreeMap and OpenStreetMap attribution`, /OpenFreeMap/i.test(attribution.join(" ")) && /OpenStreetMap/i.test(attribution.join(" ")), attribution.join(" "));
  check(`${workspace}: markers drawn`, pinVisible);
  if (pinVisible) {
    await pin.click();
    /* Updated in ETHALA 1.5: the owner's cartouche is pressed and named under
       the map; the sitter's marker still opens its preview. */
    if (workspace === "owner") check("owner: a cartouche is pressed and named under the map", (await pin.getAttribute("aria-pressed")) === "true" && (await page.getByText("Selected", { exact: true }).isVisible()));
    else check(`${workspace}: marker opens its preview`, await page.getByRole("button", { name: "Close", exact: true }).isVisible());
    if (workspace === "sitter") {
      // Zoom around the result rather than the camera center behind its card.
      for (let i = 0; i < 4; i += 1) {
        const box = await pin.boundingBox();
        if (!box) break;
        await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
        await page.mouse.wheel(0, -500);
        await page.waitForTimeout(330);
      }
    }
    await page.screenshot({ path: join(out, `${workspace}-explore.png`) });
  }

  resources.length = 0;
  await page.goto(`${BASE}${workspace === "owner" ? "/owner/need/location?pet=smoke-pet" : "/sitter/join/location"}`);
  await page.getByRole("button", { name: "Select on map", exact: true }).click();
  const dialog = page.getByRole("dialog");
  const apply = dialog.getByRole("button", { name: workspace === "owner" ? "Confirm location" : "Confirm public location" });
  const ready = await page.waitForFunction(() => {
    const buttons = [...document.querySelectorAll("[role=dialog] button")];
    return buttons.some((button) => /^Confirm (public )?location$/.test(button.textContent.trim()) && !button.disabled);
  }, null, { timeout: 20000 }).then(() => true, () => false);
  check(`${workspace}: manual selector loads and can confirm`, ready);
  if (ready) {
    check(`${workspace}: selector uses live Positron assets`, missing().length === 0, missing().join(", "));
    await page.screenshot({ path: join(out, `${workspace}-location-picker.png`) });
    await apply.click();
    check(`${workspace}: selection summary shows publication precision`, await page.getByText(workspace === "owner" ? /Approximate area ·/ : /Precise location ·/).isVisible());
  }
  check(`${workspace}: zero Mapbox requests`, oldRequests.length === 0);
  check(`${workspace}: no browser errors`, page.errors.length === 0, page.errors.slice(0, 3).join(" | "));
  await context.close();
}
await done();
