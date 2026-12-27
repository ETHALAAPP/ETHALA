/* Light and dark, pressed again and again. The circle that opens is steered,
   never stacked: a second press turns it back from where it is, and nothing of
   it is left for the next transition. What was left behind closed the page in
   Chromium 159 (Brave, Chrome) as soon as words were selected, which a quick
   double press does by itself: presses here carry their real click count.
   The browser of this file may be newer than the one that failed:
     PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=<brave or chrome> node e2e/theme-rapid.mjs */
import { ACCOUNT, BASE, check, done, open, publishedSitter, seedState } from "./lib.mjs";

const REX = { id: "pet-rex", species: "dog", name: "Rex", breed: "", age: "3 years", size: "medium", notes: "", photoUrl: null };
const state = seedState({ account: ACCOUNT, capabilities: { owner: true, sitter: true }, activeWorkspace: "owner", pets: [REX], sitter: publishedSitter() });
const WIDE = { width: 1440, height: 900 };

const watch = (page) => page.evaluate(() => {
  window.__circles = [];
  const original = Element.prototype.animate;
  Element.prototype.animate = function (frames, options) {
    const made = original.call(this, frames, options);
    if (options?.pseudoElement?.startsWith("::view-transition")) window.__circles.push(made);
    return made;
  };
  window.__frames = [];
  const root = document.documentElement;
  const look = (now) => {
    const clip = root.dataset.themeMotion ? getComputedStyle(root, "::view-transition-new(root)").clipPath : "";
    window.__frames.push([now, root.dataset.theme, parseFloat(clip.match(/circle\(([\d.]+)px/)?.[1] ?? "-1")]);
    requestAnimationFrame(look);
  };
  requestAnimationFrame(look);
});
const theme = (page) => page.evaluate(() => document.documentElement.dataset.theme);
const still = (page) => page.waitForFunction(() => !document.documentElement.dataset.themeMotion);
const left = (page) => page.evaluate(() => window.__circles.filter((circle) => circle.playState !== "idle").length);
const centre = async (locator) => {
  const box = await locator.boundingBox();
  return [box.x + box.width / 2, box.y + box.height / 2];
};
/** Quick presses of a real mouse: the second is a double click, and so on.
    `hold`: how long the button stays down, about 80 ms for a person. */
const press = async (page, [x, y], times, gap, hold = 0) => {
  await page.mouse.move(x, y);
  for (let i = 1; i <= times; i++) {
    await page.mouse.down({ clickCount: i });
    if (hold) await page.waitForTimeout(hold);
    await page.mouse.up({ clickCount: i });
    if (i < times) await page.waitForTimeout(gap);
  }
};
const start = async (path, options = {}) => {
  const opened = await open({ viewport: WIDE, state, ...options });
  opened.crashed = false;
  opened.page.on("crash", () => (opened.crashed = true));
  await opened.page.goto(BASE + path);
  await opened.page.locator("[data-theme-toggle]:visible").first().waitFor();
  await opened.page.waitForTimeout(500);
  await watch(opened.page);
  return opened;
};

/* 1. Any number of presses, at any pace: alive, on the theme asked for last */
for (const [times, gap, hold] of [[2, 60], [2, 200], [3, 120], [6, 90], [9, 40], [12, 170], [9, 60, 80], [5, 560, 90]]) {
  const run = await start("/?view=explore");
  const { page, context } = run;
  const at = await centre(page.locator("[data-theme-toggle]:visible").first());
  try {
    await press(page, at, times, gap, hold);
    await still(page);
    const wanted = times % 2 ? "dark" : "light";
    check(`${times} presses, ${gap} ms apart · on the theme asked for last`, (await theme(page)) === wanted && (await page.evaluate(() => localStorage.getItem("ethala.theme"))) === wanted);
    check(`${times} presses, ${gap} ms apart · no circle is left`, (await left(page)) === 0, String(await left(page)));
    check(`${times} presses, ${gap} ms apart · no words are selected`, (await page.evaluate(() => String(getSelection()))) === "", await page.evaluate(() => String(getSelection()).slice(0, 60)));
    await press(page, at, 1, 0);
    await still(page);
    check(`${times} presses, ${gap} ms apart · the control still answers`, (await theme(page)) !== wanted);
  } catch (error) {
    if (!run.crashed) throw error;
  }
  check(`${times} presses, ${gap} ms apart · the page is alive`, !run.crashed && !page.errors.length, page.errors.join(" | "));
  await context.close();
}

/* 2. Words already selected, in the page */
{
  const run = await start("/account");
  const { page, context } = run;
  await page.evaluate(() => getSelection().selectAllChildren(document.querySelector("main h1, main h2")));
  const at = await centre(page.locator("header [data-theme-toggle]"));
  await press(page, at, 4, 130).then(() => still(page)).catch((error) => { if (!run.crashed) throw error; });
  check("words selected · the page is alive", !run.crashed);
  if (!run.crashed) check("words selected · back where it was, no circle left", (await theme(page)) === "light" && (await left(page)) === 0);
  await context.close();
}

/* 3. Pressed again half way: the same circle closes from where it is, then opens again */
{
  const { page, context } = await start("/account");
  const at = await centre(page.locator("header [data-theme-toggle]"));
  const reach = (r) => page.waitForFunction((r) => window.__frames.at(-1)[2] > r, r);
  await press(page, at, 1, 0);
  await reach(500);
  const turned = await page.evaluate(() => window.__frames.length);
  await page.mouse.down({ clickCount: 2 });
  await page.mouse.up({ clickCount: 2 });
  await page.waitForFunction((from) => window.__frames.slice(from).some(([, , r], i, all) => i > 1 && r >= 0 && r < all[i - 1][2] - 20), turned);
  await page.mouse.down({ clickCount: 3 });
  await page.mouse.up({ clickCount: 3 });
  await still(page);
  const frames = (await page.evaluate(() => window.__frames)).filter(([, , r]) => r >= 0);
  const speeds = frames.slice(1).map(([now, , r], i) => Math.abs(r - frames[i][2]) / Math.max(8, now - frames[i][0]));
  check("steered · one circle for the three presses", (await page.evaluate(() => window.__circles.length)) === 1);
  check("steered · it never jumps", Math.max(...speeds) < 8, `${Math.max(...speeds).toFixed(1)} px per ms at most`);
  check("steered · it ends on what was asked for last", (await theme(page)) === "dark");

  /* Left to close, it leaves the page on its first theme without a flash. */
  await press(page, at, 1, 0);
  await reach(400);
  await page.evaluate(() => { window.__frames.length = 0; });
  await press(page, at, 1, 0);
  await still(page);
  await page.waitForTimeout(100);
  const closing = await page.evaluate(() => window.__frames);
  const painted = closing.findIndex(([, now]) => now === "dark");
  check("steered · closed, the old theme is back only once the circle is shut", painted > 0 && closing.slice(0, painted).at(-1)[2] < 60 && closing.slice(painted).every(([, now]) => now === "dark"), JSON.stringify(closing.slice(Math.max(0, painted - 2), painted + 2)));
  await context.close();
}

/* 4. A press on something else during the opening still reaches it */
{
  const { page, context } = await start("/account");
  const at = await centre(page.locator("header [data-theme-toggle]"));
  const link = await centre(page.locator("header nav a").nth(1));
  await press(page, at, 1, 0);
  await page.waitForFunction(() => window.__frames.at(-1)[2] > 100);
  await press(page, link, 1, 0);
  await page.waitForURL(/\/owner\/requests/);
  check("a link pressed during the opening · followed, on the new theme", (await theme(page)) === "dark" && (await left(page)) === 0);
  await context.close();
}

/* 5. Paramètres: another answer steers the same circle; the keyboard too */
{
  const { page, context } = await start("/settings/preferences");
  const choice = (name) => page.getByRole("radiogroup", { name: "Appearance" }).getByRole("radio", { name, exact: true });
  const [dark, light] = [await centre(choice("Dark")), await centre(choice("Light"))];
  await press(page, dark, 1, 0);
  await page.waitForFunction(() => window.__frames.at(-1)[2] > 200);
  await press(page, light, 1, 0);
  await still(page);
  check("Paramètres · « Light » during the opening closes the same circle", (await theme(page)) === "light" && (await page.evaluate(() => window.__circles.length)) === 1);
  check("… and is the answer shown", (await choice("Light").getAttribute("aria-checked")) === "true");
  await page.locator("header [data-theme-toggle]").focus();
  for (let i = 0; i < 5; i++) await page.keyboard.press("Enter");
  await still(page);
  check("keyboard · five quick presses", (await theme(page)) === "dark" && (await left(page)) === 0);
  await context.close();
}

/* 6. Reduced motion: the fade is steered the same way */
{
  const { page, context } = await start("/account", { reducedMotion: "reduce" });
  const at = await centre(page.locator("header [data-theme-toggle]"));
  await press(page, at, 4, 60);
  await still(page);
  check("reduced motion · four quick presses, no circle", (await theme(page)) === "light" && (await page.evaluate(() => window.__circles.length)) === 0);
  await context.close();
}

await done();
