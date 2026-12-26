import assert from "node:assert/strict";
import { ACCOUNT, BASE, launch, open, seedState, storedState, confirmHold } from "./lib.mjs";

const browser = await launch();
try {
  for (const [species, fields, width] of [
    ["cat", ["living", "neutered", "withCats", "withDogs", "escape", "litter"], 1318],
    ["dog", ["neutered", "withDogs", "withCats", "withChildren", "walks", "leash"], 390],
    ["bird", ["housing", "handling", "escape", "outOfCage", "social"], 1024],
    ["other", ["habitat"], 375],
  ]) {
    const pet = { id: "mimi", name: "Mimi", species, otherCategory: "Test", age: "2 ans",
      sex: "female", notes: "Test", care: { feeding: "Matin" }, details: {} };
    const { page, context } = await open({ lang: "fr", viewport: { width, height: 819 },
      state: seedState({ account: ACCOUNT, pets: [pet] }), reducedMotion: width === 1024 ? "reduce" : "no-preference" });
    page.setDefaultTimeout(4000);
    await page.goto(BASE + "/?animal=mimi");
    const profile = page.locator("[data-animal-profile]");
    const edit = key => profile.locator('[data-edit-pet="' + key + '"]');
    await edit("name").waitFor();
    for (const key of ["name", "photo", "age", "sex", "notes", "feeding", "medication", "vet", "emergency", ...fields]) {
      assert.equal(await edit(key).count(), 1, species + " " + key);
    }
    await edit("name").click();
    const name = profile.locator('input[maxlength="40"]:visible');
    await name.fill(" ");
    const save = profile.getByRole("button", { name: "Enregistrer", exact: true });
    await save.click();
    await profile.getByRole("alert").waitFor();
    await name.fill("Mina");
    await save.click();
    await name.waitFor({ state: "hidden" });
    assert.equal((await storedState(page)).pets[0].name, "Mina");
    assert.equal(new URL(page.url()).pathname, "/");
    await edit("feeding").click();
    await profile.locator("textarea:visible").fill("Soir");
    await profile.getByRole("button", { name: "Annuler", exact: true }).click();
    assert.equal((await storedState(page)).pets[0].care.feeding, "Matin");
    await page.reload();
    await edit("sex").click();
    await profile.getByRole("radio", { name: "Mâle", exact: true }).click();
    await save.click();
    assert.equal((await storedState(page)).pets[0].sex, "male");
    if (species === "cat") {
      await edit("vet").click();
      /* Pre-beta: « avez-vous un vétérinaire habituel ? » comes first. */
      await profile.getByRole("radio", { name: "Oui", exact: true }).click();
      await profile.locator('input[maxlength="160"]:visible').fill("Clinique test");
      await page.reload();
      await profile.locator("[data-draft-restored]").waitFor();
      await edit("vet").click();
      assert.equal(await profile.locator('input[maxlength="160"]:visible').inputValue(), "Clinique test");
      await save.click();
      assert.equal((await storedState(page)).pets[0].care.vet, "Clinique test");
      const remove = profile.getByRole("button", { name: "Supprimer", exact: true });
      await remove.click();
      const dialog = page.getByRole("alertdialog");
      await dialog.getByRole("button", { name: "Annuler" }).click();
      await dialog.waitFor({ state: "hidden" });
      assert.equal((await storedState(page)).pets.length, 1);
      await remove.click();
      /* Updated in ETHALA 2.0: a destructive confirmation is held. */
      await confirmHold(dialog.getByRole("button", { name: "Supprimer" }));
      await page.locator(".animal-empty").waitFor();
      await page.getByRole("link", { name: "Ajouter un animal" }).waitFor();
      assert.equal((await storedState(page)).pets.length, 0);
    }
    assert.deepEqual(page.errors, []);
    console.log("PASS inline", species, width);
    await context.close();
  }
} finally {
  await browser.close();
}
