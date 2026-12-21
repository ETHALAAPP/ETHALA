import { ACCOUNT, BASE, check, done, open, seedState } from "./lib.mjs";

for (const width of [1318, 390]) {
  const { page, context } = await open({ viewport: { width, height: 819 }, lang: "fr", state: seedState({ account: ACCOUNT }) });
  page.setDefaultTimeout(5000);
  await page.goto(BASE);
  await page.evaluate(() => localStorage.setItem("nidz.draft.need-animal", JSON.stringify({
    v: 2, fields: { __form: { category: "dog", name: "Rex", panelStep: 3, ageMode: "known", ageYears: 12, ageMonths: 2 } },
  })));
  const resume = () => page.goto(BASE + "/?panel=add");
  const exit = () => page.locator("[data-animal-profile]").getByRole("button", { name: "Annuler", exact: true }).click();
  const dialog = page.getByRole("alertdialog");
  await resume();
  await exit();
  await dialog.waitFor();
  await dialog.getByText("Annuler", { exact: true }).click();
  await dialog.waitFor({ state: "hidden" });
  await exit();
  await dialog.getByText("Enregistrer le brouillon").click();
  await page.waitForURL(BASE + "/");
  await resume();
  check(width + " resumes without a discard link", await page.getByLabel("Ans", { exact: true }).inputValue() === "12"
    && await page.getByText("Effacer ce brouillon").count() === 0);
  await exit();
  if (width >= 1024) {
    await page.evaluate(() => {
      const panel = document.querySelector("aside[data-animal-profile]");
      window.exitFrames = [];
      const observer = new MutationObserver(() => {
        if (!panel.querySelector("#create-animal")) return observer.disconnect();
        window.exitFrames.push(!!panel.querySelector(".animal-grid"));
      });
      observer.observe(panel, { subtree: true, childList: true, attributes: true });
    });
  }
  await dialog.getByText("Quitter sans enregistrer").click();
  await page.waitForURL(BASE + "/");
  if (width >= 1024) {
    await page.locator("#create-animal").waitFor({ state: "detached" });
    check("no species picker flashes during exit", await page.evaluate(() => !window.exitFrames.includes(true)));
  }
  check(width + " discards the unfinished animal", await page.evaluate(() => !localStorage.getItem("nidz.draft.need-animal")));
  await resume();
  await exit();
  await page.waitForURL(BASE + "/");
  await context.close();
}
await done();
