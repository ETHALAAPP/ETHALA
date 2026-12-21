import { ACCOUNT, BASE, check, done, open, seedState } from "./lib.mjs";

for (const first of [0, 1]) {
  const { page, context } = await open({ lang: "fr", state: seedState({ account: ACCOUNT }) });
  page.setDefaultTimeout(5000);
  await page.goto(BASE);
  await page.evaluate(() => localStorage.setItem("nidz.draft.need-animal", JSON.stringify({
    v: 2, fields: { __form: { category: "dog", name: "Milo", panelStep: 3, ageMode: "", ageYears: 0, ageMonths: 0 } },
  })));
  await page.goto(BASE + "/?panel=add");
  const fields = page.locator("#create-animal select");
  const chips = page.locator("#create-animal fieldset button");
  const approx = chips.first();
  const unknown = chips.last();
  check("empty age", await approx.isDisabled() && await unknown.isEnabled());
  await fields.nth(first).selectOption("0");
  check("only one zero", await approx.isDisabled() && await fields.nth(1 - first).inputValue() === "");
  await fields.nth(1 - first).selectOption("0");
  check("both zeros chosen", await approx.isEnabled() && await page.locator('button[form="create-animal"]').last().isEnabled());
  await unknown.click();
  await approx.click();
  check("switch from unknown", await approx.getAttribute("aria-checked") === "true"
    && await fields.first().inputValue() === "0" && await fields.last().inputValue() === "0");
  await context.close();
}
await done();
