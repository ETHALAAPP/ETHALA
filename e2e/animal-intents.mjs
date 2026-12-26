import { pickCombobox, ACCOUNT, BASE, open, seedState, check, done, isoIn, storedState, pickDates, datesOf, placeWay } from "./lib.mjs";

const pets = [{ id: "pet-0", name: "Mimi", species: "cat", age: "2 ans", sex: "female", notes: "Calme", care: {}, details: {} }];
for (const intent of ["search", "publish"]) {
  const { page, context } = await open({ lang: "fr", viewport: { width: 1318, height: 819 }, state: seedState({ account: ACCOUNT, pets }) });
  page.setDefaultTimeout(5000);
  await page.goto(BASE);
  await page.locator('.animal-master [data-current] a[href*="intent=' + intent + '"]').click();
  const panel = page.locator("[data-animal-profile]");
  const next = panel.getByRole("button", { name: "Continuer", exact: true });
  if (new URL(page.url()).searchParams.get("panel") === "needs") await next.click();
  for (const step of ["location", "care"]) {
    await page.waitForURL("**panel=" + step + "**");
    const actions = panel.locator(".step-actions");
    await actions.waitFor();
    /* Updated: a place given by hand names its commune. */
    if (step === "location") {
      await placeWay(panel, "administrative");
      await pickCombobox(page, "Commune", "Hydra");
    }
    const labels = await actions.innerText();
    /* Updated in the UX harmonisation: on the location step « Publier ma
       demande » did what « Continuer » does, so only « Continuer » is left.
       Updated in ETHALA 2.0: the care step too; one step publishes, the last,
       and it alone says so. */
    check(intent + step, labels.includes("Voir les pet-sitters") === (intent === "search")
      && !labels.includes("Publier ma demande") && labels.includes("Continuer") === (step === "location" || intent === "publish"));
    if (step === "location") {
      check("right aligned", await next.evaluate(b => Math.abs(b.parentElement.getBoundingClientRect().right - b.getBoundingClientRect().right) < 1));
      await next.click();
    }
  }
  await panel.getByRole("radio").first().click();
  await pickDates(panel, isoIn(2), isoIn(5));
  await page.evaluate(() => {
    window.moves = [];
    new MutationObserver(() => {
      const move = document.documentElement.dataset.tabMotion;
      if (move) window.moves.push(move);
    }).observe(document.documentElement, { attributes: true, attributeFilter: ["data-tab-motion"] });
  });
  await panel.locator(".step-actions button").click();
  if (intent === "publish") {
    await page.waitForURL("**panel=publish**");
    /* Updated: the step that publishes says so. */
    await panel.getByRole("button", { name: "Publier ma demande", exact: true }).click();
  }
  await page.waitForURL(url => !["care", "publish"].includes(url.searchParams.get("panel")));
  const url = new URL(page.url());
  if (intent === "search") {
    const q = url.searchParams;
    check("filtered explorer", q.get("view") === "explore" && q.get("species") === "cat"
      && q.get("care") === "boarding" && q.get("from") === isoIn(2) && q.get("to") === isoIn(5)
      && !!(q.get("wilaya") || q.get("commune")) && !q.has("panel"));
  } else {
    const id = (await storedState(page)).posts[0].id;
    check("published section", url.pathname === "/owner/requests" && url.searchParams.get("tab") === "sent");
    if (url.pathname === "/owner/requests") {
      const row = page.locator('a[data-request-card="post-' + id + '"]:visible').first();
      await row.waitFor();
      check("new post in view", await row.evaluate(el => el.getBoundingClientRect().top < innerHeight));
    }
  }
  check("tab slide " + intent, await page.evaluate(kind => window.moves.includes(kind), intent === "search" ? "view" : "page"));
  await page.reload();
  if (intent === "search") {
    await page.locator('#home-tab-explore[aria-selected=true]').waitFor();
    await page.getByRole("button", { name: /Filtres/ }).first().click();
    /* Updated in ETHALA 2.0: one filter section open at a time. */
    await page.getByRole("dialog").or(page.locator("[data-filter-panel]")).getByRole("button", { name: /^Dates/ }).first().click();
    await page.locator('[data-date-field=start]').first().waitFor();
    check("restored dates", (await datesOf(page)).join() === [isoIn(2), isoIn(5)].join());
  } else {
    await page.locator('a[data-request-card="post-' + url.searchParams.get("published") + '"]:visible').first().waitFor();
  }
  await context.close();
}
await done();
