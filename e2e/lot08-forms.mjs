/* Audit 1.3 LOT 08 — animals, account and form friction (updated for Nidz 1.7). */
import { pickCombobox, ACCOUNT, BASE, check, clean, done, open, seedState, storedState } from "./lib.mjs";

/* 1. Discovery needs no account. */
{
  const { page, context } = await open({ state: seedState() });
  await page.goto(`${BASE}/search?species=dog`);
  await page.waitForSelector("h1");
  check("results without an account", !page.url().includes("/auth") && (await page.locator("main ul[role=list] > li").count()) > 0);
  await page.goto(`${BASE}/sitters/amina-b`);
  await page.waitForSelector("h1");
  check("a profile without an account", !page.url().includes("/auth") && clean(await page.locator("h1").innerText()) === "Amina B.");

  /* 2. No photo before discovery.
     Retired with the « Votre animal » page (/owner/need/pet), removed: an
     animal is added from Mes animaux, whose panel asks for its photo. */
  await context.close();
}

/* 3. The account form keeps what was typed across a detour through
   Paramètres, a language change and a reload.
   Retired in Nidz 1.7: creating the account HERE (« Create my account »,
   only a name) and the form's settings gear — an account is opened through
   the sign-up journey (§3), and §22 removed the gear from the journeys.
   Without an account this address now forwards to sign-up. */
{
  const { page, context } = await open({ state: seedState() });
  await page.goto(`${BASE}/owner/account?next=%2Fsitters%2Famina-b`);
  await page.waitForURL(/\/register\?next=/);
  check("no account: /owner/account forwards to sign-up, keeping next", page.url().includes(encodeURIComponent("/sitters/amina-b")));
  await context.close();
}
{
  const { page, context } = await open({ state: seedState({ account: ACCOUNT, capabilities: { owner: true, sitter: false } }) });
  await page.goto(`${BASE}/owner/account`);
  await page.waitForSelector("h1");
  check("no date of birth asked", (await page.getByLabel(/Date of birth/).count()) === 0);
  await page.getByLabel("First name").fill("Samir");
  await page.getByLabel("Last name").fill("");
  await page.goto(`${BASE}/settings/preferences`);
  await page.getByRole("radio", { name: "French" }).click();
  await page.goBack();
  await page.waitForURL(/\/owner\/account/);
  await page.waitForSelector("h1");
  check("typed name kept across Paramètres + language change", (await page.getByLabel("Prénom").inputValue()) === "Samir");
  await page.reload();
  await page.waitForSelector("h1");
  check("typed name kept across a reload", (await page.getByLabel("Prénom").inputValue()) === "Samir");
  await page.getByRole("button", { name: "Enregistrer" }).click();
  check("missing last name is named, first name kept", (await page.getByText("Indiquez votre nom.").isVisible().catch(() => false)) || (await page.getByRole("alert").count()) > 0);
  check("…and the first name is still there", (await page.getByLabel("Prénom").inputValue()) === "Samir");
  await page.getByLabel("Nom", { exact: true }).fill("Benali");
  /* Updated: a place given by hand needs its commune. */
  await pickCombobox(page, "Commune (facultatif)", "Hydra");
  await page.getByRole("button", { name: "Enregistrer" }).click();
  await page.waitForURL((u) => !u.pathname.startsWith("/owner/account"));
  const st = await storedState(page);
  check("account saved with the new name, still signed in", st.account?.firstName === "Samir" && st.account?.lastName === "Benali" && st.signedIn === true);
  /* Drafts moved to localStorage at Audit 1.3.1 (A-01); both are checked so
     a draft left behind in either is caught. */
  check("draft cleared once saved", await page.evaluate(() => sessionStorage.getItem("nidz.draft.owner-account") === null && localStorage.getItem("nidz.draft.owner-account") === null));
  await context.close();
}

/* 4. An animal form keeps its input, step by step; a bird gets bird questions
   only. (Updated: « Votre animal » is the step panel of Accueil. A missing
   answer no longer ends in an error: « Continue » waits for it.) */
{
  const { page, context } = await open({ state: seedState({ account: ACCOUNT, capabilities: { owner: true, sitter: false } }) });
  await page.goto(`${BASE}/?panel=add`);
  const form = page.locator("#create-animal");
  const next = page.locator('button[form="create-animal"]');
  check("nothing chosen: no way on yet", await next.isDisabled());
  await form.getByText("Bird", { exact: true }).click();
  await next.click();
  await form.getByRole("radio", { name: /European goldfinch/ }).waitFor();
  const birdText = clean(await page.locator("[data-animal-profile]").innerText());
  check("bird form asks bird questions, not dog ones", !/Walks a day|Size\b|dogs$/m.test(birdText));
  await form.getByRole("radio", { name: /European goldfinch/ }).click();
  await next.click();
  await form.getByRole("textbox").waitFor();
  check("a missing name holds the step", await next.isDisabled());
  await form.getByRole("textbox").fill("Kiwi");
  await next.click();
  await form.getByLabel("Years").selectOption({ label: "2 years" });
  await page.reload();
  await form.getByLabel("Years").waitFor();
  check("the unsaved animal survives a reload, at the same step", (await form.getByLabel("Years").inputValue()) === "2");
  await form.getByLabel("Months").selectOption({ index: 1 });
  await next.click();
  await form.getByRole("radio").last().click();
  await next.click();
  await page.getByRole("button", { name: "Skip", exact: true }).click();
  await page.getByRole("button", { name: "Nothing to report" }).click();
  await next.click();
  await page.waitForURL((u) => u.pathname === "/" && !u.searchParams.has("panel"));
  const st = await storedState(page);
  check("saved once, as a bird", st.pets.length === 1 && st.pets[0].species === "bird" && st.pets[0].name === "Kiwi" && st.pets[0].ageInfo?.years === 2);
  await page.goto(`${BASE}/?panel=add`);
  await form.waitFor();
  check("a new form starts empty after a save", (await form.locator('[aria-pressed="true"], [aria-checked="true"]').count()) === 0 && await next.isDisabled());
  check("no page errors", page.errors.length === 0, page.errors.join(" | "));
  await context.close();
}

/* 5. Vocabulary: a request is sent, never booked or paid. */
{
  const { page, context } = await open({ state: seedState({ account: ACCOUNT, capabilities: { owner: true, sitter: false } }) });
  await page.goto(`${BASE}/sitters/amina-b`);
  const actions = (await page.locator("main a, main button").allInnerTexts()).join(" | ");
  check("no 'Book' or 'Pay' action anywhere on a profile", !/\b(Book|Pay|Réserver|Payer)\b/.test(actions));
  await context.close();
}

await done();
