import assert from "node:assert/strict";
import { ACCOUNT, BASE, launch, open, seedState } from "./lib.mjs";

const pets = ["Mimi", "Oscar", "Luza"].map((name, index) => ({
  id: "pet-" + index, name, species: "cat", kindOther: "Siamois",
  age: "2 ans", sex: "female", notes: index ? "" : "Aime jouer avec sa balle.",
  care: {}, details: { living: null },
}));
const near = (a, b) => assert.ok(Math.abs(a - b) < 1, a + " vs " + b);
const center = rect => rect.x + rect.width / 2;
const middle = rect => rect.y + rect.height / 2;
const browser = await launch();
try {
  for (const width of [1318, 1024, 390]) {
    const { page, context } = await open({
      lang: "fr", viewport: { width, height: 819 }, state: seedState({ account: ACCOUNT, pets }),
      reducedMotion: width === 1024 ? "reduce" : "no-preference",
    });
    page.setDefaultTimeout(3500);
    await page.goto(BASE + "/?view=explore");
    const current = page.locator(".sitter-list [data-current]");
    const reference = await current.boundingBox();
    const stage = await page.locator(".sitter-list").boundingBox();
    const filter = await page.getByRole("button", { name: /^Filtres/ }).first().boundingBox();
    const map = width >= 1024 ? await page.locator(".lg\\:col-span-7").first().boundingBox() : null;
    await page.goto(BASE);
    const add = page.getByRole("link", { name: "Ajouter un animal" });
    const x = center(await page.locator(".workspace-tabs > [role=tablist]").boundingBox());
    const initial = await current.boundingBox();
    near(center(initial), x);
    // The two views share one stage: switching between them moves nothing.
    near((await page.locator(".sitter-list").boundingBox()).y, stage.y);
    /* Updated in ETHALA 2.0: « Ajouter » stands beside the stack on a wide
       screen, on the cards' own middle line; on a phone it takes the place
       « Filtres » has in the other view, in the top bar. */
    const beside = await add.boundingBox();
    if (map) {
      near(middle(beside), middle(initial));
      assert.ok(beside.x + beside.width < initial.x, "add beside the stack");
    } else {
      near(center(beside), center(filter));
      near(middle(beside), middle(filter));
    }
    assert.match(await current.innerText(), /Mimi/);
    assert.match(await current.getByText("Trouver un pet-sitter").evaluate(e => e.closest("a").href), /pet=pet-0&intent=search/);
    assert.match(await current.getByText("Publier une demande").evaluate(e => e.closest("a").href), /pet=pet-0&intent=publish/);
    await current.getByText("Consulter le profil").click();
    await page.mouse.move(0, 0);
    const detail = page.locator("[data-animal-profile]:visible");
    await detail.waitFor();
    await page.waitForTimeout(550);
    if (map) {
      const left = await current.boundingBox();
      near(left.x, reference.x);
      near(left.width, initial.width);
      near(left.height, initial.height);
      near(center(await add.boundingBox()), center(left));
      const right = await detail.boundingBox();
      for (const key of ["x", "y", "width", "height"]) near(right[key], map[key]);
      await current.locator("h2 button").click();
    } else {
      await page.keyboard.press("Escape");
    }
    await detail.waitFor({ state: "hidden" });
    await page.waitForTimeout(500);
    near(center(await current.boundingBox()), x);
    /* Updated: the stack has a first and a last card (it no longer loops). */
    await page.locator(".sitter-list").press("ArrowDown");
    await page.locator(".sitter-list").press("ArrowDown");
    await page.waitForTimeout(900);
    assert.match(await current.innerText(), /Luza/);
    assert.deepEqual(page.errors, []);
    console.log("PASS animal stack", width);
    await context.close();
  }
} finally {
  await browser.close();
}
