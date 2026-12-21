import { ACCOUNT, BASE, check, done, isoIn, open, seedState, storedState } from "./lib.mjs";

const dog = { id: "pet-1", name: "Milo", species: "dog", details: {}, care: {} };
const owner = pets => seedState({ account: ACCOUNT, capabilities: { owner: true, sitter: false }, pets });
for (const [width, lang] of [[1440, "fr"], [1024, "en"], [390, "ar"], [320, "fr"]]) {
  const tag = lang + " " + width;
  const { page, context } = await open({ state: owner([dog]), lang, viewport: { width, height: 850 },
    reducedMotion: width === 320 ? "reduce" : "no-preference" });
  const url = BASE + "/sitters/amina-b";
  await page.goto(url);
  const profile = page.locator("article[data-profile-id]");
  const panel = page.locator("[data-booking]");
  const start = page.locator("[data-start-booking]:visible");
  const steps = panel.locator("nav button");
  const next = panel.locator("[data-continue]");
  const rate = profile.locator('[data-service="boarding"]');
  const before = await profile.boundingBox();
  check(tag + " five main categories in order", (await profile.locator(".profile-content > section").evaluateAll(
    nodes => nodes.map(el => el.getAttribute("aria-labelledby")).join(" "))) ===
    "profile-services profile-compatibility profile-availability profile-about sitter-reviews");
  check(tag + " one initial action, no open form", await start.count() === 1 && !(await panel.isVisible()));
  if (!await start.count()) { await context.close(); continue; }
  await start.click();
  await panel.waitFor();
  check(tag + " starts in place", page.url() === url && await steps.count() === 3 && await next.isDisabled());
  const after = await profile.boundingBox();
  check(tag + " profile stays mounted and aligned", before.width === after.width && before.x === after.x && await profile.isVisible());
  await steps.last().press("Enter");
  check(tag + " locked step explains and blocks", await steps.last().getAttribute("aria-disabled") === "true" &&
    await steps.first().getAttribute("aria-current") === "step" && await panel.locator("[role=status]").first().isVisible());
  await rate.click();
  const dates = panel.locator("input[type=date]");
  check(tag + " profile rate selects boarding", await panel.locator('[role=radio][value=boarding]').isChecked());
  await dates.first().fill(isoIn(2));
  check(tag + " a stay needs an end", await next.isDisabled());
  await dates.last().fill(isoIn(19));
  check(tag + " declared dates rejected", await next.isDisabled() && await panel.locator("[role=alert]").isVisible());
  await dates.last().fill(isoIn(6));
  await next.click();
  await panel.getByRole("radio", { name: /Milo/ }).click();
  await next.click();
  await steps.first().click();
  check(tag + " dates retained on edit", await dates.last().inputValue() === isoIn(6));
  await steps.last().click();
  check(tag + " review remembers pet and sitter", (await panel.innerText()).includes("Milo") && (await panel.innerText()).includes("Amina"));
  await profile.locator('[data-service="walk"]').click();
  check(tag + " price overrides the review and walk uses one day", await dates.count() === 1 && await dates.first().inputValue() === isoIn(2));
  await rate.click();
  check(tag + " switching back restores the stay", await dates.last().inputValue() === isoIn(6));
  await profile.locator('[data-service="walk"]').click();
  await panel.locator("button:has(.lucide-minus)").click();
  await start.click();
  await dates.first().waitFor();
  check(tag + " minimizing retains the chosen walk", await dates.count() === 1 && await dates.first().inputValue() === isoIn(2));
  await steps.last().click();
  if (width === 1440) {
    await page.evaluate(() => {
      window.writeItem = Storage.prototype.setItem;
      Storage.prototype.setItem = () => { throw new DOMException("Full", "QuotaExceededError"); };
    });
    await panel.locator("[data-send]").click();
    check("storage rejection keeps the review", await panel.locator("[data-save-failure]").isVisible() && !await page.locator("[data-success]").count());
    await page.evaluate(() => { Storage.prototype.setItem = window.writeItem; });
  }
  await panel.locator("[data-send]").evaluate(el => { el.click(); el.click(); });
  const success = panel.locator("[data-success]");
  await success.waitFor({ timeout: 3500 });
  const requests = (await storedState(page)).requests;
  check(tag + " exactly one local request and no navigation", requests.length === 1 && requests[0].careType === "walk" &&
    requests[0].dates.start === requests[0].dates.end && page.url() === url && await profile.isVisible());
  check(tag + " confirmation has two actions and the live service green", await panel.getByRole("link").count() === 2 &&
    await success.evaluate(el => getComputedStyle(el).color === getComputedStyle(document.querySelector("article .sitter-rate[data-primary]")).color));
  check(tag + " fits viewport", await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  check(tag + " no page errors", !page.errors.length, page.errors.join(" | "));
  await panel.locator('a[href^="/owner/requests/"]').click();
  await page.waitForURL(/\/owner\/requests\/req-/);
  check(tag + " opens the saved request", page.url().endsWith(requests[0].id));
  await context.close();
}
// A new visitor authenticates once, creates in My animals, then edits on the profile.
{
  const { page, context } = await open({ state: seedState() });
  const query = `species=dog&care=boarding&wilaya=alger&from=${isoIn(3)}&to=${isoIn(6)}`;
  await page.goto(`${BASE}/sitters/amina-b?${query}`);
  const panel = page.locator("[data-booking]");
  const next = panel.locator("[data-continue]");
  await page.locator("[data-start-booking]:visible").click();
  await next.click();
  await page.waitForURL(/\/register\?next=/);
  check("registration carries the inline request", decodeURIComponent(page.url()).includes("/sitters/amina-b?"));
  await page.getByRole("button", { name: "Continue with a phone number" }).click();
  await page.getByLabel("Mobile number").fill("550123456");
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await page.locator('input[autocomplete="one-time-code"]').fill("123456");
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await page.getByLabel("First name").fill("Lina");
  await page.getByLabel("Last name").fill("Kaci");
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await page.getByRole("button", { name: "Skip this step" }).click();
  await page.waitForURL(/\/sitters\/amina-b\?.*booking=pet/);
  const url = page.url();
  await panel.getByRole("button", { name: "Add an animal" }).click();
  const form = page.locator("#create-animal");
  const creation = page.locator("[data-animal-profile]");
  const advance = () => creation.getByRole("button", { name: "Continue", exact: true }).click();
  await form.getByText("Dog", { exact: true }).click();
  await advance();
  await form.getByRole("radio", { name: /know/i }).click();
  await advance();
  await form.locator("input").first().fill("Milo");
  await advance();
  await form.getByRole("checkbox", { name: /know its age/ }).click();
  await advance();
  await advance();
  await creation.getByRole("button", { name: "Skip", exact: true }).click();
  await form.locator("textarea").fill("Morning walk");
  await creation.getByRole("button", { name: "Create and continue my request" }).click();
  const name = panel.getByLabel("What is your animal called?");
  check("the new pet is selected", await panel.getByRole("radio", { name: /Milo/ }).isChecked());
  await panel.getByRole("button", { name: /Edit .*Milo/ }).click();
  await name.fill("Milo II");
  await panel.getByRole("button", { name: "Save", exact: true }).click();
  await next.click();
  check("editing stays on the profile and updates the same pet", page.url() === url && (await storedState(page)).pets.length === 1 && (await panel.innerText()).includes("Milo II"));
  await panel.locator("[data-send]").click();
  await panel.locator("[data-success]").waitFor();
  const [request] = (await storedState(page)).requests;
  check("the new account keeps the original sitter and dates", request.sitterId === "amina-b" && request.pet.name === "Milo II" &&
    request.dates.start === isoIn(3) && request.dates.end === isoIn(6) && request.careType === "boarding");
  await page.reload();
  await next.click();
  await panel.locator("[data-send]").click();
  await panel.getByText("You already have this request").waitFor();
  check("a duplicate has no second celebration or second record", !await panel.locator("[data-success]").count() && (await storedState(page)).requests.length === 1 && !(await storedState(page)).requestDraft);
  check("guest journey has no errors", !page.errors.length, page.errors.join(" | "));
  await context.close();
}
await done();
