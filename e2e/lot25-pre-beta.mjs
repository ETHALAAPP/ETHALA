/* ETHALA pre-beta — the vaccination declaration, the health record, the care
   details and who may read them, on direct and published requests.
   The written assessment and its evaluation are in lots 19, 20 and 22. */
import {
  ACCOUNT, BASE, check, clean, completeCareDetails, createAnimal, done, isoIn, open, publishedSitter, seedState, storedState, confirmHold } from "./lib.mjs";

const main = async (page) => clean(await page.locator("body").innerText());
const button = (page, name) => page.getByRole("button", { name, exact: true });
const PRIVATE = ["Eighty grams at seven", "One tablet of Apoquel", "Dr Haddad", "Sofiane 0550"];
const hidden = (text) => PRIVATE.every((line) => !text.includes(line));

/* The animal of the care below, with everything its owner can say. */
const rex = {
  id: "pet-rex", name: "Rex", species: "dog", sex: "male", details: {}, notes: "Pulls on the leash.", needTags: ["allergy"],
  vaccination: { rabies: "yes", others: "yes", otherIds: ["parvovirus"] },
  care: { feeding: "Eighty grams at seven", treatment: "yes", medication: "One tablet of Apoquel", hasVet: "yes", vet: "Dr Haddad, Hydra", emergencyContact: "Sofiane 0550 00 00 00" },
  health: {
    entries: [
      { id: "v1", vaccine: "rabies", otherName: "", givenOn: isoIn(-400), dueOn: isoIn(-35) },
      { id: "v2", vaccine: "parvovirus", otherName: "", givenOn: isoIn(-60), dueOn: isoIn(300) },
    ],
    documents: [{ id: "d1", name: "record.pdf", type: "application/pdf", dataUrl: "data:application/pdf;base64,JVBERi0xLjQK", addedAt: "2026-12-01T00:00:00.000Z" }],
    antiparasiticOn: isoIn(-20),
  },
};
const { care: _care, health: _health, ...rexShared } = rex;
const shared = {
  ...rexShared,
  shared: { rabiesDueOn: isoIn(-35), otherDue: [{ vaccine: "parvovirus", dueOn: isoIn(300) }], hasDocument: true, antiparasiticOn: isoIn(-20), treatment: "yes" },
};

/* ------------------------------------------------ 1. creating an animal */
{
  const { page, context } = await open({ state: seedState({ account: ACCOUNT }) });
  await page.goto(`${BASE}/?panel=add`);
  const form = page.locator("#create-animal");
  await form.waitFor();
  await createAnimal(page, { name: "Milo", until: "photo" });
  const next = page.locator('button[form="create-animal"]');
  await page.locator("[data-animal-profile]").getByRole("button", { name: "Skip" }).click();
  const questions = form.locator("[data-vaccination]");
  await questions.first().waitFor();
  check("dog: two separate questions, rabies then the others", (await questions.count()) === 2);
  check("…each with Yes and No only, nothing preselected", (await questions.evaluateAll((all) => all.every((q) => q.querySelectorAll('[role="radio"]').length === 2 && !q.querySelector('[aria-checked="true"]')))));
  const step = () => page.locator("[data-vaccination]").count();
  await next.click({ force: true });
  check("the step cannot be passed without both answers", (await step()) === 2 && ((await storedState(page))?.pets ?? []).length === 0);
  await questions.nth(0).getByRole("radio", { name: "Yes" }).click();
  await questions.nth(1).getByRole("radio", { name: "Yes" }).click();
  await next.click({ force: true });
  check("« other vaccinations: yes » asks which ones", (await step()) === 2);
  check("…from the dog's own list", (await form.getByRole("checkbox", { name: "Distemper" }).isVisible()) && (await form.getByRole("checkbox", { name: "Feline leukaemia" }).count()) === 0);
  await form.getByRole("checkbox", { name: "Distemper" }).click();
  await next.click();
  await button(page, "Nothing to report").click();
  await next.click();
  await page.waitForFunction(() => JSON.parse(localStorage.getItem("nidz.demo"))?.pets?.length === 1);
  const [milo] = (await storedState(page)).pets;
  check("the declaration is stored as declared", JSON.stringify(milo.vaccination) === JSON.stringify({ rabies: "yes", others: "yes", otherIds: ["distemper"] }), JSON.stringify(milo.vaccination));
  check("no document was asked, and the care details are still to give", milo.health.documents.length === 0 && milo.care.feeding === "" && milo.care.treatment === "unknown");
  check("creation: no page errors", page.errors.length === 0, page.errors.join(" | "));
  await context.close();
}
{
  const { page, context } = await open({ state: seedState({ account: ACCOUNT }) });
  await page.goto(`${BASE}/?panel=add`);
  await createAnimal(page, { name: "Kiwi", species: "Bird" });
  await page.waitForFunction(() => JSON.parse(localStorage.getItem("nidz.demo"))?.pets?.length === 1);
  check("bird: no vaccine question that does not concern it", (await storedState(page)).pets[0].vaccination.rabies === "unknown");
  await context.close();
}

/* --------------------------------------------------- 2. the health record */
{
  const pet = { id: "pet-1", name: "Rex", species: "dog", sex: "male", details: {}, incomplete: true };
  const { page, context } = await open({ state: seedState({ account: ACCOUNT, pets: [pet] }) });
  await page.goto(`${BASE}/owner/pets/pet-1`);
  const record = page.locator("[data-health-record]");
  await record.waitFor();
  let [stored] = (await storedState(page)).pets;
  check("an animal saved before keeps « not answered »", !stored.vaccination || stored.vaccination.rabies === "unknown");
  check("the care details carry the exact privacy sentence", (await main(page)).includes("This information is private and only available to the pet sitter in charge of your animal once the stay is confirmed."));
  await button(record, "Add a vaccination").click();
  await button(record, "Save this vaccine").click();
  check("a vaccine is needed, said in words", await record.getByText("Choose a vaccine.").isVisible());
  await record.getByRole("radio", { name: "Rabies" }).click();
  await record.getByLabel("Date given").fill(isoIn(-400));
  await record.getByLabel("Booster date").fill(isoIn(-410));
  await button(record, "Save this vaccine").click();
  check("a booster before the injection is refused", await record.getByText("The booster must be after the date given.").isVisible());
  await record.getByLabel("Booster date").fill(isoIn(-35));
  await button(record, "Save this vaccine").click();
  await record.getByText(/Booster overdue since/).waitFor();
  check("a past booster is marked overdue, in words", true);
  await record.locator('input[type="file"]').setInputFiles({ name: "record.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4\n") });
  await record.getByRole("button", { name: "Delete record.pdf" }).waitFor();
  await record.locator('input[type="file"]').setInputFiles({ name: "notes.txt", mimeType: "text/plain", buffer: Buffer.from("hello") });
  await record.getByText("Choose a photo or a PDF.").waitFor();
  check("another kind of file is refused", (await storedState(page)).pets[0].health.documents.length === 1);
  check("a document is said not to be verified", (await clean(await record.innerText())).includes("is not verified by ETHALA"));
  await page.reload();
  await record.getByRole("button", { name: "Edit: Rabies" }).click();
  check("the record survives a reload and can be changed", (await record.getByLabel("Booster date").inputValue()) === isoIn(-35));
  /* Updated in ETHALA 2.0: deleting is held. */
  await confirmHold(button(record, "Delete this vaccination"));
  await record.getByText("No vaccination recorded.").waitFor();
  check("…and an entry can be deleted", (await storedState(page)).pets[0].health.entries.length === 0);
  check("record: no page errors", page.errors.length === 0, page.errors.join(" | "));
  await context.close();
}

/* ----------------------------------- 3. before the next request, once only */
{
  const pets = [
    { id: "pet-old", name: "Rex", species: "dog", sex: "male", details: {}, incomplete: true },
    { id: "pet-no", name: "Titus", species: "dog", sex: "male", details: {}, vaccination: { rabies: "no", others: "no", otherIds: [] } },
  ];
  const { page, context } = await open({ state: seedState({ account: ACCOUNT, pets }) });
  await page.goto(`${BASE}/owner/request/yasmine-t?care=atOwner&from=${isoIn(5)}&to=${isoIn(6)}&pet=pet-old`);
  await page.locator("[data-sheet-completion]").waitFor();
  /* Updated in ETHALA 2.0: the request is prepared in the profile's steps; the
     animal's step holds the way on until its sheet is complete. */
  const next = page.locator(".booking-panel [data-continue]");
  check("a request waits for the sheet", await next.isDisabled());
  const refused = page.getByRole("radio", { name: /Titus/ });
  check("a dog declared not vaccinated against rabies cannot be sent, and why", (await refused.isDisabled()) && (await main(page)).includes("must be vaccinated against rabies"), (await main(page)).slice(0, 500));
  await completeCareDetails(page);
  if (await next.count()) await next.click().catch(() => {});
  await button(page, "Send my request").click();
  /* Updated in ETHALA 2.0: the confirmation takes the form's place. */
  await page.getByText("Request saved").first().waitFor();
  const state = await storedState(page);
  const [request] = state.requests;
  check("the request is stored with the vaccination summary", request.pet.vaccination.rabies === "yes" && request.pet.shared.treatment === "no");
  check("…and none of the private details", !("care" in request.pet) && !("health" in request.pet) && !JSON.stringify(request).includes("Sofiane"));
  /* The same animal, for a sitter who asks for the other vaccinations. */
  await page.goto(`${BASE}/owner/request/karim-b?care=boarding&from=${isoIn(12)}&to=${isoIn(13)}&pet=pet-old`);
  await page.getByRole("radio", { name: /Rex/ }).waitFor();
  check("the next request asks nothing again", (await page.locator("[data-sheet-completion]").count()) === 0);
  check("a sitter's health requirement the animal does not meet is said before sending", (await page.getByRole("radio", { name: /Rex/ }).isDisabled()) && (await main(page)).includes("Requires other vaccinations, which your animal does not have."));
  await context.close();
}

/* ------------------------------ 4. what the sitter reads: a direct request */
const request = (over = {}) => ({
  id: "r1", createdAt: "2026-12-20T00:00:00Z", sitterId: "sitter-local", pet: shared, careType: "boarding",
  dates: { start: isoIn(1), end: isoIn(4) }, communeCode: null, ownerName: "Lina K.", displayedRate: null, status: "pending", respondedAt: null, ...over,
});
const sitterSide = (over) => seedState({
  account: ACCOUNT, pets: [rex], activeWorkspace: "sitter", capabilities: { owner: true, sitter: true }, sitter: publishedSitter(), ...over,
});
{
  const { page, context } = await open({ state: sitterSide({ requests: [request()] }) });
  await page.goto(`${BASE}/sitter/requests`);
  /* Updated in ETHALA 2.0: a request opens from its card, a link. */
  const facts = page.locator("[data-health-facts]").first();
  if (!(await facts.isVisible().catch(() => false))) await page.getByRole("link", { name: /Rex/ }).first().click();
  await facts.waitFor();
  let text = await main(page);
  check("before: rabies and the others are told apart, the overdue booster in words", (await facts.locator('[data-health="rabies"]').getAttribute("data-state")) === "overdue" && (await facts.locator('[data-health="others"]').getAttribute("data-state")) === "yes" && text.includes("Booster overdue"));
  check("before: allergy, behaviour and the treatment to give are readable", text.includes("Allergy") && text.includes("Pulls on the leash.") && text.includes("To be given during the stay"));
  check("before: none of the private details, nor the document", hidden(text) && !text.includes("record.pdf") && (await page.locator('[data-private-care="before"]').count()) === 1);
  await page.getByRole("button", { name: /^Accept/ }).first().click();
  const confirm = page.getByRole("alertdialog");
  if (await confirm.waitFor({ timeout: 1500 }).then(() => true, () => false)) await confirm.getByRole("button", { name: /Accept/ }).click();
  await page.waitForFunction(() => JSON.parse(localStorage.getItem("nidz.demo")).requests[0].status === "accepted");
  await page.goto(`${BASE}/sitter/requests?tab=validated`);
  const care = page.locator('[data-private-care="open"]');
  if (!(await care.isVisible().catch(() => false))) await page.getByRole("link", { name: /Rex/ }).first().click();
  await care.waitFor();
  text = clean(await care.innerText());
  check("confirmed: the four care details are open", PRIVATE.every((line) => text.includes(line)) && (await care.locator("[data-care-detail]").count()) === 4);
  check("confirmed: the health record too, with its document", text.includes("Parvovirus") && text.includes("record.pdf"));
  /* Updated in ETHALA 2.0: said in the sentence the sheet carries now. */
  check("…and it still says who the information comes from", (await main(page)).includes("Information declared by the owner."));
  check("nothing private was copied into the request", !("care" in (await storedState(page)).requests[0].pet));
  check("direct request: no page errors", page.errors.length === 0, page.errors.join(" | "));
  await context.close();
}
for (const [when, over] of [
  ["the last day has passed", { status: "accepted", respondedAt: "2026-12-01T00:00:00Z", dates: { start: isoIn(-5), end: isoIn(-1) } }],
  ["the care was cancelled", { status: "cancelled", respondedAt: "2026-12-01T00:00:00Z" }],
]) {
  const { page, context } = await open({ state: sitterSide({ requests: [request(over)] }) });
  for (const tab of ["validated", "received"]) {
    await page.goto(`${BASE}/sitter/requests?tab=${tab}`);
    await page.waitForTimeout(300);
    for (const row of await page.locator("main button[aria-expanded=false]").all()) await row.click().catch(() => {});
    await page.waitForTimeout(300);
    const text = await main(page);
    check(`closed once ${when} (${tab})`, hidden(text) && !text.includes("record.pdf") && (await page.locator('[data-private-care="open"]').count()) === 0);
  }
  await context.close();
}

/* --------------------------------------------------- 5. a published request */
{
  const post = (over) => ({
    id: "post-1", createdAt: "2026-12-20T00:00:00Z", updatedAt: "2026-12-20T00:00:00Z", pet: shared, petId: rex.id, careType: "boarding",
    dates: { start: isoIn(2), end: isoIn(4) }, wilayaCode: "alger", communeCode: null, ownerName: "Lina K.", status: "open", acceptedProposalId: null, ...over,
  });
  const proposal = (over) => ({ id: "pr-1", postId: "post-1", sitterId: "sitter-local", createdAt: "2026-12-20T00:00:00Z", message: "", displayedRate: null, status: "pending", respondedAt: null, simulated: false, ...over });
  for (const [label, posts, proposals, access] of [
    ["open", [post()], [], "before"],
    ["accepted", [post({ status: "accepted", acceptedProposalId: "pr-1" })], [proposal({ status: "accepted", respondedAt: "2026-12-21T00:00:00Z" })], "open"],
    ["another sitter chosen", [post({ status: "accepted", acceptedProposalId: "pr-2" })], [proposal({ status: "notRetained", respondedAt: "2026-12-21T00:00:00Z" }), proposal({ id: "pr-2", sitterId: "karim-b", status: "accepted", respondedAt: "2026-12-21T00:00:00Z" })], "none"],
  ]) {
    const { page, context } = await open({ state: sitterSide({ posts, proposals }) });
    await page.goto(`${BASE}/sitter/posts/post-1`);
    await page.locator("h1").first().waitFor();
    await page.waitForTimeout(300);
    const text = await main(page);
    if (access === "open") check(`post ${label}: the care details and the record are open`, PRIVATE.every((line) => text.includes(line)) && text.includes("record.pdf"), text.slice(0, 300));
    else check(`post ${label}: nothing private`, hidden(text) && !text.includes("record.pdf") && (await page.locator('[data-private-care="open"]').count()) === 0);
    if (access === "before") check(`post ${label}: the vaccination status is readable`, text.includes("Booster overdue") && text.includes("Parvovirus"));
    await context.close();
  }
}

/* ----------------------- 6. rabies: no care for a dog declared not vaccinated */
{
  const titus = { ...rex, id: "pet-no", name: "Titus", vaccination: { rabies: "no", others: "no", otherIds: [] }, health: { entries: [], documents: [], antiparasiticOn: null } };
  const need = { species: "dog", kindId: null, petId: "pet-no", wilayaCode: "alger", communeCode: "hydra", dates: { start: isoIn(5), end: isoIn(6) }, careType: "boarding", maxPrice: null, step: "care", updatedAt: new Date().toISOString() };
  const { page, context } = await open({ state: seedState({ account: ACCOUNT, pets: [titus], need }) });
  await page.goto(`${BASE}/owner/need/publish`);
  await page.locator("[data-rabies-required]").waitFor();
  check("publishing is refused, with the reason", (await main(page)).includes("must be vaccinated against rabies") && (await button(page, "Publish my request").isDisabled()));
  await page.getByRole("link", { name: /Open .*Titus.*sheet/ }).click();
  /* Updated in ETHALA 2.0: an animal is edited beside its card, in My animals. */
  await page.waitForURL(/animal=pet-no/);
  await page.getByText("Declared vaccines").first().waitFor();
  check("…and the animal's sheet is one tap away", await page.locator("[data-edit-pet]").first().isVisible());
  await context.close();
}
{
  const { vaccination: _v, ...rest } = shared;
  const sent = request({ pet: { ...rest, vaccination: { rabies: "no", others: "no", otherIds: [] } } });
  const { page, context } = await open({ state: sitterSide({ pets: [{ ...rex, vaccination: { rabies: "no", others: "no", otherIds: [] }, health: { entries: [], documents: [], antiparasiticOn: null } }], requests: [sent] }) });
  await page.goto(`${BASE}/sitter/requests`);
  /* Updated in ETHALA 2.0: a request opens from its card. */
  await page.getByRole("link", { name: /Rex/ }).first().click();
  const accept = page.getByRole("button", { name: /^Accept/ }).first();
  await accept.waitFor();
  check("a sitter cannot accept it either, and reads why", (await accept.isDisabled()) && (await main(page)).includes("Not vaccinated against rabies: care is not possible"));
  await context.close();
}

/* ------------------------------------------------- 7. narrow, right to left */
{
  const { page, context } = await open({ lang: "ar", viewport: { width: 320, height: 720 }, state: seedState({ account: ACCOUNT, pets: [{ id: "pet-old", name: "Rex", species: "dog", sex: "male", details: {}, incomplete: true }] }) });
  for (const path of ["/owner/pets/pet-old", `/owner/request/karim-b?care=boarding&from=${isoIn(5)}&to=${isoIn(6)}&pet=pet-old`]) {
    await page.goto(`${BASE}${path}`);
    /* Updated in ETHALA 2.0: the sheet shows its answers, and a field opens on a tap. */
    await page.locator("[data-vaccination], [data-edit-pet=vaccination]").first().waitFor();
    check(`AR 320: no horizontal overflow on ${path.split("?")[0]}`, await page.evaluate(() => document.documentElement.dir === "rtl" && document.documentElement.scrollWidth <= document.documentElement.clientWidth));
    check(`AR 320: no raw key on ${path.split("?")[0]}`, !/\b(health|vaccination|careDetails|sheet|privateCare)\.[a-z]/.test(await page.locator("body").innerText()));
  }
  await context.close();
}

await done();
