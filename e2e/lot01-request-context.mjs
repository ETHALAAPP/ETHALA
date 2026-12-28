/* Audit 1.3 LOT 01 — the chosen sitter is never lost.
   Amina → service and dates → account → add an animal → back to "Your
   request to Amina B." with the same data; then Back, reload, edit, resume,
   and the incompatible-animal cases.
   Nidz 1.7: the account is opened through the sign-up journey (phone), the
   animal form has the 13-animal grid and no dog size, the unsent request is
   resumed from its Draft card in Requests, and compatibility is by category
   and breed (confirmed / to confirm / incompatible). */
import { pickDates, completeCareDetails, createAnimal, ACCOUNT, BASE, check, clean, done, isoIn, loose, open, seedState, storedState, signUp } from "./lib.mjs";

const FROM = isoIn(3);
const TO = isoIn(6);
const Q = `species=dog&care=boarding&wilaya=alger&from=${FROM}&to=${TO}`;
/* Updated in ETHALA 2.0: a request is prepared in one place, the panel of the
   sitter's profile (the separate request pages are gone; their addresses lead
   here). Every guarantee below is read there. */
/* Updated 2026-12-28: the page a profile was opened from is kept under it, unseen; the title is the one that shows. */
const h1 = async (page) => clean(await page.locator("h1").filter({ visible: true }).innerText());
const onAmina = async (page) => (await h1(page)) === "Amina B." && new URL(page.url()).pathname === "/sitters/amina-b";
const booking = (page) => page.locator("[data-booking]");
const next = (page) => booking(page).locator("[data-continue]");

/* Existing direct request links still resume through sign-up. The inline
   profile entry is exercised separately in lot24. */
{
  const { page, context } = await open({ state: seedState() });
  await page.goto(`${BASE}/owner/request/amina-b?${Q}`);
  /* The profile is public: signed out, the first step is open there, and going
     on asks for an account. */
  await page.waitForURL(/\/sitters\/amina-b\?.*booking=/);
  await next(page).click();
  await page.waitForURL(/\/register\?next=/);
  check("no account → sign-up, carrying the request as next", page.url().includes(encodeURIComponent("/sitters/amina-b")) && decodeURIComponent(page.url()).includes(`from=${FROM}`), page.url());

  /* Retired in Nidz 1.7: the « Create a local account » form (name + wilaya).
     The same detour now goes through the phone sign-up journey. */
  /* Updated in ETHALA 2.0: the number is a step of the one sign-up journey,
     no longer a way of signing up by itself. */
  await signUp(page);
  await page.waitForURL(/\/sitters\/amina-b\?.*booking=/);
  const panel = booking(page);
  await panel.waitFor();
  check("after the account: back on the request to Amina", await onAmina(page), await h1(page));
  check("not sent through the generic need flow", !page.url().includes("/owner/need"));

  /* No animal yet: the one action is to add it. */
  await panel.getByRole("button", { name: /Add .*animal/ }).click();
  /* Updated: the animal is added from Accueil, one question per step (since
     the Onlook pass). Retired: « add-animal screen starts on dog ». */
  await page.locator("#create-animal").waitFor();
  /* Retired in Nidz 1.7: the dog-size question (§9). */
  check("no size question on the animal form", (await page.getByRole("radio", { name: /dogs$/ }).count()) === 0);
  await createAnimal(page, { name: "Milo" });
  await page.waitForURL(/\/sitters\/amina-b\?/);
  await panel.getByRole("radio", { name: /Milo/ }).waitFor();
  check("after adding Milo: back on the request to Amina", await onAmina(page));
  check("Milo is selected", await page.getByRole("radio", { name: /Milo/ }).isChecked());
  /* Updated: the answers given in the panel are the saved bookmark's (the
     address keeps the ones the request was opened with). */
  const kept = new URLSearchParams((await storedState(page)).requestDraft.search);
  check("same service and dates kept with the request", kept.get("care") === "boarding" && kept.get("from") === FROM && kept.get("to") === TO && Boolean(kept.get("pet")));

  /* Reload. */
  await page.reload();
  await page.waitForSelector("h1");
  await panel.getByRole("radio", { name: /Milo/ }).waitFor();
  check("reload keeps the same sitter and animal", await onAmina(page) && (await page.getByRole("radio", { name: /Milo/ }).isChecked()));

  /* Edit the animal from the request: in My animals, the one place for it. */
  await panel.getByRole("button", { name: loose("Edit Milo") }).click();
  await page.waitForURL((u) => u.pathname === "/" && u.searchParams.has("animal"));
  await page.locator("[data-edit-pet=name]").click();
  await page.getByLabel("What is your animal called?").fill("Milo II");
  await page.getByRole("button", { name: "Save" }).click();
  await page.getByRole("button", { name: "Back to the request" }).first().click();
  await page.waitForURL(/\/sitters\/amina-b/);
  await panel.getByRole("radio", { name: /Milo II/ }).waitFor();
  check("after editing: back on Amina with the renamed animal", await onAmina(page) && (await page.getByRole("radio", { name: /Milo II/ }).isChecked()));
  const pets = (await storedState(page)).pets;
  check("editing did not create a second animal", pets.length === 1, `${pets.length} pets`);

  /* Pre-beta: the care details are asked before the first request, here. */
  check("a sheet without its care details cannot be sent", await next(page).isDisabled());
  await completeCareDetails(page);
  check("once completed, it can", await next(page).isEnabled());
  await next(page).click();
  await panel.getByRole("button", { name: "Send my request" }).waitFor();
  const body = clean(await panel.innerText());
  check("summary names Amina, boarding and the rate with its unit", body.includes("Amina B.") && body.includes("Boarding at the sitter's home") && /per night/.test(body), body);

  /* Closing the panel leaves Amina's profile, with the same criteria. */
  await panel.getByRole("button", { name: "Minimize request" }).click();
  await panel.waitFor({ state: "detached" });
  check("closing the request → Amina's profile", page.url().includes("/sitters/amina-b") && page.url().includes("care=boarding"));

  /* Resume from its Draft card (Nidz 1.7 §20.3: drafts live in Requests). */
  /* Updated in ETHALA 1.5 (D07): the draft card is under Sent; an empty
     Received names it and leads there. */
  await page.goto(`${BASE}/owner/requests`);
  /* Updated in ETHALA 2.0: one draft is resumed from there directly. */
  const resume = page.getByRole("link", { name: "Resume my draft" });
  check("Requests offers to resume the request to Amina", await resume.isVisible());
  await resume.click();
  /* Updated: a request is prepared on the sitter's own profile, on the step
     it was left at. */
  await page.waitForURL(/\/sitters\/amina-b\?.*booking=/);
  await panel.getByRole("button", { name: "Send my request" }).waitFor();
  check("resume → same sitter, same animal, same dates", (await h1(page)) === "Amina B." && /Milo II/.test(clean(await panel.innerText())) && page.url().includes(`from=${FROM}`));

  /* Send, and the draft is gone. */
  await panel.getByRole("button", { name: "Send my request" }).click();
  await panel.locator("[data-success]").waitFor();
  const st = await storedState(page);
  check("request stored for Amina, not another sitter", st.requests.length === 1 && st.requests[0].sitterId === "amina-b");
  check("draft cleared once sent", st.requestDraft === null);
  check("no page errors", page.errors.length === 0, page.errors.join(" | "));
  await context.close();
}

/* 2. Arriving with no service or dates: asked for THIS sitter, not the need flow. */
{
  const dog = { id: "pet-rex", name: "Rex", age: "", sex: "unknown", notes: "", care: {}, species: "dog", details: { size: "medium" } };
  const { page, context } = await open({ state: seedState({ account: ACCOUNT, capabilities: { owner: true, sitter: false }, pets: [dog] }) });
  await page.goto(`${BASE}/owner/request/amina-b/when`);
  await page.waitForURL(/\/sitters\/amina-b\?.*booking=when/);
  await booking(page).getByRole("radio").first().waitFor();
  const radios = await booking(page).getByRole("radio").allInnerTexts();
  check("when-step offers only Amina's services", radios.length === 2 && radios.some((r) => r.includes("Boarding")) && radios.some((r) => r.includes("Walking")), radios.join(" / "));
  check("services are priced with their unit", radios.some(r => /\/\s*night/.test(r)) && radios.some(r => /\/\s*45\s*min/.test(r)), radios.join(" / "));
  await booking(page).getByRole("radio", { name: /Boarding/ }).click();
  await pickDates(booking(page), FROM, TO);
  await next(page).click();
  await booking(page).getByRole("radio", { name: /Rex/ }).waitFor();
  check("→ the request to Amina with the only compatible dog preselected", await onAmina(page) && (await page.getByRole("radio", { name: /Rex/ }).isChecked()));

  /* A declared-unavailable period is refused, for this sitter. */
  await page.goto(`${BASE}/owner/request/amina-b/when?care=boarding&from=${isoIn(19)}&to=${isoIn(20)}`);
  await next(page).waitFor();
  check("unavailable dates disable the action before submission", await next(page).isDisabled());
  await page.locator("#booking-when").evaluate(form => form.requestSubmit());
  check("the submit guard also refuses unavailable dates", new URL(page.url()).searchParams.get("booking") === "when");
  check("declared-unavailable dates are refused with the sitter's declaration", await booking(page).getByText(/declared unavailable/).first().isVisible());
  await context.close();
}

/* 3. Incompatible animals are shown with the reason and cannot be sent.
   Retired in Nidz 1.7: the size cases (Youcef, small dogs only; a dog with no
   size). Size left the owner's journey (§9); the same guarantee now holds for
   breeds — Mehdi S. takes only two kinds of parrot. */
{
  const macaw = { id: "pet-mac", name: "Kiwi", age: "", sex: "unknown", notes: "", care: {}, species: "parrot", kindId: "parrot.macaw", details: {} };
  const unknownKind = { id: "pet-coco", name: "Coco", age: "", sex: "unknown", notes: "", care: {}, species: "parrot", kindId: null, details: {} };
  const ringneck = { id: "pet-ring", name: "Zaza", age: "", sex: "unknown", notes: "", care: {}, species: "parrot", kindId: "parrot.ringneck", details: {} };
  const cat = { id: "pet-cat", name: "Mimi", age: "", sex: "unknown", notes: "", care: {}, species: "cat", details: {} };
  const need = { species: "cat", petId: "pet-cat", wilayaCode: null, communeCode: null, dates: null, careType: null, maxPrice: null };
  const { page, context } = await open({ state: seedState({ account: ACCOUNT, capabilities: { owner: true, sitter: false }, pets: [macaw, unknownKind, ringneck, cat], need }) });

  await page.goto(`${BASE}/owner/request/mehdi-s?species=parrot&care=boarding&from=${FROM}&to=${TO}`);
  await booking(page).getByRole("radio", { name: /Kiwi/ }).waitFor();
  check("Mehdi: a macaw is shown but disabled", await page.getByRole("radio", { name: /Kiwi/ }).isDisabled());
  check("Mehdi: the reason says only certain breeds", clean(await page.getByRole("radio", { name: /Kiwi/ }).innerText()).includes("accepts only certain breeds, and not"));
  check("Mehdi: an accepted breed is selectable", !(await page.getByRole("radio", { name: /Zaza/ }).isDisabled()));
  check("Mehdi: the need-flow cat is not silently selected", !(await page.getByRole("radio", { name: /Mimi/ }).isChecked()));
  await page.getByRole("radio", { name: /Coco/ }).click();
  check("a parrot with no breed is « to confirm », with what to give", await page.getByText(/accepts only certain breeds: give/).first().isVisible());
  await page.getByRole("radio", { name: /Kiwi/ }).click({ force: true }).catch(() => {});
  check("the macaw cannot become the selected animal", !(await page.getByRole("radio", { name: /Kiwi/ }).isChecked()));
  const st = await storedState(page);
  check("nothing was sent", (st.requests ?? []).length === 0);

  await page.goto(`${BASE}/owner/request/amina-b?care=boarding&from=${FROM}&to=${TO}`);
  await booking(page).getByRole("radio", { name: /Mimi/ }).waitFor();
  check("Amina: the cat is disabled with a reason", (await page.getByRole("radio", { name: /Mimi/ }).isDisabled()) && clean(await page.getByRole("radio", { name: /Mimi/ }).innerText()).includes("does not accept this kind of animal"));
  check("no page errors", page.errors.length === 0, page.errors.join(" | "));
  await context.close();
}

/* 3b. Review findings: changing the dates leaves no stale summary behind;
   a walk is judged on its one visible day; crafted `next` values are inert. */
{
  const dog = { id: "pet-rex", name: "Rex", age: "", sex: "unknown", notes: "", care: {}, species: "dog", details: { size: "medium" } };
  const need = { species: "dog", petId: null, wilayaCode: null, communeCode: null, dates: null, careType: "walk", maxPrice: null };
  const { page, context } = await open({ state: seedState({ account: ACCOUNT, capabilities: { owner: true, sitter: false }, pets: [dog], need }) });
  await page.goto(`${BASE}/sitters/amina-b`);
  await page.goto(`${BASE}/owner/request/amina-b?care=boarding&from=${FROM}&to=${TO}`);
  await booking(page).getByRole("radio", { name: /Rex/ }).waitFor();
  await booking(page).getByRole("button", { name: /Care and dates/ }).click();
  await pickDates(booking(page), null, isoIn(8));
  await next(page).click();
  /* Updated in ETHALA 2.0: the address keeps the answers the request was
     opened with; the ones given since are in the draft it is resumed from. */
  await booking(page).getByRole("radio", { name: /Rex/ }).waitFor();
  check("changing the dates stays on the same request", (await onAmina(page))
    && new URLSearchParams((await storedState(page)).requestDraft.search).get("to") === isoIn(8));

  /* need.careType=walk, URL range overlapping Amina's declared days 18–25:
     the walk's single visible day (+15) is free and must be accepted. */
  await page.goto(`${BASE}/owner/request/amina-b/when?from=${isoIn(15)}&to=${isoIn(20)}`);
  await booking(page).getByRole("radio", { name: /Walking/ }).click();
  await next(page).click();
  await booking(page).getByRole("radio", { name: /Rex/ }).waitFor();
  check("a walk is judged on its one visible day", new URLSearchParams((await storedState(page)).requestDraft.search).get("to") === isoIn(15));

  await page.goto(`${BASE}/auth?next=%2Fowner%2Frequest%2F%25E0%25A4%25A`);
  await page.waitForSelector("h1");
  check("malformed next does not crash the gateway (now sign-up)", !(await page.getByText("Something went wrong").isVisible()));
  await page.goto(`${BASE}/owner/pets/new?next=%2F.%2F%2Fexample.org`);
  await createAnimal(page, { name: "Nox" });
  /* Nidz 1.7: My animals is the owner's Home (/owner/pets redirects there). */
  await page.waitForURL((u) => u.pathname === "/");
  check("'/.//host' next is ignored; save lands on My animals", new URL(page.url()).pathname === "/" && new URL(page.url()).host === new URL(BASE).host);
  await page.goto(`${BASE}/owner/pets/new`);
  check("'add an animal' never opens pre-filled with an existing one", await page.locator('button[form="create-animal"]').isDisabled() && (await page.locator("#create-animal [aria-pressed=true]").count()) === 0);
  check("no page errors", page.errors.length === 0, page.errors.join(" | "));
  await context.close();
}

/* 4. Arabic: the title isolates the Latin name. */
{
  const { page, context } = await open({ lang: "ar", state: seedState({ account: ACCOUNT, capabilities: { owner: true, sitter: false } }) });
  await page.goto(`${BASE}/owner/request/amina-b?care=boarding&from=${FROM}&to=${TO}`);
  await page.waitForSelector("h1");
  await booking(page).waitFor();
  check("AR: the request in Arabic, RTL", clean(await booking(page).innerText()).includes("طلبك") && (await page.evaluate(() => document.documentElement.dir)) === "rtl");
  /* Guards the Radix bubble-input mirror in src/index.css. */
  check("AR: summary has no horizontal scroll", await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
  await page.goto(`${BASE}/owner/request/amina-b/when`);
  await page.waitForSelector("h1");
  check("AR: when-step has no horizontal scroll", await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
  await context.close();
}

await done();
