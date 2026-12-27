import { ACCOUNT, BASE, check, done, isoIn, open, seedState, pickDates, datesOf } from "./lib.mjs";

for (const width of [1318, 390]) {
  const { page, context } = await open({ lang: "fr", viewport: { width, height: 820 },
    state: seedState({ account: ACCOUNT, capabilities: { owner: true, sitter: false },
      pets: [{ id: "milo", name: "Milo", species: "dog", details: {}, care: {} }] }) });
  page.setDefaultTimeout(5000);
  const sent = BASE + "/owner/requests?tab=sent";
  const panel = page.locator("[data-booking]");
  const draft = page.locator("[data-draft] a").first();
  await page.goto(BASE + "/sitters/amina-b?booking=when&care=boarding&from=" + isoIn(32) + "&to=" + isoIn(34));
  await panel.locator("[data-continue]").waitFor();
  for (const [i,step] of ["when", "pet", "review"].entries()) {
    if (i) await panel.locator("[data-continue]").click();
    await panel.locator("h3[data-panel-heading]").filter({hasText: (i+1)+" / 3"}).waitFor();
    await page.goto(sent);
    await draft.waitFor();
    const href = new URL(await draft.getAttribute("href"), BASE);
    const direct = href.pathname === "/sitters/amina-b" && href.searchParams.get("booking") === step;
    check(width+" direct draft to "+step, direct, href.pathname+href.search);
    if (!direct) break;
    const history = await page.evaluate(() => window.history.length);
    await draft.click();
    await panel.waitFor();
    const motion = await page.evaluate(() => {
      const root = document.documentElement;
      /* Updated 2026-12-27: the direction is told to the picture itself
         (`lib/moving-values.ts`), not to the whole document. */
      return [root.dataset.tabMotion, getComputedStyle(root, "::view-transition").getPropertyValue("--tab-dir").trim()];
    });
    check(width+" horizontal slide from left", motion[0]==="animal" && motion[1]==="-1", JSON.stringify(motion));
    await page.waitForTimeout(550);
    check(width+" restored "+step, await panel.locator("h3[data-panel-heading]").innerText().then(t=>t.includes((i+1)+" / 3")) &&
      await page.evaluate(()=>window.history.length)===history+1 && new URL(page.url()).searchParams.get("from")===isoIn(32));
    if (width < 1024) check("mobile panel in view",await panel.evaluate(n=>n.getBoundingClientRect().top<innerHeight));
    if (step==="review") {
      check("review contains the selected animal", (await panel.innerText()).includes("Milo"));
      await page.reload();
      await panel.locator("[data-send]").waitFor();
      await page.goBack();
      await draft.waitFor();
      check("Back returns to Requests", page.url()===sent);
    }
  }
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(BASE + "/sitters/amina-b?booking=when&care=boarding");
  await pickDates(panel, isoIn(35));
  await page.goto(sent);
  await draft.click();
  await panel.locator("[data-date-field=start]").waitFor();
  check(width+" partial stay keeps the start and requires the end",
    (await datesOf(panel)).join() === [isoIn(35), ""].join() &&
    await panel.locator("[data-continue]").isDisabled());
  check(width+" reduced motion skips the slide", !await page.locator("html[data-tab-motion]").count());
  await context.close();
}
await done();
