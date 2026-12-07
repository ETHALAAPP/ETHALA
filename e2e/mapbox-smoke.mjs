/* ETHALA 1.0 — a LIMITED smoke test against the real Mapbox service.
 *
 * Not part of `run-all.mjs` (its name is not `lotNN-…`): every run is one
 * real map load on the account (the free tier counts 5,000 a month), so it is
 * run by hand, once, after a change to the map:
 *
 *   npx vite --host 127.0.0.1 --port 8080      # with VITE_MAPBOX_ACCESS_TOKEN in .env.local
 *   node e2e/mapbox-smoke.mjs [out.png]
 *
 * It opens ONE map, waits for the real style to load, checks the markers,
 * the attribution and the absence of a fallback, saves a screenshot, and
 * reports the HTTP status of the style request. The token is never printed.
 */
import { ACCOUNT, BASE, check, done, open, seedState } from "./lib.mjs";

const out = process.argv[2] ?? "mapbox-smoke.png";
const { page, context } = await open({
  state: seedState({ account: ACCOUNT, capabilities: { owner: true, sitter: false } }),
  map: "real",
});
let styleStatus = null;
let mapboxRequests = 0;
page.on("response", (r) => {
  const url = r.url();
  if (!/^https:\/\/api\.mapbox\.com\//.test(url)) return;
  mapboxRequests += 1;
  if (/\/styles\/v1\/mapbox\/light-v11/.test(url) && styleStatus === null) styleStatus = r.status();
});

await page.goto(`${BASE}/?view=explore&display=map`);
const loaded = await page
  .waitForFunction(() => Boolean(window.__ethalaMap?.loaded()), null, { timeout: 30000 })
  .then(() => true)
  .catch(() => false);
await page.waitForTimeout(2500); // tiles

check("real map: the style request succeeded", styleStatus === 200, `status ${styleStatus}`);
check("real map: the map finished loading", loaded);
check("real map: no fallback shown", (await page.getByText("The map is not available").count()) === 0);
check("real map: markers drawn", (await page.locator(".ethala-pin").count()) > 0);
check("real map: Mapbox attribution kept", (await page.locator(".mapboxgl-ctrl-attrib, .mapboxgl-ctrl-logo").count()) > 0);
check("real map: no page errors", page.errors.length === 0, page.errors.slice(0, 3).join(" | "));
await page.screenshot({ path: out });
console.log(`screenshot: ${out} · ${mapboxRequests} Mapbox requests (style + tiles + session)`);
await context.close();
await done();
