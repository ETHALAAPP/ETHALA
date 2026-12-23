import { ACCOUNT, BASE, check, done, isoIn, open, seedState, storedState } from "./lib.mjs";

for (const width of [1318, 390]) {
  const { page, context } = await open({ lang: "fr", viewport: { width, height: 819 },
    state: seedState({ account: ACCOUNT, pets: [{ id: "original", name: "Milo", species: "dog", details: {}, care: {} }] }) });
  page.setDefaultTimeout(5500);
  const url = BASE + "/sitters/amina-b?booking=when&care=boarding";
  await page.goto(url);
  const panel = page.locator("[data-booking]");
  const dates = panel.locator("input[type=date]");
  await dates.first().fill(isoIn(3));
  await dates.last().fill(isoIn(6));
  await panel.locator("[data-continue]").click();
  const add = panel.getByRole("button", { name: /Ajouter .*animal/ });
  const form = page.locator("#create-animal");
  const selected = name => panel.getByRole("radio", { name }).isChecked();
  await add.click();
  await form.waitFor();
  check(width + " opens My animals directly", new URL(page.url()).search === "?panel=add" &&
    await page.locator(".animal-workspace[data-creating]").count() === 1);
  await page.locator("[data-animal-profile]").getByRole("button", { name: "Annuler", exact: true }).click();
  await add.waitFor();
  check(width + " cancel restores selection", page.url() === url && await selected(/Milo/));
  await add.click();
  await form.waitFor();
  await page.reload();
  const creation = page.locator("[data-animal-profile]");
  const next = () => creation.getByRole("button", { name: "Continuer", exact: true }).click();
  await form.getByText("Chien", { exact: true }).click();
  await next();
  await form.getByRole("radio", { name: "Je ne sais pas" }).click();
  await next();
  await form.locator("input").first().fill("Pico");
  await next();
  await form.getByRole("checkbox", { name: /Je ne connais pas son âge/ }).click();
  await next();
  await form.getByRole("radio", { name: "Mâle", exact: true }).click();
  await next();
  await creation.getByText("Ignorer", { exact: true }).click();
  /* Pre-beta: the vaccination step comes before the needs. */
  for (const question of await form.locator("[data-vaccination]").all()) {
    await question.waitFor();
    await question.getByRole("radio", { name: "Oui", exact: true }).click();
  }
  await form.getByRole("checkbox", { name: "Je ne sais pas lesquelles" }).click();
  await next();
  await form.locator("textarea").fill("Promenade le matin");
  await creation.getByRole("button", { name: "Créer et poursuivre ma demande" }).click();
  await add.waitFor();
  check(width + " returns with compatible new pet", page.url() === url && await selected(/Pico/));
  await panel.locator("nav button").first().click();
  check(width + " restores service and dates", await dates.first().inputValue() === isoIn(3) &&
    await dates.last().inputValue() === isoIn(6) && await panel.locator('[role=radio][value="boarding"]').isChecked());
  check(width + " saves only the pet", (await storedState(page)).pets.length === 2 && !page.errors.length);
  await panel.locator("[data-continue]").click();
  await page.evaluate(() => localStorage.setItem("nidz.draft.need-animal", JSON.stringify({
    v: 2, fields: { __form: { category: "fish", name: "Comète", panelStep: 6, ageMode: "unknown", needs: "nothing" } },
  })));
  await add.click();
  await creation.getByRole("button", { name: "Créer et poursuivre ma demande" }).click();
  await add.waitFor();
  check(width + " incompatible pet saved without replacing Pico", await selected(/Pico/) &&
    await panel.getByRole("radio", { name: /Comète/ }).isDisabled());
  await context.close();
}
await done();
