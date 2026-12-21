import { ACCOUNT, BASE, check, done, open, seedState } from "./lib.mjs";

for (let i = 0; i < 3; i++) {
  const { page, context } = await open({ lang: "fr", state: seedState({ account: ACCOUNT }) });
  page.setDefaultTimeout(5000);
  await page.goto(BASE);
  await page.evaluate(() => localStorage.setItem("nidz.draft.need-animal", JSON.stringify({
    v: 2, fields: { __form: { category: "dog", name: "Milo", panelStep: 4, sex: "" } },
  })));
  await page.goto(BASE + "/?panel=add");
  const next = page.locator('button[form="create-animal"]');
  check("no selection", await next.isDisabled());
  await page.locator("#create-animal").getByRole("radio").nth(i).click();
  check("choice " + i, await next.isEnabled());
  await context.close();
}
await done();
