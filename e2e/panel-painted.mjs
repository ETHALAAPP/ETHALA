/* A panel that opens over the blurred page is really on the screen.
   The page can say it is open, whole and opaque while the browser has painted
   nothing: only a picture tells. A fresh page each time: it happened at the
   first opening, on a touch screen, where the graphics card puts the layers together, so
   this file asks for a browser that uses it. */
import { ACCOUNT, BASE, check, done, launch, open, seedState } from "./lib.mjs";

await launch({ channel: "chromium", args: ["--enable-gpu", "--ignore-gpu-blocklist", ...(process.platform === "win32" ? ["--use-angle=d3d11"] : [])] });

const card = (page) => page.evaluate(() => {
  const [h, s, l] = getComputedStyle(document.documentElement).getPropertyValue("--card").trim().split(/\s+/).map(parseFloat);
  const probe = document.body.appendChild(document.createElement("i"));
  probe.style.color = `hsl(${h} ${s}% ${l}%)`;
  const color = getComputedStyle(probe).color.match(/\d+/g).slice(0, 3).map(Number);
  probe.remove();
  return color;
});
const painted = (page, png, x, y) => page.evaluate(async ([url, x, y]) => {
  const image = new Image();
  image.src = url;
  await image.decode();
  const canvas = new OffscreenCanvas(image.width, image.height).getContext("2d");
  canvas.drawImage(image, 0, 0);
  return [...canvas.getImageData(x, y, 1, 1).data].slice(0, 3);
}, ["data:image/png;base64," + png.toString("base64"), x, y]);

const PANELS = { filters: "[data-filters-trigger]", bell: ".notif-bell" };
for (const [width, height, name] of [[820, 1180, "filters"], [820, 1180, "filters"], [820, 1180, "bell"], [1440, 900, "filters"], [1440, 900, "bell"]]) {
  const { page, context } = await open({
    lang: "fr", viewport: { width, height }, touch: width < 1000,
    state: seedState({ account: ACCOUNT, capabilities: { owner: true, sitter: false } }),
  });
  await page.goto(BASE + "/?view=explore");
  await page.locator(".sitter-list [data-current]").waitFor();
  await page.waitForTimeout(1200);
  const ground = await card(page);
  await page.locator(PANELS[name]).first().click();
  await page.locator(".notif-panel[data-shown]").waitFor();
  /* Settled, and nothing asked of the page meanwhile: a question can be what
     makes it paint. */
  await page.waitForTimeout(1500);
  const png = await page.screenshot();
  const box = await page.locator(".notif-panel").boundingBox();
  const seen = await painted(page, png, Math.round(box.x + 12), Math.round(box.y + box.height / 2));
  /* Its shadow darkens the page just under it, and not further down. */
  const [under, x] = [box.y + box.height, Math.round(box.x + box.width / 2)];
  if (under + 150 < height) {
    const [near, far] = [await painted(page, png, x, Math.round(under + 8)), await painted(page, png, x, Math.round(under + 150))];
    check(`${name} ${width}: its shadow is painted`, far[0] - near[0] > 8, `${near} near, ${far} far`);
  }
  check(`${name} ${width}: the panel is painted`, seen.every((v, i) => Math.abs(v - ground[i]) <= 3), `${seen} for ${ground}`);
  check(`${name} ${width}: no browser error`, !page.errors.length);
  await context.close();
}
await done();
