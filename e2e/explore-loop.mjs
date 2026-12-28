import { ACCOUNT, BASE, check, done, filterGroup, open, seedState } from "./lib.mjs";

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
  const front = () => page.locator(".sitter-list [data-current]").getAttribute("data-row-id");
  const at = async () => ids.indexOf(await front());
  check("No decorative ticks " + width, await page.locator("[data-tick]").count() === 0);
  if (width > 1000) {
    await page.mouse.move(245, 480);
    /* Updated in the wheel stack (ETHALA UI UX STUFF.md): one mouse notch is
       one card; the stack no longer loops — the first and last cards are ends. */
    await page.mouse.wheel(0, 100);
    check("One notch advances one card", await aligned(ids[1]));
    await page.mouse.wheel(0, 100);
    await page.waitForTimeout(90);
    await page.mouse.wheel(0, -100);
    check("Reverse mid-flight", await aligned(ids[1]));
    await page.mouse.wheel(0, -100);
    check("Back to first", await aligned(ids[0]));
    await page.mouse.wheel(0, -100);
    check("The first card is an end (no loop)", await aligned(ids[0]));
    await page.mouse.move(100, 610);
    await page.mouse.down();
    await page.mouse.move(100, 465, { steps: 10 });
    await page.mouse.up();
    await page.waitForTimeout(700);
    const dragged = await at();
    check("Mouse drag moves the stack (velocity decides how far)", dragged > 0 && await aligned(ids[dragged]));
    await page.locator(".sitter-list").focus();
    await page.keyboard.press("ArrowUp");
    check("Keyboard previous", await aligned(ids[dragged - 1]));
    const kept = ids[dragged - 1];
    await page.reload();
    await rows.first().waitFor();
    check("Reload keeps the stack position", await aligned(kept));
    await page.locator('[data-row-id="' + kept + '"] a').first().click();
    await page.waitForURL(/\/sitters\//);
    await page.goBack();
    await rows.first().waitFor();
    check("Back restores the stack position", await aligned(kept));
  } else {
    const session = await context.newCDPSession(page);
    const touch = (type, y) => session.send("Input.dispatchTouchEvent", {
      type, touchPoints: y ? [{ x: 160, y }] : [],
    });
    await touch("touchStart", 620);
    for (let y = 590; y > 65; y -= 36) await touch("touchMove", y);
    await touch("touchEnd");
    /* Updated in the wheel stack: a long, fast swipe may cross several cards. */
    await page.waitForTimeout(900);
    const swiped = await at();
    check("One long swipe advances", swiped > 0 && await aligned(ids[swiped]));
    await touch("touchStart", 455);
    /* Updated in ETHALA 2.0: a finger moves in steps, not in one jump. */
    for (let y = 470; y <= 545; y += 15) { await touch("touchMove", y); await page.waitForTimeout(16); }
    await touch("touchEnd");
    await page.waitForTimeout(900);
    const back = await at();
    check("Reverse swipe moves back and snaps onto a card", back < swiped && await aligned(ids[back]));
    await page.goto(BASE + "/?view=explore&display=map");
  }
  /* The pin of a sitter who is not in front (one that stands alone). */
  const marker = page.locator("[data-pin]:not([aria-hidden]):not([data-pin-group]):visible").last();
  await marker.waitFor({ timeout: 10000 });
  const id = await marker.getAttribute("data-pin");
  await marker.click();
  if (width < 1000) await page.getByRole("button", { name: "Voir dans la liste" }).click();
  check("Marker brings corresponding card into view " + width, await aligned(id));
  if (width > 1000) {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(BASE + "/?view=explore&species=dog&care=atOwner");
    await rows.first().waitFor();
    const pair = await rows.evaluateAll(nodes => nodes.map(n => n.dataset.rowId));
    await page.mouse.move(230, 485);
    await page.mouse.wheel(0, 100);
    check("Filtered pair, second result", pair.length === 2 && await aligned(pair[1]));
    await page.mouse.wheel(0, 100);
    /* Updated in the wheel stack: the last card is an end. */
    check("Filtered pair stops at its last card with reduced motion", await aligned(pair[1]));
  }
  check("No browser errors " + width, !page.errors.length);
  await context.close();
}

/* Added 2026-12-27: a card that was out of sight at the back of the stack and
   that a filter leaves alone in it was still hidden: an empty screen.
   Updated 2026-12-28: out of sight is now the card's own opacity, at 0; it
   was its `visibility`, which styled everything the card holds again. */
for (const width of [1308, 375]) {
  const { page, context } = await open({
    lang: "fr", viewport: { width, height: 836 },
    state: seedState({ account: ACCOUNT, capabilities: { owner: true, sitter: false } }),
  });
  await page.goto(BASE + "/?view=explore");
  const rows = page.locator("[data-row-id]");
  await page.locator(".sitter-list [data-current]").waitFor();
  const back = await page.locator('[data-row-id="mehdi-s"]').evaluate(n => getComputedStyle(n).opacity);
  await page.getByRole("button", { name: /^Filtres/ }).click();
  await (await filterGroup(page, "Animal")).getByRole("radio", { name: "Perroquet", exact: true }).click();
  await page.getByRole("dialog").getByRole("button", { name: /^(Afficher|Voir) / }).click();
  await page.waitForFunction(() => location.search.includes("species=parrot"));
  await page.waitForTimeout(500);
  const left = await rows.evaluateAll(nodes => nodes.map(n => [n.dataset.rowId, getComputedStyle(n).visibility, n.inert, getComputedStyle(n).opacity].join()));
  check("A card from the back is in sight once alone " + width, back === "0" && left.join("|") === "mehdi-s,visible,false,1", back + " → " + left.join("|"));
  await context.close();
}
await done();
