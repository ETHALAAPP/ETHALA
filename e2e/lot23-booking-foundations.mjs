import { ACCOUNT, BASE, check, done, isoIn, open, pickDates, datesOf, clean, seedState } from "./lib.mjs";

const state = seedState({ account: ACCOUNT, capabilities: { owner: true, sitter: false } });
/* Updated in ETHALA 2.0: the request is the panel of the sitter's profile, and
   its days are chosen on the one calendar. */
const request = BASE + "/sitters/amina-b?booking=when";
const booking = page => page.locator("[data-booking]");
const action = page => booking(page).locator("[data-continue]");

{
  const { page, context } = await open({ state, lang: "fr", viewport: { width: 1366, height: 900 } });
  // Hold the route module, not the data or the UI clock.
  let resume;
  const gate = new Promise(resolve => { resume = resolve; });
  await page.route(/\/SitterProfile(?:\.tsx|[-.][\w-]+\.js)(?:\?|$)/, async route => { await gate; await route.continue(); });
  const loaded = page.goto(BASE + "/sitters/amina-b");
  const skeleton = page.locator('[aria-busy=true] [aria-hidden=true]').first();
  await skeleton.waitFor({ timeout: 5000 }).catch(() => {});
  check("A delayed profile has a shaped placeholder and a live loading message",
    await skeleton.isVisible() && !!(await page.locator('[aria-busy=true] [role=status]').first().textContent({ timeout: 500 }).catch(() => "")));
  resume();
  await loaded;
  check("The real profile replaces the placeholder", !await skeleton.count() && await page.locator("article h1").isVisible());
  const trigger = page.locator('[aria-controls="profile-hosting-details"]');
  const details = page.locator("#profile-hosting-details");
  await trigger.focus();
  const animates = await trigger.evaluate(async button => {
    button.click();
    const panel = document.getElementById(button.getAttribute("aria-controls"));
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    const moving = panel.getAnimations({ subtree: true }).length > 0;
    button.click();
    button.click();
    return moving;
  });
  check("Details animate and reverse without losing keyboard focus", animates &&
    await trigger.evaluate(el => el === document.activeElement) && await details.isVisible());
  await trigger.press("Space");
  await details.waitFor({ state: "hidden", timeout: 1200 }).catch(() => {});
  check("The disclosure closes completely", !await details.isVisible());
  await page.goto(request);
  const back = page.getByRole("button", { name: "Retour", exact: true }).first();
  const arrow = back.locator("svg");
  const before = await arrow.boundingBox();
  const width = (await back.boundingBox()).width;
  await page.keyboard.press("Shift+Tab");
  await back.focus();
  await back.evaluate(async el => { await Promise.allSettled(el.getAnimations({ subtree: true }).map(a => a.finished)); });
  check("Keyboard focus reveals the label without moving the arrow", (await back.boundingBox()).width > width + 20 &&
    Math.abs((await arrow.boundingBox()).x - before.x) < 1);
  await context.close();
}

{
  const { page, context } = await open({ state });
  await page.goto(request);
  const next = action(page);
  await next.waitFor();
  check("An untouched form is quiet and cannot continue", await next.isDisabled() && !await page.locator("form [role=alert]").count());
  await page.locator('[role=radio][value=boarding]').click();
  await pickDates(booking(page), isoIn(3), isoIn(20));
  check("Declared unavailability blocks progress immediately", await next.isDisabled() && await page.locator("form [role=alert]").isVisible());
  await pickDates(booking(page), null, isoIn(5));
  check("Correcting the period clears the error and marks both dates valid", await next.isEnabled() &&
    await page.locator("[data-date-field]:not([aria-invalid=true])").count() === 2 &&
    /* Updated: the message folds away over 300 ms, inert and unread from the
       first frame; what counts is that nothing still announces it. */
    !await page.evaluate(() => [...document.querySelectorAll("form [role=alert]")].some(el => !el.closest("[inert]"))));
  await page.reload();
  await next.waitFor();
  check("Valid draft survives refresh", (await datesOf(page))[1] === isoIn(5) && await next.isEnabled());
  /* Updated: a past day can no longer be typed; the calendar does not offer it. */
  await booking(page).locator("[data-date-field=start]").click();
  const past = booking(page).locator(`button[data-iso="${isoIn(-1)}"]`);
  check("A past day cannot be chosen", await past.count() === 0 || await past.isDisabled());
  /* Retired in ETHALA 2.0: the push between the two request pages. Its steps
     are stacked in one panel, forward then back (booking-motion covers them). */
  await next.click();
  await booking(page).locator("[data-step-motion=advance]").waitFor();
  check("Advancing keeps the profile", new URL(page.url()).pathname === "/sitters/amina-b" && /^2 \/ 3/.test(clean(await booking(page).locator("h3[data-panel-heading]").innerText())));
  await booking(page).getByRole("button", { name: /Care and dates/ }).click();
  await booking(page).locator("[data-step-motion=retreat]").waitFor();
  check("Editing comes back the other way, with the same dates", (await datesOf(page))[1] === isoIn(5));
  check("No application errors", page.errors.length === 0, page.errors.join(" | "));
  await context.close();
}

{
  const { page, context } = await open({ state, lang: "ar", reducedMotion: "reduce", viewport: { width: 320, height: 710 } });
  await page.goto(request + "&care=walk");
  await pickDates(booking(page), isoIn(3));
  check("One walk day works in Arabic without overflow or motion", await action(page).isEnabled() &&
    await page.evaluate(() => document.dir === "rtl" && document.documentElement.scrollWidth <= innerWidth &&
      !document.getAnimations().some(a => a.effect.getComputedTiming().duration > 1)));
  await context.close();
}
// Use the browser's actual observer, scroll positions and animation frames.
for (const mode of ["normal", "reduce", "low-power"]) {
  const { page, context } = await open({ state, viewport: { width: 1280, height: 640 },
    reducedMotion: mode === "reduce" ? "reduce" : "no-preference" });
  await page.addInitScript(mode => {
    Object.defineProperty(navigator, "hardwareConcurrency", { value: mode === "low-power" ? 2 : 8 });
    Object.defineProperty(navigator, "deviceMemory", { value: 8 });
    window.entries = [];
    const animate = Element.prototype.animate;
    Element.prototype.animate = function (frames, options) {
      if (this.matches("li") && options?.duration === 240) window.entries.push(frames[0].transform);
      return animate.call(this, frames, options);
    };
  }, mode);
  await page.goto(BASE + "/?view=explore");
  const rows = page.locator("[data-row-id]");
  await rows.first().waitFor();
  await page.waitForTimeout(350);
  const count = await rows.count();
  await rows.last().evaluate(el => el.scrollIntoView({ block: "center", behavior: "instant" }));
  await page.waitForTimeout(420);
  const down = await page.evaluate(() => window.entries.splice(0));
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await page.waitForTimeout(420);
  const up = await page.evaluate(() => window.entries);
  check("scroll preserves the list in " + mode, count === await rows.count() && count > 3 && !page.errors.length);
  /* Retired: « new cards enter from below, returning ones from above » — the
     results are one stack whose front card moves (e2e/explore-loop.mjs). */
  if (mode !== "normal") {
    check("cards stay still in " + mode, !down.length && !up.length);
  }
  await context.close();
}
await done();
