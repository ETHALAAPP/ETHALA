import { ACCOUNT, BASE, SAFE_ANSWER, check, done, isoIn, open, seedState, storedState, pickDates, datesOf } from "./lib.mjs";

const pet = { id: "ethala14-cat", name: "Milo", species: "cat", details: {}, care: {} };
const location = `${BASE}/owner/need/location?pet=${pet.id}`;
const ownerState = seedState({ /* Updated: a place given by hand needs its commune. */ account: { ...ACCOUNT, communeId: "hydra" }, pets: [pet] });
const button = (page, name) => page.getByRole("button", { name, exact: true });

{
  const { page, context } = await open({ state: { ...ownerState, need: { careType: "boarding", dates: { start: isoIn(1), end: isoIn(5) } } } });
  await page.goto(location);
  /* Updated in the UX harmonisation: publishing is offered by the next step,
     so the location step keeps one main action and one shortcut. */
  for (const name of ["See the sitters", "Continue"]) {
    check(`location step offers ${name}`, await button(page, name).isVisible());
  }
  check("location step no longer repeats « Continue » under another name", (await button(page, "Publish my request").count()) === 0);
  await button(page, "See the sitters").click();
  /* Updated in ETHALA 2.0: the results are My animals' second view. */
  await page.waitForURL(/view=explore/);
  const params = new URL(page.url()).searchParams;
  check("direct browsing uses the pet and location without carrying stale care or dates", params.get("species") === "cat" && params.get("commune") === "hydra" && ["care", "from", "to"].every((key) => !params.has(key)));
  check("the results list shows sitter food declarations", await page.getByText(/^(Food provided|Food not provided)$/).first().isVisible());
  await page.goto(`${page.url()}&display=map`);
  /* Updated with the shared map pins: a pin says who and where; the food
     declaration is on the card it brings to the front. */
  const pin = page.locator("[data-pin]:not([aria-hidden]):not([data-pin-group])").first();
  await pin.waitFor();
  check("the map pin names a sitter and a place", /, .*area/.test((await pin.getAttribute("aria-label")) ?? ""), await pin.getAttribute("aria-label"));
  await page.goto(`${BASE}/sitters/amina-b`);
  check("the public profile shows the food declaration", await page.getByText("Food not provided", { exact: true }).isVisible());
  await context.close();
}

{
  const { page, context } = await open({ state: ownerState });
  await page.goto(location);
  await button(page, "Continue").click();
  /* Updated in ETHALA 2.0: looking and publishing are chosen first, on the
     animal's card; the steps are panels beside it, each with its one action. */
  await page.waitForURL(/panel=care/);
  check("Continue opens the care step of the same journey", new URL(page.url()).searchParams.get("intent") === "search");
  check("the care step offers to look, not to publish", await button(page, "See the sitters").isVisible() && !(await button(page, "Publish my request").isVisible()));
  await page.goto(`${location}&intent=publish`);
  await button(page, "Continue").click();
  await page.waitForURL(/intent=publish.*panel=care/);
  /* Updated in ETHALA 2.0: only the last step says « Publish ». */
  await button(page, "Continue").click();
  check("publishing requires a care choice", await page.getByText("Choose a kind of care.", { exact: true }).isVisible());
  await page.getByRole("radio", { name: /Boarding at the sitter/ }).click();
  await pickDates(page, isoIn(3));
  await page.reload();
  await button(page, "Continue").click();
  check("publishing waits for the end date, including after reload", !(await datesOf(page))[1] && new URL(page.url()).searchParams.get("panel") === "care");
  await pickDates(page, null, isoIn(5));
  await button(page, "Continue").click();
  await page.waitForURL(/panel=publish/);
  check("complete care details lead to confirmation before publication", (await storedState(page)).posts.length === 0);
  await button(page, "Publish my request").click();
  await page.waitForURL(/published=/);
  check("the published request carries the selected care and dates", (await storedState(page)).posts.some((post) => post.careType === "boarding" && post.dates.start === isoIn(3) && post.dates.end === isoIn(5)));
  await context.close();
}

{
  const { page, context } = await open({ state: seedState({ account: { ...ACCOUNT, phoneNumber: "+213550123456" } }), reducedMotion: "reduce" });
  await page.goto(`${BASE}/sitter/start`);
  await page.getByRole("button", { name: /Create my profile|Start my application/ }).click();
  await page.waitForURL(/\/apply\/quiz/);
  check("new sitters open the assessment with no repeated personal fields", await page.getByRole("heading", { name: "Assessment", exact: true }).first().isVisible() && await page.getByRole("textbox").count() === 0);
  await button(page, "Start").click();
  for (let i = 0; i < 10; i++) {
    const next = button(page, i === 9 ? "Review my answers" : "Continue");
    if (i === 0) check("an unanswered assessment question cannot advance", await next.isDisabled());
    /* Updated in the pre-beta: written answers. */
    await page.locator("#quiz-answer").fill(SAFE_ANSWER);
    await next.click();
  }
  await button(page, "Finalise my answers").click();
  await button(page, "Yes, finalise").click();
  await button(page, "Continue").click();
  await page.waitForURL(/\/apply\/documents/);
  const save = button(page, "Save and continue");
  check("identity requires the ID sides and selfie", await save.isDisabled());
  await page.locator('[for="specimen-nid-front-a"]').click();
  await page.locator('[for="specimen-nid-back-a"]').click();
  check("a national ID without a selfie cannot proceed", await save.isDisabled());
  await page.locator('[for="specimen-selfie-a"]').click();
  await save.click();
  await page.waitForURL(/\/apply\/submit/);
  for (const ack of ["I confirm that the information", "I commit to caring for animals", "I have read how my information is used"]) {
    await page.getByText(ack).click();
  }
  await button(page, "Send my application").click();
  await page.waitForURL(/\/sitter\/profile$/);
  const state = await storedState(page);
  check("evaluation and identity submit with an otherwise untouched profile", state.sitter.application.status === "submitted" && state.sitter.profile.services.length === 0 && state.sitter.published === false);
  const screen = await page.locator("main").innerText();
  /* Updated in ETHALA 2.0: the state comes first, then the steps left to complete. */
  check("the application's state comes first, all three profile steps after it", ["Personal details", "Experience and services", "Care and safety"].every((label) => screen.indexOf("Application sent") >= 0 && screen.indexOf(label) > screen.indexOf("Application sent")));
  check("a pending sitter cannot activate", await button(page, "Activate my profile").count() === 0);

  /* Updated in ETHALA 1.5: the screens are listed on the hub's rail, no fold to open. */
  await page.getByRole("link", { name: /^Services and rates/ }).click();
  await page.waitForURL(/\/profile\/services/);
  await page.getByRole("checkbox", { name: /Boarding at the sitter/ }).click();
  await page.getByRole("spinbutton").fill("1200");
  await page.getByRole("radio", { name: "No", exact: true }).click();
  await button(page, "Save").click();
  await page.waitForURL(/\/sitter\/profile$/);
  check("prices and an explicit No are saved while pending", (await storedState(page)).sitter.profile.foodProvided === false);
  check("the application journey has no browser errors", page.errors.length === 0, page.errors.join(" | "));
  await context.close();
}

await done();
