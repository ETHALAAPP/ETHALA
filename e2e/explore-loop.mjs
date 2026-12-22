import { ACCOUNT, BASE, check, done, open, seedState } from "./lib.mjs";

for (const width of [1308, 375]) {
  const { page, context } = await open({
    lang: "fr", viewport: { width, height: 836 },
    state: seedState({ account: ACCOUNT, capabilities: { owner: true, sitter: false } }),
  });
  await page.goto(BASE + "/?view=explore");
  const rows = page.locator("[data-row-id]");
  await rows.first().waitFor();
  await page.waitForTimeout(450);
  const ids = await rows.evaluateAll(nodes => nodes.map(n => n.dataset.rowId));
  /* In front, still, whole inside its stage, and the page has not moved. */
  const aligned = async id => {
    await page.waitForTimeout(500);
    return page.locator('[data-row-id="' + id + '"]').evaluate(async el => {
      const [before, stage] = [el.getBoundingClientRect(), el.parentElement.getBoundingClientRect()];
      await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
      const now = el.getBoundingClientRect();
      return window.scrollY === 0 && el.hasAttribute("data-current") && Math.abs(now.top - before.top) < 1
        && now.top >= stage.top - 1 && now.bottom <= stage.bottom + 1;
    });
  };
  check("No decorative ticks " + width, await page.locator("[data-tick]").count() === 0);
  if (width > 1000) {
    await page.mouse.move(245, 480);
    /* Sent together, as a wheel does: waiting for the page between two notches
       would turn one gesture into several on a busy machine. */
    await Promise.all([110, 98, 75, 51, 24, 9, 3].map(dy => page.mouse.wheel(0, dy)));
    check("Inertia advances one card", await aligned(ids[1]));
    await page.mouse.wheel(0, 100);
    await page.waitForTimeout(90);
    await page.mouse.wheel(0, -100);
    check("Reverse mid-flight", await aligned(ids[1]));
    await page.mouse.wheel(0, -100);
    check("Back to first", await aligned(ids[0]));
    await page.mouse.wheel(0, -100);
    check("First to last", await aligned(ids.at(-1)));
    await page.mouse.wheel(0, 100);
    check("Last to first", await aligned(ids[0]));
    await page.mouse.move(100, 610);
    await page.mouse.down();
    await page.mouse.move(100, 465, { steps: 10 });
    await page.mouse.up();
    check("Independent mouse drag", await aligned(ids[1]));
    await page.locator(".sitter-list").focus();
    await page.keyboard.press("ArrowUp");
    check("Keyboard previous", await aligned(ids[0]));
    await page.reload();
    await rows.first().waitFor();
    check("Reload keeps the loop position", await aligned(ids[0]));
    await page.locator('[data-row-id="' + ids[0] + '"] a').first().click();
    await page.waitForURL(/\/sitters\//);
    await page.goBack();
    await rows.first().waitFor();
    check("Back restores the loop position", await aligned(ids[0]));
  } else {
    const session = await context.newCDPSession(page);
    const touch = (type, y) => session.send("Input.dispatchTouchEvent", {
      type, touchPoints: y ? [{ x: 160, y }] : [],
    });
    await touch("touchStart", 620);
    for (let y = 590; y > 65; y -= 36) await touch("touchMove", y);
    await touch("touchEnd");
    check("One long swipe advances one card", await aligned(ids[1]));
    await touch("touchStart", 455);
    await touch("touchMove", 545);
    await touch("touchEnd");
    check("Reverse swipe snaps to the same origin", await aligned(ids[0]));
    await page.goto(BASE + "/?view=explore&display=map");
  }
  /* The pin of a sitter who is not in front (one that stands alone). */
  const marker = page.locator("[data-pin]:not([aria-hidden]):not([data-pin-group]):visible").last();
  await marker.waitFor({ timeout: 10000 });
  const id = await marker.getAttribute("data-pin");
  await marker.click();
  if (width < 1000) await page.getByRole("button", { name: "Voir dans la liste" }).click();
  check("Marker brings corresponding card into view " + width, await rows.first().isVisible() && await aligned(id));
  if (width > 1000) {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(BASE + "/?view=explore&species=dog&care=atOwner");
    await rows.first().waitFor();
    const pair = await rows.evaluateAll(nodes => nodes.map(n => n.dataset.rowId));
    await page.mouse.move(230, 485);
    await page.mouse.wheel(0, 100);
    check("Filtered pair, second result", pair.length === 2 && await aligned(pair[1]));
    await page.mouse.wheel(0, 100);
    check("Filtered pair loops with reduced motion", await aligned(pair[0]));
  }
  check("No browser errors " + width, !page.errors.length);
  await context.close();
}
await done();
