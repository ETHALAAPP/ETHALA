import { open, BASE, check, done, ACCOUNT, seedState } from "./lib.mjs";

const { page, context } = await open({
  lang: "fr", viewport: { width: 1366, height: 900 },
  state: seedState({ account: ACCOUNT, capabilities: { owner: true, sitter: false } }),
});
for (const service of ["boarding", "atOwner", "walk"]) {
  await page.goto(BASE + "/?view=explore");
  // Only the centred card is interactive in the rotating list.
  const list = page.locator(".sitter-list").first();
  const rate = list.locator(`[data-current] a[data-service="${service}"]`).first();
  await list.locator("[data-current]").waitFor();
  const count = await list.locator("[data-row-id]").count();
  for (let i = 0; i < count && !await rate.count(); i++) {
    await list.press("ArrowDown");
    await page.locator(".sitter-list[data-moving]").waitFor({ state: "detached" });
  }
  const sitter = await rate.evaluate(el => el.closest("[data-row-id]").dataset.rowId);
  await rate.click();
  await page.locator("[data-booking]").waitFor();
  check(service + " opens the selected sitter", new URL(page.url()).pathname === "/sitters/" + sitter);
  check(service + " selected", await page.locator('[data-booking] [role=radio][aria-checked=true]').getAttribute("value") === service);
}
await page.goto(BASE + "/sitters/karim-b");
await page.locator('article button[data-service="boarding"]').click();
await page.locator('[data-booking] [role=radio][value=walk]').click();
await page.locator("[data-booking] button[aria-label=\'Réduire la demande\']").click();
await page.locator("[data-booking]").waitFor({ state: "detached" });
await page.locator('article button[data-service="boarding"]').click();
check("A fresh rate click overrides a previous draft choice",
  await page.locator('[data-booking] [role=radio][value=boarding]').getAttribute("aria-checked") === "true");
await context.close();
await done();
