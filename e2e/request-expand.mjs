import { ACCOUNT, BASE, check, done, isoIn, open, seedState } from "./lib.mjs";

const pet = { id: "pet-rex", name: "Rex", age: "3 ans", sex: "unknown", notes: "", species: "dog", details: { size: "medium" } };
const request = {
  id: "req-1", createdAt: new Date().toISOString(), sitterId: "yasmine-t", pet,
  careType: "boarding", dates: { start: isoIn(5), end: isoIn(7) },
  communeCode: "hydra", ownerName: "Lina K.", displayedRate: { amount: 900, careType: "boarding" },
  status: "pending", respondedAt: null,
};
for (const [width, reducedMotion] of [[1318, "no-preference"], [390, "no-preference"], [390, "reduce"]]) {
  const { page, context } = await open({ lang: "fr", reducedMotion, viewport: { width, height: 820 },
    state: seedState({ account: ACCOUNT, capabilities: { owner: true, sitter: false },
      pets: [{ ...pet, care: {} }], requests: [request, { ...request, id: "older", status: "declined", respondedAt: request.createdAt }] }) });
  page.setDefaultTimeout(4000);
  await page.goto(BASE + "/owner/requests?tab=sent");
  /* Updated in ETHALA 2.0: from 1024px a request opens in Demandes itself
     (`&open=`), so its card is found by its name, not by its address. */
  const card = page.locator('a[data-request-card="request-req-1"]:visible');
  const verify = async direction => {
    const active = await page.waitForFunction(dir =>
      document.documentElement.dataset.profileMotion === dir && document.getAnimations().some(a =>
        a.effect?.pseudoElement === "::view-transition-group(sitter-sheet)"), direction,
        { timeout: 750 }).then(() => true, () => false);
    check(width + " " + direction + " " + reducedMotion, active === (reducedMotion !== "reduce"));
    await page.waitForFunction(() => !document.documentElement.dataset.profileMotion);
  };
  await card.click();
  await verify("expand");
  /* Updated in ETHALA 2.0: the icon is the supplied pack's symbol. */
  await page.locator('header button:has([data-symbol="chevron.backward"])').click();
  await verify("collapse");
  await card.waitFor();
  check("back to sent requests", !page.errors.length && page.url().endsWith("?tab=sent"));
  const listKey = await page.evaluate(() => history.state.key);
  await card.click();
  await verify("expand");
  /* Updated in ETHALA 2.0: a screen of its own on a phone; on a wide one the
     request opens in Demandes, under the app's own bar, with its way back. */
  check("focus screen with back only", width >= 1024
    ? await page.locator('header button:has([data-symbol="chevron.backward"])').isVisible() && await page.locator("header nav:visible").count() === 1
    : await page.locator('header nav:visible, nav.fixed:visible').count() === 0);
  check("open tracking panel and request sheet", await page.locator(".booking-layout article[data-request-detail]").count() === 1 &&
    await page.locator(".booking-panel[data-booking] #request-panel-title").textContent() === "Votre demande");
  if (width >= 1024) {
    check("four steps with one current", await page.locator(".booking-steps li").count() === 4 &&
      await page.locator(".booking-steps [aria-current=step]").count() === 1);
  }
  await page.goBack();
  await verify("collapse");
  check("Requests returns to the original list entry", page.url().endsWith("?tab=sent") &&
    await page.evaluate(() => history.state.key) === listKey);
  if (width === 1318) {
    await page.getByRole("button", { name: /Historique/ }).click();
    const older = page.locator('a[data-request-card="request-older"]:visible');
    await older.click();
    await verify("expand");
    check("declined ends after sent", await page.locator(".booking-steps li").count() === 2);
    await page.goBack();
    await verify("collapse");
    check("history remains expanded", await older.isVisible());
  }
  await context.close();
}
await done();
