/* Audit 1.3.1 — A-01 drafts that outlive the screen, A-02 saves that are
   confirmed or refused out loud, A-19 tabs that do not overwrite each other,
   and the sitter's wilaya / commune.
   Updated for Nidz 1.7: the animal form's grid, name and age fields; saving
   lands on My animals (`/`); a saved animal enters the need flow at « where ».

   Several checks need TWO tabs on one storage, which `open()` in lib.mjs
   cannot give: it reseeds on every new tab. `tabs()` below seeds once per
   CONTEXT — the browser profile both tabs share. */
import { completeCareDetails, ACCOUNT, BASE, check, clean, done, launch, pickCombobox, publishedSitter, seedState, storedState, createAnimal, placeWay } from "./lib.mjs";

const text = async (page) => clean(await page.locator("main").innerText());

async function tabs({ state, lang = "en", viewport = { width: 390, height: 844 } } = {}) {
  const browser = await launch();
  const context = await browser.newContext({ viewport, deviceScaleFactor: 1 });
  await context.addInitScript(
    ({ lang, state }) => {
      if (localStorage.getItem("__e2e_seeded")) return;
      localStorage.clear();
      localStorage.setItem("__e2e_seeded", "1");
      if (lang) localStorage.setItem("nidz.lang", lang);
      if (state) localStorage.setItem("nidz.demo", JSON.stringify(state));
    },
    { lang, state },
  );
  const newTab = async (path) => {
    const page = await context.newPage();
    page.errors = [];
    page.on("pageerror", (e) => page.errors.push(String(e)));
    await page.goto(`${BASE}${path}`);
    await page.waitForSelector("h1");
    return page;
  };
  return { context, newTab };
}

/* Make this tab's writes of the demo record fail, as a full quota or blocked
   storage does — or let them through again. Drafts are left alone. */
const breakStorage = (page) =>
  page.evaluate(() => {
    const w = window;
    w.__setItem ??= Storage.prototype.setItem;
    Storage.prototype.setItem = function (k, v) {
      if (k === "nidz.demo") throw new DOMException("The quota has been exceeded.", "QuotaExceededError");
      return w.__setItem.call(this, k, v);
    };
  });
const repairStorage = (page) =>
  page.evaluate(() => {
    if (window.__setItem) Storage.prototype.setItem = window.__setItem;
  });

const sitterDraft = () => {
  const s = publishedSitter({ services: [], rates: {}, acceptedSpecies: [], acceptedKinds: {} });
  s.published = false;
  return s;
};
const sitterState = (sitter = sitterDraft()) =>
  seedState({ account: ACCOUNT, capabilities: { owner: true, sitter: true }, sitter });

/* ------------------------------------------------------------ A-01 drafts
   Updated in ETHALA 1.3: years of experience moved from the presentation
   to the experience screen (it is an admission answer, the presentation a
   publication one), so the presentation draft is the headline alone. */
{
  const { context, newTab } = await tabs({ state: sitterState() });
  let page = await newTab("/sitter/profile/about");
  await page.getByLabel("In one sentence").fill("Je garde les chats chez moi.");
  await page.reload();
  await page.waitForSelector("h1");
  check("sitter form: typed answers survive a reload", (await page.getByLabel("In one sentence").inputValue()) === "Je garde les chats chez moi.");
  check("…and the screen says the draft is not saved yet", await page.getByText("It isn't saved yet.", { exact: false }).isVisible());
  const st = await storedState(page);
  check("…while the saved profile is unchanged", st.sitter.profile.headline.en === "I look after dogs at home.");

  /* Closing the app: the tab goes, a new one opens later. */
  await page.close();
  page = await newTab("/sitter/profile/about");
  check("sitter form: survives closing and reopening the app", (await page.getByLabel("In one sentence").inputValue()) === "Je garde les chats chez moi.");

  /* Moving between screens and back. */
  await page.goto(`${BASE}/sitter/profile`);
  await page.waitForSelector("h1");
  await page.goto(`${BASE}/sitter/profile/about`);
  await page.waitForSelector("h1");
  check("sitter form: survives navigating away and back", (await page.getByLabel("In one sentence").inputValue()) === "Je garde les chats chez moi.");

  await page.getByRole("button", { name: "Save" }).click();
  await page.waitForURL(/\/sitter\/profile$/);
  const saved = await storedState(page);
  check("saving commits the draft…", saved.sitter.profile.headline.en === "Je garde les chats chez moi.");
  check("…and removes it", await page.evaluate(() => localStorage.getItem("nidz.draft.sitter-about") === null));
  await page.goto(`${BASE}/sitter/profile/about`);
  await page.waitForSelector("h1");
  check("no 'draft' notice once saved", (await page.locator("[data-draft-restored]").count()) === 0);

  /* Discarding a draft goes back to what is saved. */
  await page.getByLabel("In one sentence").fill("Brouillon à jeter");
  await page.reload();
  await page.waitForSelector("h1");
  await page.getByRole("button", { name: "Discard this draft" }).click();
  check("discarding a draft shows the saved answer again", (await page.getByLabel("In one sentence").inputValue()) === "Je garde les chats chez moi.");
  check("no page errors (sitter drafts)", page.errors.length === 0, page.errors.join(" | "));
  await context.close();
}

{
  /* Owner forms: adding an animal. Updated: « Votre animal » is the step
     panel of Accueil (six steps, one draft); the step comes back too. */
  const { context, newTab } = await tabs({ state: seedState({ account: ACCOUNT, capabilities: { owner: true, sitter: false } }) });
  let page = await newTab("/?panel=add");
  await createAnimal(page, { name: "Mimi", species: "Cat", until: "name" });
  await page.close();
  page = await newTab("/?panel=add");
  check("owner animal form: survives closing and reopening, step included", (await page.locator("#create-animal").getByRole("textbox").inputValue()) === "Mimi");
  /* The unfinished animal is among the drafts, and reopens in its panel. */
  await page.goto(`${BASE}/owner/requests?tab=sent`);
  await page.locator('a[href="/?panel=add"]').filter({ visible: true }).first().click();
  await page.locator("#create-animal").waitFor();
  check("…and its draft card reopens the panel where it was left", (await page.locator("#create-animal").getByRole("textbox").inputValue()) === "Mimi");
  await context.close();
}

/* --------------------------------------------------- A-02 failed saves */
{
  const { context, newTab } = await tabs({ state: seedState({ account: ACCOUNT, capabilities: { owner: true, sitter: false } }) });
  const page = await newTab("/?panel=add");
  await createAnimal(page, { name: "Rex", until: "needs" });
  const panel = page.locator("[data-animal-profile]");
  await breakStorage(page);
  await page.locator('button[form="create-animal"]').click();
  await page.waitForTimeout(300);
  const alert = page.locator("[data-save-failure=storage]");
  check("refused write: the form stays", page.url().includes("panel=add") && await panel.isVisible());
  check("…says nothing was saved", (await alert.isVisible()) && /Couldn't save this information\./.test(clean(await alert.innerText())));
  check("…keeps what was typed", JSON.parse(await page.evaluate(() => localStorage.getItem("nidz.draft.need-animal"))).fields.__form.name === "Rex");
  check("…stores nothing", ((await storedState(page)).pets ?? []).length === 0);
  check("…offers a retry", await page.getByRole("button", { name: "Try again" }).isVisible());
  /* Mobile: the actions are pinned; the message must be on screen. */
  const box = await alert.boundingBox();
  const bar = await panel.locator(".step-actions").boundingBox();
  check("…and is visible above the pinned actions (390×844)", box && bar && box.y >= 0 && box.y < bar.y, JSON.stringify({ alert: box?.y, bar: bar?.y }));
  check("…with focus on it", await page.evaluate(() => document.activeElement?.hasAttribute("data-save-failure")));
  await page.getByRole("button", { name: "Try again" }).click();
  await page.waitForTimeout(300);
  check("retry while storage still refuses: still not saved", page.url().includes("panel=add") && ((await storedState(page)).pets ?? []).length === 0);
  check("…and the repeated failure is announced again (focus back on the message)", await page.evaluate(() => document.activeElement?.hasAttribute("data-save-failure")));
  await repairStorage(page);
  await page.getByRole("button", { name: "Try again" }).click();
  await page.waitForURL((u) => u.pathname === "/" && !u.searchParams.has("panel"));
  check("retry once storage works: saved and moved on", (await storedState(page)).pets.some((p) => p.name === "Rex"));
  await context.close();
}

{
  /* Activating and sending a request: never a success for nothing.
     Updated in ETHALA 1.2: a sitter no longer publishes; an APPROVED
     application is activated from the dashboard (« Activate my profile »),
     the same one-tap write with the same refusal and retry.
     ETHALA 1.4: the seed meets all three profile sections. */
  const text = (value) => ({ en: value, fr: value, ar: value });
  const sitter = publishedSitter({
    photoUrl: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
    confirmedSections: ["availability", "experience", "housing", "limits"],
    foodProvided: true,
    experience: {
      species: ["dog"], puppiesKittens: "yes", seniors: "yes", specialNeeds: "notEncountered",
      oralMedication: "yes", multipleAnimals: "yes", reactiveAnimals: "no", paidBefore: "no",
    },
    professional: { kind: "none" },
    housing: { type: "house", outdoor: "yard", residentPets: [], canSeparateAnimals: "yes", secureAccess: "yes", conditions: null },
    care: {
      presence: "mostOfDay", maxHoursAlone: 4, movement: "wholeHome", sleeping: "livingSpace",
      containment: { use: "never" }, feeding: "sitterProvides",
      emergency: { canReachVet: "yes", plan: text("Call the owner and contact the local veterinarian.") },
    },
  });
  sitter.published = false;
  const { context, newTab } = await tabs({ state: sitterState(sitter) });
  const page = await newTab("/sitter/profile");
  await breakStorage(page);
  await page.getByRole("button", { name: "Activate my profile" }).click();
  await page.waitForTimeout(300);
  check("refused activation: not reported as public", (await storedState(page)).sitter.published === false);
  check("…and the reason is shown", await page.locator("[data-save-failure=storage]").isVisible());
  await repairStorage(page);
  await page.getByRole("button", { name: "Try again" }).click();
  await page.waitForTimeout(300);
  check("…retry activates", (await storedState(page)).sitter.published === true);

  const st = await storedState(page);
  await page.evaluate((s) => localStorage.setItem("nidz.demo", JSON.stringify(s)), { ...st, pets: [{ id: "pet-rex", name: "Rex", age: "", sex: "unknown", notes: "", species: "dog", details: { size: "medium" } }] });
  await page.goto(`${BASE}/owner/request/sitter-local?care=boarding&from=2031-03-01&to=2031-03-03&pet=pet-rex`);
  /* Updated in ETHALA 2.0: the request is prepared on the sitter's profile, in
     its panel; its confirmation takes the panel's place, at the same address. */
  const booking = page.locator("[data-booking]");
  await booking.waitFor();
  /* Pre-beta: an animal saved before the health questions answers them first. */
  await completeCareDetails(page);
  while (!(await page.getByRole("button", { name: "Send my request" }).count())) { await booking.locator("[data-continue]").click(); await page.waitForTimeout(250); }
  await breakStorage(page);
  await page.getByRole("button", { name: "Send my request" }).click();
  await page.waitForTimeout(300);
  check("refused request: not reported as sent", (await booking.locator("[data-success]").count()) === 0 && ((await storedState(page)).requests ?? []).length === 0);
  await repairStorage(page);
  await page.getByRole("button", { name: "Try again" }).click();
  await booking.locator("[data-success]").waitFor();
  check("…retry sends exactly one", (await storedState(page)).requests.length === 1);
  await context.close();
}

/* ------------------------------------------------------------- A-19 tabs */
{
  const { context, newTab } = await tabs({ state: seedState({ account: ACCOUNT, capabilities: { owner: true, sitter: false } }) });
  const added = (u) => u.pathname === "/" && !u.searchParams.has("panel");
  const tabA = await newTab("/?panel=add");
  await createAnimal(tabA, { name: "Mimi", until: "needs" });
  const tabB = await newTab("/?panel=add");
  await tabA.locator('button[form="create-animal"]').click();
  await tabA.waitForURL(added);
  await tabB.evaluate(() => localStorage.removeItem("nidz.draft.need-animal"));
  await tabB.goto(`${BASE}/?panel=add`);
  await createAnimal(tabB, { name: "Rex" });
  await tabB.waitForURL(added);
  const names = (await storedState(tabB)).pets.map((p) => p.name).sort();
  check("two tabs adding animals: both are kept", JSON.stringify(names) === JSON.stringify(["Mimi", "Rex"]), names.join(","));
  await tabA.waitForTimeout(300);
  check("the first tab shows the second tab's animal without a reload", (await text(tabA)).includes("Rex"));

  /* The same animal edited in both tabs. Updated in ETHALA 2.0: in Mes
     animaux, one answer at a time (/owner/pets/:id leads there). */
  const sheet = (tab) => tab.locator("[data-animal-profile]");
  const change = (tab, key) => tab.locator(`[data-edit-pet=${key}]`).click();
  const saveSheet = (tab) => sheet(tab).getByRole("button", { name: "Save", exact: true }).click();
  const nameOf = (tab) => sheet(tab).getByLabel("What is your animal called?");
  const rex = (await storedState(tabA)).pets.find((p) => p.name === "Rex");
  await tabA.goto(`${BASE}/owner/pets/${rex.id}`);
  await tabB.goto(`${BASE}/owner/pets/${rex.id}`);
  await change(tabA, "age");
  await change(tabB, "name");
  await nameOf(tabB).fill("Rexy");
  await saveSheet(tabB);
  await nameOf(tabB).waitFor({ state: "hidden" });
  const threeYears = async () => {
    const unknown = sheet(tabA).getByRole("checkbox", { name: "I don't know its age" });
    if (await unknown.isChecked()) await unknown.click();
    await sheet(tabA).getByLabel("Years").selectOption("3");
  };
  await threeYears();
  await saveSheet(tabA);
  await tabA.waitForTimeout(300);
  check("same animal edited in two tabs: the second save is a conflict", (await tabA.locator("[data-save-failure=conflict]").isVisible()) && tabA.url().includes(rex.id));
  check("…the other tab's change is still saved", (await storedState(tabA)).pets.find((p) => p.id === rex.id).name === "Rexy");
  await tabA.getByRole("button", { name: "Use the saved version" }).click();
  await tabA.waitForTimeout(400);
  check("…'use the saved version' shows it", (await text(tabA)).includes("Rexy"));
  if (!(await sheet(tabA).getByLabel("Years").isVisible())) await change(tabA, "age");
  await threeYears();
  await saveSheet(tabA);
  await sheet(tabA).getByLabel("Years").waitFor({ state: "hidden" });
  const final = (await storedState(tabA)).pets.find((p) => p.id === rex.id);
  check("…and both edits end up kept", final.name === "Rexy" && final.ageInfo?.years === 3);
  check("no page errors (two tabs)", tabA.errors.length === 0 && tabB.errors.length === 0, [...tabA.errors, ...tabB.errors].join(" | "));
  await context.close();
}

{
  /* A stale tab doing something unrelated never erases what another saved. */
  const { context, newTab } = await tabs({ state: sitterState(publishedSitter()) });
  const stale = await newTab("/settings");
  const fresh = await newTab("/?panel=add");
  await createAnimal(fresh, { name: "Kiwi", species: "Bird" });
  await fresh.waitForURL((u) => !u.searchParams.has("panel"));
  await stale.getByRole("radio", { name: /Sitter/ }).first().click().catch(() => {});
  await stale.goto(`${BASE}/sitter/profile/limits`);
  await stale.waitForSelector("h1");
  /* ETHALA 1.2: « no restrictions » is an explicit answer, not silence. */
  await stale.getByRole("checkbox", { name: "I have no particular restriction to declare" }).check();
  /* Pre-beta: so is « not required », for each health requirement. */
  for (const none of await stale.getByRole("radio", { name: "Not required" }).all()) await none.click();
  await stale.getByRole("button", { name: "Save" }).click();
  await stale.waitForURL(/\/sitter\/profile$/);
  check("a stale tab saving its own section keeps the other tab's animal", (await storedState(stale)).pets.some((p) => p.name === "Kiwi"));
  await context.close();
}

/* --------------------------------------------- Wilaya and commune (sitter) */
{
  const fresh = sitterDraft();
  fresh.profile.communeCode = "";
  fresh.profile.publicName = "";
  /* An account whose place is known would have it proposed here. */
  const { context, newTab } = await tabs({ state: { ...sitterState(fresh), account: { ...ACCOUNT, wilayaId: null, communeId: null } } });
  /* Updated in ETHALA 1.2: the area is the application's third step,
     /sitter/apply/area (the /sitter/join steps are gone), and it continues
     to the presentation. */
  const page = await newTab("/sitter/apply/area");
  await placeWay(page, "administrative");
  await page.getByRole("button", { name: "Continue" }).click();
  check("no wilaya: registration asks for it", await page.getByText("Choose the wilaya where you offer your services.").isVisible());

  /* Every wilaya offers its communes — a sample from each era of the map. */
  for (const [wilaya, commune] of [["Adrar", "Reggane"], ["Tindouf", "Tindouf"], ["Aflou", "Sebgag"], ["Bou Saâda", "El Hamel"], ["Djanet", "Djanet"], ["Relizane", "Mazouna"]]) {
    await pickCombobox(page, "Wilaya", wilaya);
    /* Held as an element: the open list hides the rest of the page from
       assistive technology, the field's own button included. */
    const trigger = await page.getByRole("combobox", { name: /Commune/ }).elementHandle();
    await trigger.click();
    await page.waitForFunction((el) => el.getAttribute("aria-expanded") === "true", trigger);
    // A closing wilaya popover can still contain the same label (Tindouf,
    // Djanet). Check only the list opened by the commune field.
    const popup = await trigger.getAttribute("aria-controls");
    const option = page.locator(`[id="${popup}"]`).getByRole("option", { name: commune, exact: true });
    const has = await option.waitFor({ timeout: 5000 }).then(() => option.count(), () => 0);
    await page.keyboard.press("Escape");
    check(`${wilaya}: communes are listed (${commune})`, has === 1);
  }
  /* Updated in ETHALA 2.0: the label no longer says « optional » of a field the
     same screen refuses to leave empty. */
  check("the commune field does not claim to be optional", (await page.getByText("Commune", { exact: true }).count()) > 0 && (await page.getByText("Commune (optional)").count()) === 0);

  /* Updated: a place given by hand names its commune, so a wilaya alone no
     longer continues — the screen says what is missing. */
  await pickCombobox(page, "Wilaya", "Aflou");
  await page.getByRole("button", { name: "Continue" }).click();
  check("wilaya only: the commune is asked for", page.url().endsWith("/sitter/apply/area") && await page.getByText("Choose the commune.").isVisible());
  await pickCombobox(page, "Commune", "El Ghicha");
  await page.getByRole("button", { name: "Continue" }).click();
  await page.waitForURL(/\/sitter\/profile\/about$/);
  let st = await storedState(page);
  check("with it, registration continues", st.sitter.profile.wilayaCode === "aflou" && st.sitter.profile.communeCode !== "");
  await page.goto(`${BASE}/sitter/profile`);
  /* The area is one of the screens the personal-details step lists
     (Updated in ETHALA 1.5: always visible on the rail, no fold to open). */
  const identityDone = await page
    .getByRole("link", { name: /Area — answered/ })
    .first()
    .waitFor({ timeout: 5000 })
    .then(() => true, () => false);
  check("…and the identity section counts as done", identityDone);

  /* A commune can still be given, and must belong to the wilaya. */
  await page.goto(`${BASE}/sitter/apply/area`);
  await page.waitForSelector("h1");
  await placeWay(page, "administrative");
  check("saved wilaya is shown again", clean(await page.getByRole("combobox", { name: "Wilaya" }).innerText()).includes("Aflou"));
  await pickCombobox(page, "Commune", "Sebgag");
  await page.getByRole("button", { name: "Continue" }).click();
  await page.waitForURL(/\/sitter\/profile\/about$/);
  st = await storedState(page);
  check("wilaya + commune: both saved", st.sitter.profile.wilayaCode === "aflou" && st.sitter.profile.communeCode === "sebgag");
  check("no page errors (location)", page.errors.length === 0, page.errors.join(" | "));
  await context.close();
}

{
  /* A published wilaya-only sitter is found by a wilaya search and shown with
     the wilaya, never a commune it did not state. French labels too. */
  const s = publishedSitter({ communeCode: "", wilayaCode: "aflou" });
  const { context, newTab } = await tabs({ state: sitterState(s), lang: "fr" });
  const page = await newTab("/search?wilaya=aflou");
  const t = await text(page);
  check("wilaya search finds the wilaya-only sitter", t.includes("Lina K."));
  check("…shown as the wilaya, never as a commune", /Lina K\.[\s\S]{0,80}Aflou \(wilaya\)/.test(t));
  await page.goto(`${BASE}/sitter/apply/area`);
  await page.waitForSelector("h1");
  await placeWay(page, "administrative");
  /* Updated: « Ne pas préciser de commune » is no longer an answer for a place
     given by hand; the field stays empty, and invents no commune. */
  const shown = clean(await page.getByRole("combobox", { name: /Commune/ }).innerText());
  check("FR: the commune is still to choose, and none is invented", shown === "Choisir une commune", shown);
  await context.close();
}

{
  /* Arabic (RTL), desktop width: the same rule, the same copy keys. */
  const fresh = sitterDraft();
  fresh.profile.communeCode = "";
  const { context, newTab } = await tabs({ state: { ...sitterState(fresh), account: { ...ACCOUNT, wilayaId: null, communeId: null } }, lang: "ar", viewport: { width: 1280, height: 900 } });
  const page = await newTab("/sitter/join/location");
  check("AR: page is RTL", (await page.evaluate(() => document.documentElement.dir)) === "rtl");
  await placeWay(page, "administrative");
  await page.getByRole("button", { name: "متابعة" }).click();
  check("AR: wilaya required message", await page.getByText("اختر الولاية التي تقدّم فيها خدماتك.").isVisible());
  /* Updated in ETHALA 2.0: a place given by hand names its commune, so the
     field does not call itself optional. */
  check("AR: the commune is not called optional", (await page.getByText("البلدية", { exact: true }).count()) > 0 && (await page.getByText("البلدية (اختياري)").count()) === 0);
  await context.close();
}

{
  /* Owner need flow: wilaya only continues, as before, in every wilaya. */
  const { context, newTab } = await tabs({
    state: seedState({ account: ACCOUNT, capabilities: { owner: true, sitter: false }, pets: [{ id: "pet-rex", name: "Rex", age: "", sex: "unknown", notes: "", species: "dog", details: { size: "medium" } }], need: { species: "dog", petId: "pet-rex", wilayaCode: null, communeCode: null, dates: null, careType: null, maxPrice: null } }),
  });
  const page = await newTab("/owner/need/location?pet=pet-rex");
  await placeWay(page, "administrative");
  await pickCombobox(page, "Wilaya", "El Abiodh Sidi Cheikh");
  await page.getByRole("combobox", { name: /Commune/ }).click();
  check("owner: a 2026 wilaya lists its communes", (await page.getByRole("option", { name: "Boussemghoun", exact: true }).count()) === 1);
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Continue" }).click();
  /* Updated: the commune is asked for, then the step continues. */
  check("owner: a wilaya without its commune is not enough", await page.getByText("Choose the commune.").isVisible());
  await pickCombobox(page, "Commune", "Boussemghoun");
  await page.getByRole("button", { name: "Continue" }).click();
  await page.waitForURL(/panel=care/);
  check("owner: with it, the step continues", (await storedState(page)).need.wilayaCode === "el-abiodh-sidi-cheikh");
  await context.close();
}

await done();
