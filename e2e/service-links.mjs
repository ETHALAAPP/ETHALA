import { open, BASE, check, done, ACCOUNT, seedState } from "./lib.mjs";

const { page, context } = await open({
  lang: "fr", viewport: { width: 1366, height: 900 },
  state: seedState({ account: ACCOUNT, capabilities: { owner: true, sitter: false } }),
});
for (const service of ["boarding", "atOwner", "walk"]) {
  await page.goto(BASE + "/?view=explore");
  const rate = page.locator(`[data-row-id] a[data-service="${service}"]`).first();
  const sitter = await rate.evaluate(el => el.closest("[data-row-id]").dataset.rowId);
  await rate.click();
  await page.locator("#request-when").waitFor();
  check(service + " opens the selected sitter", new URL(page.url()).pathname === "/owner/request/" + sitter + "/when");
  check(service + " selected", await page.locator('#request-when [role=radio][aria-checked=true]').getAttribute("value") === service);
}
await page.goto(BASE + "/sitters/karim-b");
await page.locator('a[data-service="boarding"]').click();
await page.locator('#request-when [role=radio][value=walk]').click();
await page.goBack();
await page.locator('a[data-service="boarding"]').click();
check("A fresh rate click overrides a previous draft choice",
  await page.locator('#request-when [role=radio][value=boarding]').getAttribute("aria-checked") === "true");
await context.close();
await done();
