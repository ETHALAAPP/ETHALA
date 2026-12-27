/* The bar at the top does not move from one tab to the next. A page that
   scrolls has a scrollbar and a short one has none; a test browser hides
   them, so this file asks for real ones, the only way to see it. */
import { ACCOUNT, BASE, check, done, isoIn, launch, open, publishedSitter, seedState } from "./lib.mjs";

await launch({ ignoreDefaultArgs: ["--hide-scrollbars"] });

const REX = { id: "pet-rex", species: "dog", name: "Rex", breed: "", age: "3 years", size: "medium", notes: "", photoUrl: null };
const request = (n) => ({
  id: `req-${n}`, status: "pending", sitterId: "amina-b", ownerName: "Lina K.", pet: { id: "pet-rex", name: "Rex", species: "dog", age: "3 years", notes: "" }, careType: "boarding",
  communeCode: "hydra", createdAt: "2026-01-02T10:00:00.000Z", respondedAt: null, dates: { start: isoIn(4 + n), end: isoIn(6 + n) }, displayedRate: { amount: 900, careType: "boarding" },
});
/* « Demandes » is long, « Accueil » is short: the two the shift was seen between. */
const state = seedState({ account: ACCOUNT, capabilities: { owner: true, sitter: true }, activeWorkspace: "owner", pets: [REX], sitter: publishedSitter(), requests: [1, 2, 3, 4, 5, 6, 7, 8].map(request) });

for (const [width, lang] of [[1440, "fr"], [1440, "ar"], [1920, "fr"], [1180, "fr"], [800, "fr"]]) {
  const { page, context } = await open({ viewport: { width, height: 800 }, lang, state });
  await page.goto(BASE + "/");
  await page.waitForTimeout(700);
  await page.evaluate(() => {
    window.__seen = [];
    const parts = [".app-header", ".header-start a", "nav a:nth-of-type(1)", ".notif-bell", ".space-signature"].map((part, i) => (i ? `.app-header ${part}` : part));
    const look = () => {
      const row = [document.documentElement.clientWidth < innerWidth, ...parts.map((part) => document.querySelector(part)?.getBoundingClientRect()).map((box) => box && [box.left.toFixed(1), box.top.toFixed(1), box.width.toFixed(1)].join())];
      const text = JSON.stringify(row);
      if (window.__seen.at(-1) !== text) window.__seen.push(text);
      requestAnimationFrame(look);
    };
    requestAnimationFrame(look);
  });
  const tabs = page.locator(".app-header nav a");
  for (const at of [1, 0, 1, 2, 3, 0]) {
    await tabs.nth(at).click();
    await page.waitForTimeout(650);
  }
  const seen = (await page.evaluate(() => window.__seen)).map((row) => JSON.parse(row));
  const [bars, places] = [new Set(seen.map(([bar]) => bar)), new Set(seen.map(([, ...rest]) => JSON.stringify(rest)))];
  check(`${lang} ${width} · some pages have a scrollbar, others none`, bars.size === 2);
  check(`${lang} ${width} · the bar and what it holds stay where they are, at every frame`, places.size === 1, [...places].slice(0, 2).join(" then "));

  /* The page stands under the bar as it did: same edges, scrollbar or not. */
  const edges = async () => page.evaluate(() => {
    const [bar, column] = [".app-header > .container", "main .container"].map((part) => [...document.querySelectorAll(part)].find((el) => el.checkVisibility())?.getBoundingClientRect());
    const views = [...document.querySelectorAll(".workspace-tabs")].find((el) => el.checkVisibility()).getBoundingClientRect();
    return { views: Math.abs(views.left + views.right - bar.left - bar.right) / 2, off: Math.max(Math.abs(bar.left - column.left), Math.abs(bar.right - column.right)), bar: bar.right, sideways: document.documentElement.scrollLeft };
  });
  const short = await edges();
  await tabs.nth(1).click();
  await page.waitForTimeout(650);
  const long = await edges();
  check(`${lang} ${width} · the page's column is under the bar's, on both`, short.off < 0.6 && long.off < 0.6 && Math.abs(short.bar - long.bar) < 0.1, `${short.off} and ${long.off}`);
  check(`${lang} ${width} · the row of views is centred like the bar, on both`, short.views < 0.6 && long.views < 0.6, `${short.views} and ${long.views}`);
  await page.evaluate(() => scrollTo(200, 0));
  check(`${lang} ${width} · nothing scrolls sideways`, (await edges()).sideways === 0);
  check(`${lang} ${width} · no browser error`, !page.errors.length, page.errors.join(" | "));
  await context.close();
}
await done();
