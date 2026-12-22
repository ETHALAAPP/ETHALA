/* Live OpenStreetMap check, deliberately outside the offline regression suite:
   the tile servers belong to volunteers, so the routine tests never load them
   (`mockMapTiles`). Run it by hand after a change of map configuration.
   Updated: the basemap was OpenFreeMap Positron before. */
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
const shared = {
  account: ACCOUNT, capabilities: { owner: true, sitter: true }, pets: [pet],
  sitter: publishedSitter(), posts: [post],
};
const TILE = /^https:\/\/tile\.openstreetmap\.org\/\d+\/\d+\/\d+\.png$/;
const liveProvider = process.env.ETHALA_SMOKE_USE_NODE_PROXY === "1"
  ? async (context) => {
      // Managed runtimes can expose a proxy CA to Node but not to system Chromium.
      // The browser's own Referer and agent travel along, with TLS verification on.
      await context.route("https://tile.openstreetmap.org/**", async (route) => {
        try {
          const headers = route.request().headers();
          const response = await fetch(route.request().url(), {
            redirect: "error",
            signal: AbortSignal.timeout(12_000),
            headers: { referer: headers.referer ?? `${BASE}/`, "user-agent": headers["user-agent"] },
          });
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
  const { page, context } = await open({ map: liveProvider, viewport: { width: 1280, height: 800 }, reducedMotion: "reduce", state: seedState({ ...shared, activeWorkspace: workspace }) });
  const tiles = [];
  const foreign = [];
  page.on("request", (request) => {
    const { origin, hostname } = new URL(request.url());
    if (origin !== BASE && !["", "tile.openstreetmap.org"].includes(hostname)) foreign.push(hostname);
  });
  page.on("response", (response) => { if (TILE.test(response.url())) tiles.push(response.status()); });

  await page.goto(`${BASE}${workspace === "owner" ? "/?view=explore" : "/sitter/feed?tab=all&species=fish"}`);
  const pin = page.locator("[data-pin]:not([aria-hidden]):not([data-pin-group])").first();
  const drawn = await pin.waitFor({ timeout: 30_000 }).then(() => true, () => false);
  for (let i = 0; i < 40 && tiles.length < 4; i += 1) await page.waitForTimeout(250);
  await page.waitForTimeout(1200);
  check(`${workspace}: the Standard layer's tiles arrive`, tiles.length > 0 && tiles.every((status) => status === 200), `${tiles.length} tiles, ${[...new Set(tiles)].join(", ") || "no answer"}`);
  const credit = page.locator(".maplibregl-ctrl-attrib a", { hasText: "OpenStreetMap contributors" });
  check(`${workspace}: the credit is visible and linked`, (await credit.first().isVisible()) && (await credit.first().getAttribute("href")) === "https://www.openstreetmap.org/copyright");
  check(`${workspace}: markers drawn`, drawn);
  check(`${workspace}: nothing is asked of another map provider`, foreign.length === 0, [...new Set(foreign)].join(", "));
  await page.screenshot({ path: join(out, `${workspace}-explore.png`) });
  if (drawn) {
    const id = await pin.getAttribute("data-pin");
    await pin.click();
    await page.waitForTimeout(1500);
    check(`${workspace}: a marker opens in place`, (await page.locator(`[data-pin="${id}"]`).getAttribute("data-open")) === "true");
    await page.screenshot({ path: join(out, `${workspace}-selected.png`) });
  }
  check(`${workspace}: no browser errors`, page.errors.length === 0, page.errors.slice(0, 3).join(" | "));
  await context.close();
}
await done();
