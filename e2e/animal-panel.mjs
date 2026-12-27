import assert from "node:assert/strict";
import { completeCareDetails, pickCombobox, ACCOUNT, BASE, launch, open, seedState, storedState, pickDates, placeWay } from "./lib.mjs";

const browser = await launch();
try {
  for (const width of [1318, 390, 1024]) {
    const pets = width === 1024 ? [] : ["Mimi", "Oscar"].map((name, i) => ({
      id: "pet-" + i, name, species: "cat", age: "2 ans", sex: "female", notes: i ? "Sociable" : "", care: {}, details: {},
    }));
    const { page, context } = await open({ lang: "fr", viewport: {width, height:819},
      state: seedState({ account: ACCOUNT, pets }), reducedMotion: width === 1024 ? "reduce" : "no-preference" });
    page.setDefaultTimeout(4500);
    await page.goto(BASE);
    const panel = page.locator("[data-animal-profile]");
    const master = page.locator(".animal-master");
    const step = async n => {
      await panel.locator('[role=progressbar][aria-valuenow="' + n + '"][aria-valuemax="7"]').waitFor();
      assert.equal(new URL(page.url()).pathname, "/");
    };
    const go = () => panel.getByRole("button", {name:"Continuer", exact:true}).click();
    if (width === 1318) {
      await master.locator('[data-current] a[href*="intent=publish"]').click();
      await panel.locator("textarea").waitFor();
      await go();
      await panel.getByRole("heading", {name:/Où cherchez-vous/}).waitFor();
      assert.equal((await storedState(page)).pets[0].notes, "");
      await panel.getByRole("button", {name:"Annuler", exact:true}).click();
      await page.waitForFunction(() => !document.querySelector(".animal-workspace").hasAttribute("data-open"));
    }
    await page.getByRole("link", {name:"Ajouter un animal"}).click();
    await step(1);
    // Updated with the mobile performance pass: beside a panel the stack is softened by its own blur;
    // under a sheet the scrim blurs it, and a second blur was drawn again at every frame for nothing.
    await page.waitForFunction((soft) => getComputedStyle(document.querySelector(".animal-master")).filter === soft, width < 1024 ? "none" : "blur(1.5px)");
    if (width < 1024) assert.match(await page.locator(".screen-scrim").first().evaluate((el) => getComputedStyle(el).backdropFilter), /blur\(/);
    assert.ok(await master.evaluate(el => el.inert));
    assert.equal(await panel.getByRole("button", {name:"Continuer",exact:true}).isDisabled(), true);
    if (width === 1318) {
      await panel.locator('[data-animal="other"]').click();
      const other = panel.locator("input");
      await other.fill("A");
      assert.ok(await panel.getByRole("button", {name:"Continuer",exact:true}).isDisabled());
      // Something was typed: leaving asks what becomes of it.
      await panel.getByRole("button", {name:"Annuler",exact:true}).click();
      await page.getByRole("alertdialog").getByRole("button", {name:"Quitter sans enregistrer"}).click();
      await page.getByRole("link", {name:"Ajouter un animal"}).click();
      await step(1);
      assert.equal((await storedState(page)).pets.length, pets.length);
    }
    await panel.locator('[data-animal="cat"]').click();
    // The breed is the second half of the same step, « je ne sais pas » included.
    await go();
    await step(1);
    await panel.getByRole("radio", width === 1318 ? {name:"Siamois"} : {name:"Je ne sais pas"}).click();
    await go();
    await step(2);
    await panel.locator("input").fill("Louna");
    await go();
    await step(3);
    await panel.getByRole("button", {name:"Retour", exact:true}).click();
    await step(2);
    assert.equal(await panel.locator("input").inputValue(), "Louna");
    await go();
    await step(3);
    // The age is asked, and « je ne connais pas » is an answer.
    await panel.getByRole("checkbox", {name:/Je ne connais pas/}).click();
    await go();
    await step(4);
    if (width === 1318) {
      await page.reload();
      await step(4);
    }
    await panel.getByRole("radio", {name:"Femelle"}).click();
    await go();
    await step(5);
    if (width === 1318) {
      const buffer = await page.screenshot({ clip:{x:0,y:0,width:120,height:120} });
      await panel.locator('input[type="file"]').setInputFiles({ name:"test.png",mimeType:"image/png",buffer });
      await panel.getByRole("button", {name:/Remplacer|Changer/}).first().waitFor();
      await go();
    } else await panel.getByRole("button", {name:"Ignorer", exact:true}).click();
    /* Pre-beta: a cat's vaccination, then the needs. */
    await step(6);
    for (const [question, answer] of [["rabies", "Oui"], ["others", "Non"]]) await panel.locator('[data-vaccination="' + question + '"]').getByRole("radio", {name:answer, exact:true}).click();
    await go();
    await step(7);
    await panel.locator("textarea").fill("Deux repas par jour");
    await master.evaluate(el => {
      const changes = new MutationObserver(events => {
        if (events.some(event => event.attributeName === "data-moving")) {
          window.snapStarted = true;
          changes.disconnect();
        }
      });
      changes.observe(el, { attributes:true, subtree:true, attributeFilter:["data-moving"] });
    });
    await panel.getByRole("button", {name:/Enregistrer/}).click();
    await panel.locator("h2:not(.sr-only)").filter({hasText:"Louna"}).waitFor();
    await master.locator("[data-current] h2").filter({hasText:"Louna"}).waitFor();
    await page.waitForFunction(() => getComputedStyle(document.querySelector(".animal-master")).filter === "none");
    const saved = (await storedState(page)).pets;
    assert.equal(saved.length, pets.length + 1);
    const added = saved.find(p => p.name === "Louna");
    assert.equal(added.sex, "female");
    assert.equal(added.notes, "Deux repas par jour");
    if (width === 1318) {
      assert.ok(added.kindId);
      assert.ok(added.photoUrl?.startsWith("data:image/"));
      assert.ok(await page.evaluate(() => window.snapStarted));
    }
    await page.reload();
    await panel.locator("h2:not(.sr-only)").filter({hasText:"Louna"}).waitFor();
    if (width >= 1024) {
      for (const intent of ["search","publish"]) {
        await master.locator('[data-current] a[href*="intent=' + intent + '"]').click();
        await panel.locator("[data-panel-flow]").waitFor();
        assert.equal(new URL(page.url()).pathname, "/");
        assert.equal(new URL(page.url()).searchParams.get("intent"),intent);
        assert.ok(await master.isVisible());
        if (intent === "search") {
          // The results are the shared explorer, on this animal's criteria.
          // Updated: a place given by hand names its commune.
          await placeWay(panel, "administrative");
          await pickCombobox(page, "Commune", "Hydra");
          await panel.getByRole("button", { name: "Voir les pet-sitters" }).click();
          await page.waitForURL("**view=explore**");
          await page.getByRole("button", { name: /Filtres/ }).waitFor();
          assert.equal(new URL(page.url()).pathname, "/");
          assert.equal(new URL(page.url()).searchParams.get("species"), "cat");
          await page.goBack();
          await panel.getByRole("button", {name:"Annuler", exact:true}).click();
        } else {
          await go();
          await panel.getByText("Garde chez le pet-sitter", {exact:true}).first().click();
          await pickDates(panel, ...[4, 5].map(d => new Date(Date.now()+86400000*d).toISOString().slice(0,10)));
          /* Updated in ETHALA 2.0: only the step that publishes says so. */
          await go();
          await page.waitForURL("**panel=publish**");
          /* Updated in the UX harmonisation: the step that publishes says so. */
          await completeCareDetails(page);
          await panel.getByRole("button", {name:"Publier ma demande"}).click();
          await page.waitForURL("**/owner/requests?tab=sent**");
          assert.equal((await storedState(page)).posts.filter(post => post.petId === saved.find(p=>p.name === "Louna").id).length,1);
        }
      }
    }
    assert.deepEqual(page.errors, []);
    await context.close();
    console.log("Animal panel OK", width);
  }
} finally { await browser.close(); }
