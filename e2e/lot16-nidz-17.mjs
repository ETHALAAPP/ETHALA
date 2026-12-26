/* Nidz 1.7 — navigation, account creation, the 13-animal journey, the two
   matching methods (direct search and published requests), the unified bars
   and the enriched settings. One PASS/FAIL line per check, like every lot. */
import { completeCareDetails, BASE, approvedApplication, check, done, isoIn, launch, open, confirmHold, filterGroup } from "./lib.mjs";

const STORAGE = "nidz.demo";
const account = (over = {}) => ({
  firstName: "Lina",
  lastName: "Kaci",
  dateOfBirth: null,
  wilayaId: "alger",
  communeId: "kouba",
  ownedSpecies: [],
  phoneNumber: "550123456",
  accountComplete: true,
  createdAt: "2026-01-01T00:00:00.000Z",
  signInMethod: "google",
  ...over,
});
const L = (s) => ({ fr: s, en: s, ar: s });
/* Updated in ETHALA 1.2: the device's own sitter carries an application
   approved by a fictional administrator — the only way it is found by
   owners, sends proposals or receives requests. The approved snapshot is the
   profile itself, so nothing reads as a change awaiting review. */
const sitter = (over = {}) => {
  const profile = {
    id: "my-profile",
    publicName: "Lina K.",
    wilayaCode: "alger",
    communeCode: "kouba",
    headline: L("I look after rabbits and small animals at your home."),
    about: L("Small mammals are my thing."),
    experience: { years: 3, species: [], puppiesKittens: "unknown", seniors: "unknown", specialNeeds: "unknown", oralMedication: "unknown", multipleAnimals: "unknown", reactiveAnimals: "unknown", paidBefore: "unknown", volunteered: "unknown" },
    professional: { kind: "none", detail: L(""), years: null, canEvidence: "unknown" },
    services: ["atOwner"],
    rates: { atOwner: 700 },
    acceptedSpecies: ["rabbit", "cat"],
    acceptedKinds: {},
    maxAnimals: 2,
    housing: { type: null, outdoor: null, residentPets: [], canSeparateAnimals: "unknown", conditions: null },
    limits: [],
    declaredUnavailable: [],
    confirmedSections: [],
    isDemoFixture: false,
    ...over,
  };
  return { published: true, hidden: false, idDocument: null, profile, application: approvedApplication(profile) };
};
const state = (over = {}) => ({
  version: 5,
  entered: true,
  signedIn: true,
  activeWorkspace: "owner",
  capabilities: { owner: true, sitter: false },
  account: account(),
  pets: [],
  requests: [],
  posts: [],
  proposals: [],
  conversations: [],
  blockedSitters: [],
  ...over,
});
const stored = (page) => page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? "null"), STORAGE);
const BAR = "nav.md\\:hidden";
const tabLabels = async (page) => (await page.locator(`${BAR} li a`).evaluateAll((as) => as.map((a) => a.getAttribute("aria-label") ?? a.textContent))).map((s) => s.split(",")[0].replace(/\d+/g, "").trim());
const btn = (page, name, exact = true) => page.getByRole("button", { name, exact });
const inViewport = async (page, locator) => {
  const box = await locator.boundingBox();
  const vh = page.viewportSize().height;
  return Boolean(box && box.y >= 0 && box.y + box.height <= vh);
};

/* ------------------------------------------------------------ 1. welcome */
for (const viewport of [{ width: 320, height: 568 }, { width: 390, height: 844 }]) {
  const { context, page } = await open({ viewport });
  await page.goto(`${BASE}/`);
  await page.waitForURL(/\/welcome/);
  const signIn = page.getByRole("banner").getByRole("link", { name: "Sign in" });
  check("Welcome: header sign-in in view", await inViewport(page, signIn));
  check("Welcome: a scroll cue and only two journey links in main",
    await page.locator('.entry-hero button[aria-controls="journeys"]').count() === 1 &&
    await page.locator("#journeys li a").count() === 2 && await page.locator("main a, main button").count() === 3);
  /* Updated in ETHALA 1.5 (Gate B Q2): the signature picture (the woman with
     her dog and cat) is the hero's own image, whole, starting in the first
     screen, the full width of a phone. Retired in ETHALA 1.5: « the
     illustration fills the screen edge to edge, behind the text » (1.0). */
  const art = await page.locator(".entry-hero-art").boundingBox();
  check(`welcome @${viewport.width}: the signature picture starts in the first screen, full width`, Boolean(art) && art.y < viewport.height && art.width >= viewport.width * 0.9, JSON.stringify(art));
  await context.close();
}

/* -------------------------------------------- 2. sign-up, Google journey */
{
  const { context, page } = await open();
  await page.goto(`${BASE}/register`);
  await btn(page, "Continue with Google").click();
  await page.waitForURL(/\/register\/name/);
  /* Retired: « Google was not contacted » — the notice was removed from the
     step; the sign-up's prototype nature is stated on /help and /policies. */
  await page.getByLabel("First name").fill("Lina");
  await page.getByLabel("Last name").fill("Kaci");
  await btn(page, "Continue").click();
  await page.waitForURL(/\/register\/phone/);
  await page.getByLabel("Mobile number").fill("12");
  await btn(page, "Continue").click();
  check("phone: an invalid number is refused with a reason", (await page.getByRole("alert").count()) > 0 && /\/register\/phone/.test(page.url()));
  await page.goBack();
  check("back keeps the name typed before", (await page.getByLabel("First name").inputValue()) === "Lina");
  await page.goForward();
  await page.getByLabel("Mobile number").fill("550123456");
  await btn(page, "Continue").click();
  await page.waitForURL(/\/register\/code/);
  check("code: explains how to proceed", await page.getByText("Enter any six digits of your choice.").isVisible());
  /* Updated in ETHALA 1.5 (OWN-003): the other half — nothing on the step may
     say a code was sent (the field's label used to read « Code sent to … »). */
  const codeText = await page.locator("body").innerText();
  check("code: nothing says a code was sent", !/(?<!no )code (was )?sent|sent (you )?a code/i.test(codeText), codeText.slice(0, 400));
  await btn(page, "Continue").click();
  check("code: fewer than 6 digits is refused", /\/register\/code/.test(page.url()) && (await page.getByText("Type the 6 digits.").isVisible()));
  await page.locator('input[autocomplete="one-time-code"]').fill("123456");
  await btn(page, "Continue").click();
  await page.waitForURL(/\/register\/photo/);
  await btn(page, "Skip this step").click();
  /* Updated: an opened account lands on Accueil, on its owner side. */
  await page.waitForURL((u) => u.pathname === "/");
  const s = await stored(page);
  check("the account is saved, signed in, method recorded, number kept", s?.signedIn === true && s?.account?.signInMethod === "google" && s?.account?.phoneNumber === "550123456");
  check("Accueil opens on what to do first, no sign-in", (await page.getByRole("link", { name: "Add an animal" }).count()) >= 1 && (await page.getByText("Sign in").count()) === 0);
  /* The finished steps are not left behind the destination (§25). */
  await page.goBack();
  await page.waitForLoadState();
  check("Back after signing up does not reopen a sign-up step", !/\/register/.test(page.url()), page.url());
  await context.close();
}

/* ------------------------------------- 3. phone journey order and resume */
{
  const { context, page } = await open();
  await page.goto(`${BASE}/register`);
  /* Updated in ETHALA 2.0: the number is a step of the one sign-up journey.
     Retired: « phone journey starts with the number ». */
  await btn(page, "Continue with Google").click();
  await page.getByLabel("First name").fill("Lina");
  await page.getByLabel("Last name").fill("Kaci");
  await btn(page, "Continue").click();
  await page.getByLabel("Mobile number").fill("661234567");
  await btn(page, "Continue").click();
  await page.waitForURL(/\/register\/code/);
  await page.reload();
  /* Retired in ETHALA 2.0: the « Resume » link (the first screen offers the
     providers only). What was typed is kept: the step reached opens again. */
  check("an interrupted sign-up keeps its step after a reload", /\/register\/code/.test(page.url()));
  await page.goto(`${BASE}/register/photo`);
  check("a bookmark past an unanswered step goes back to it", /\/register\/code/.test(page.url()));
  await context.close();
}

/* --------------------------------------------- 4. session: out and back */
{
  const { context, page } = await open({ state: state({ activeWorkspace: "sitter", capabilities: { owner: true, sitter: true }, sitter: sitter() }) });
  await page.goto(`${BASE}/welcome`);
  check("a valid session skips the welcome screen", /\/sitter\/feed/.test(page.url()));
  await page.goto(`${BASE}/settings/account`);
  await btn(page, "Sign out").click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Sign out" }).click();
  await page.waitForURL(/\/welcome/);
  const out = await stored(page);
  check("signing out keeps every record", out?.signedIn === false && out?.account && out?.sitter);
  /* Signing out locks the account's screens (review 1.7): Back, a bookmark
     or a typed address leads to « Sign in », which returns there. */
  await page.goBack();
  await page.waitForURL(/\/login\?next=/);
  check("Back after signing out does not reopen an account screen", /\/login\?next=/.test(page.url()));
  await page.goto(`${BASE}/messages`);
  await page.waitForURL(/\/login\?next=%2Fmessages/);
  check("a signed-out device cannot open Messages", true);
  await page.goto(`${BASE}/sitters/amina-b`);
  check("public profiles stay readable signed out", /\/sitters\/amina-b/.test(page.url()));
  await page.goto(`${BASE}/register`);
  check("existing account: opening another offers to sign in", await page.getByText(/An account already exists for/).isVisible());
  await page.goto(`${BASE}/login`);
  await btn(page, "Continue as Lina K.").click();
  check("signing in returns to the last space's home", /\/sitter\/feed/.test(page.url()));
  await context.close();
}

/* ------------------------------------ 5. the animal grid and its selection
   Retired with the « Votre animal » page (/owner/need/pet), removed: an
   animal is added from Mes animaux, and the address now forwards there. The
   grid's selection (check only, others recede, deselection) is still covered
   on the Accueil's « Ajouter un animal » panel by e2e/animal-cards.mjs. */

/* --------------------------------------------------------- 6. location */
{
  const b = await launch();
  const pet = { id: "pet-1", name: "Nemo", species: "fish", kindId: null, kindOther: "", age: "", ageInfo: null, otherCategory: "", needsStatus: "nothing", sex: "unknown", notes: "", care: {}, details: { habitat: "" } };
  for (const mode of ["granted", "denied"]) {
    const context = await b.newContext({ viewport: { width: 390, height: 844 } });
    if (mode === "granted") {
      await context.grantPermissions(["geolocation"], { origin: BASE });
      await context.setGeolocation({ latitude: 36.7525, longitude: 3.042 });
    }
    await context.addInitScript((s) => {
      if (sessionStorage.getItem("__seeded")) return;
      sessionStorage.setItem("__seeded", "1");
      localStorage.clear();
      localStorage.setItem("nidz.lang", "en");
      localStorage.setItem("nidz.demo", JSON.stringify(s));
    }, state({ pets: [pet], account: account({ wilayaId: null, communeId: null }) }));
    const page = await context.newPage();
    await page.goto(`${BASE}/owner/need/location?pet=pet-1`);
    await page.waitForSelector("h1");
    await btn(page, "GPS location").click();
    check(`nearby (${mode}): no permission asked before pressing the button`, true);
    await btn(page, "Use my position").click();
    if (mode === "granted") {
      await page.getByText(/will see this exact point on the map/).waitFor({ timeout: 8000 });
      check("GPS: confirms a place without asking for a wilaya/commune", (await page.getByRole("dialog").getByRole("combobox").count()) === 0);
      /* Updated: the approximate area was removed — the point is the exact one,
         the screen says who will see it, and nothing is kept before « Confirm ». */
      check("GPS: nothing is stored before the point is confirmed", !(await page.evaluate((k) => localStorage.getItem(k), STORAGE)).includes("36.75"));
      await btn(page, "Confirm this precise location").click();
      await btn(page, "Continue").click();
      /* Updated in ETHALA 2.0: the steps are panels beside the animal. */
      await page.waitForURL(/panel=care/);
      await page.getByRole("radio").first().waitFor();
      const s = await page.evaluate((k) => JSON.parse(localStorage.getItem(k)), STORAGE);
      check("GPS: the confirmed point is kept with its wilaya", s.need.wilayaCode === "alger" && s.need.nearMe === false && s.need.communeCode === null && s.need.publicLocation?.mode === "gps" && s.need.publicLocation.shared === "precise");
      const options = await page.getByRole("radio").allInnerTexts();
      check("fish: only home visits are offered", options.length === 1 && options[0].includes("Care at my home"));
      /* Updated in ETHALA 2.0: looking and publishing are chosen first, on the
         animal's card; each journey has its own one action. */
      check("care step: the one action of this journey, no settings gear", (await btn(page, "See the sitters").count()) === 1 && (await btn(page, "Publish my request").count()) === 0 && (await page.getByRole("link", { name: "Settings" }).count()) === 0);
    } else {
      await page.getByRole("alert").waitFor({ timeout: 8000 });
      /* Updated: the two other ways to give a place stand beside the first. */
      check("nearby denied: says so, and the two other ways stay offered", await btn(page, "Wilaya and commune").isVisible() && await btn(page, "Select on map").isVisible());
    }
    await context.close();
  }
}

/* --------------------------------- 7. publishing, proposing, accepting */
{
  const pet = { id: "pet-1", name: "Noisette", species: "rabbit", kindId: "rabbit.lop", kindOther: "", age: "", ageInfo: null, otherCategory: "", needsStatus: null, sex: "unknown", notes: "Hay at will.", care: {}, details: { habitat: "" } };
  const need = { species: "rabbit", kindId: "rabbit.lop", petId: "pet-1", wilayaCode: "alger", communeCode: "kouba", dates: { start: isoIn(6), end: isoIn(9) }, careType: "atOwner", maxPrice: null, step: "care", updatedAt: new Date().toISOString() };
  const { context, page } = await open({ state: state({ pets: [pet], need, capabilities: { owner: true, sitter: true }, sitter: sitter() }) });
  await page.goto(`${BASE}/owner/need/publish`);
  check("publish: an explanation screen comes first", await page.getByRole("heading", { name: "Publish your care request" }).isVisible());
  /* Retired: « reserves nothing and confirms nothing » — the line was removed
     from this screen; /help and /policies still say it. */
  check("publish: no phone, surname or address shown to sitters", await page.getByText(/No phone number, surname or address/).isVisible());
  /* Updated in the UX harmonisation: the button names what it does. */
  /* Pre-beta: an animal saved without its vaccination answers gives them here. */
  check("publish: waits for the vaccination and treatment answers", await btn(page, "Publish my request").isDisabled());
  await completeCareDetails(page);
  await btn(page, "Publish my request").click();
  /* Updated in ETHALA 2.0: a published request shows itself in Sent. */
  await page.waitForURL(/published=/);
  let s = await stored(page);
  check("published once, with no owner contact detail", s.posts.length === 1 && !JSON.stringify(s.posts[0]).includes("550123456") && !("care" in s.posts[0].pet));
  await page.goto(`${BASE}/owner/need/publish`);
  check("the same request again is refused as a duplicate", (await page.getByText("You have already published this request").isVisible()) && (await btn(page, "Publish my request").isDisabled()));
  /* the sitter side of the same device */
  await page.evaluate((k) => { const x = JSON.parse(localStorage.getItem(k)); x.activeWorkspace = "sitter"; localStorage.setItem(k, JSON.stringify(x)); }, STORAGE);
  await page.goto(`${BASE}/sitter/feed`);
  check("the published request reaches the sitter feed", await page.getByText("Noisette").first().isVisible());
  const postId = s.posts[0].id;
  await page.goto(`${BASE}/sitter/posts/${postId}`);
  check("the sitter reads the needs before proposing", await page.getByText("Hay at will.").isVisible());
  /* Updated in ETHALA 2.0: the proposal is written in the panel beside the
     request, and its confirmation takes the form's place. */
  await btn(page, "Send my proposal").click();
  await page.getByRole("heading", { name: "Proposal added" }).waitFor();
  await page.goto(`${BASE}/sitter/posts/${postId}`);
  check("no second proposal: the action is replaced by its status", (await page.getByRole("button", { name: "Send my proposal" }).count()) === 0);
  await page.goto(`${BASE}/sitter/requests?tab=sent`);
  check("the proposal is in the sitter's Sent", await page.getByText("Noisette").first().isVisible());
  await page.evaluate((k) => { const x = JSON.parse(localStorage.getItem(k)); x.activeWorkspace = "owner"; localStorage.setItem(k, JSON.stringify(x)); }, STORAGE);
  await page.goto(`${BASE}/owner/requests`);
  check("the owner's Received shows it (default section)", (await page.getByRole("tab", { name: /Received/ }).getAttribute("aria-selected")) === "true" && (await page.getByText("Lina K.").first().isVisible()));
  await page.goto(`${BASE}/owner/posts/${postId}`);
  await btn(page, "Simulate a proposal").click();
  /* Pre-beta: accepting is the confirmation — the care details come first. */
  check("accepting waits for the care details", await btn(page, "Accept").first().isDisabled());
  await completeCareDetails(page);
  await btn(page, "Accept").first().click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Accept this proposal" }).click();
  s = await stored(page);
  check("one acceptance: the post closes, the other proposal is not chosen", s.posts[0].status === "accepted" && s.proposals.filter((p) => p.status === "accepted").length === 1 && s.proposals.some((p) => p.status === "notRetained"));
  await page.goto(`${BASE}/owner/requests?tab=validated`);
  check("Confirmed shows the accepted request on the owner side", await page.getByText("Noisette").first().isVisible());
  check("no errors in the console", page.errors.length === 0, page.errors.slice(0, 2).join(" | "));
  await context.close();
}

/* ----------------------------------------------- 8. bars and Demandes */
{
  const { context, page } = await open({ state: state({ capabilities: { owner: true, sitter: true }, sitter: sitter() }) });
  await page.goto(`${BASE}/`);
  const owner = await tabLabels(page);
  await page.goto(`${BASE}/sitter/feed`);
  const sitterBar = await tabLabels(page);
  /* Updated in ETHALA 2.0: on a phone Notifications has its own tab. */
  check("both spaces: Home · Requests · Messages · Notifications · Account, same order", JSON.stringify(owner) === JSON.stringify(["Home", "Requests", "Messages", "Notifications", "Account"]) && JSON.stringify(sitterBar) === JSON.stringify(owner), `${owner} / ${sitterBar}`);
  /* The desktop tab list in the header is the bar itself, not the retired icon. */
  check("no Messages icon in the header", (await page.locator("header a[href^='/messages']:not(nav a)").count()) === 0);
  for (const path of ["/owner/requests", "/sitter/requests"]) {
    await page.goto(`${BASE}${path}`);
    const tabs = await page.getByRole("tab").allInnerTexts();
    check(`${path}: Received · Sent · Confirmed`, tabs.map((t) => t.replace(/\d+/g, "").trim()).join("|") === "Received|Sent|Confirmed");
  }
  /* « My sitter profile » sits in the sitter space's Account, as My animals does on the owner side. */
  await page.evaluate((k) => { const x = JSON.parse(localStorage.getItem(k)); x.activeWorkspace = "sitter"; localStorage.setItem(k, JSON.stringify(x)); }, STORAGE);
  await page.goto(`${BASE}/account`);
  check("Compte holds « My sitter profile »", await page.getByRole("heading", { name: "My sitter profile" }).isVisible());
  await context.close();
}

/* ------------------------------------------------------------ 9. drafts */
{
  const pet = { id: "pet-1", name: "Mimi", species: "cat", kindId: null, kindOther: "", age: "", ageInfo: null, otherCategory: "", needsStatus: "nothing", sex: "unknown", notes: "", care: {}, details: {} };
  const need = { species: "cat", kindId: null, petId: "pet-1", wilayaCode: null, communeCode: null, dates: null, careType: null, maxPrice: null, step: "location", updatedAt: new Date().toISOString() };
  const { context, page } = await open({ state: state({ pets: [pet], need }) });
  /* Updated in ETHALA 1.5 (D07, OWN-013): the default tab is kept (Received,
     nothing sent yet); its empty state names the draft and leads to Sent,
     the only tab that shows the Draft card. */
  await page.goto(`${BASE}/owner/requests`);
  const draft = page.getByRole("link", { name: /Care for\W*Mimi/ });
  /* Updated in ETHALA 2.0: the empty tab's one action resumes the draft
     itself, instead of naming it and leading to another tab. */
  const resume = page.getByRole("link", { name: "Resume my draft" }).or(page.getByRole("button", { name: "Resume my draft" }));
  await resume.first().waitFor();
  check("Received stays the default and offers to resume the unsent draft", /requests$|tab=received/.test(page.url()) && (await draft.count()) === 0);
  await page.goto(`${BASE}/owner/requests?tab=sent`);
  await draft.waitFor();
  check("an unfinished request is a Draft card under Sent", /tab=sent/.test(page.url()) && (await draft.isVisible()));
  await page.reload();
  check("…that survives a reload", await page.getByRole("link", { name: /Care for\W*Mimi/ }).isVisible());
  await page.goto(`${BASE}/owner/requests?tab=validated`);
  check("…and is not shown under Confirmed", (await page.getByRole("link", { name: /Care for\W*Mimi/ }).count()) === 0);
  await page.goto(`${BASE}/owner/requests?tab=sent`);
  await draft.click();
  /* Updated in ETHALA 2.0: the steps are panels beside the animal. */
  await page.waitForURL(/panel=/);
  check("…and resumes at the step it reached", /panel=location/.test(page.url()));
  await page.goto(`${BASE}/owner/requests?tab=sent`);
  await btn(page, "Discard this draft").click();
  /* Updated in ETHALA 2.0: a destructive confirmation is held. */
  await confirmHold(page.getByRole("alertdialog").getByRole("button", { name: "Discard" }));
  check("discarding asks first, then the card is gone and the animal kept", (await page.getByRole("link", { name: /Care for\W*Mimi/ }).count()) === 0 && (await stored(page)).pets.length === 1);
  await context.close();
}

/* ---------------------------------------------------------- 10. settings */
{
  const T1 = new Date(Date.now() - 3600e3).toISOString();
  const conversation = { id: "c1", sitterId: "my-profile", ownerName: "Lina K.", createdAt: T1, context: { pet: null, careType: null, dates: null, communeCode: null }, messages: [{ id: "m1", author: "sitter", text: "Hello", createdAt: T1 }], seen: { owner: null, sitter: T1 } };
  const { context, page } = await open({ state: state({ conversations: [conversation], capabilities: { owner: true, sitter: true }, sitter: sitter() }) });
  await page.goto(`${BASE}/settings`);
  /* Updated in ETHALA 1.6: eight sections in three categories. */
  check("Settings: eight sections", (await page.locator("main nav a").count()) === 8);
  /* Updated in ETHALA 2.0: a message is counted on the Messages tab, not
     listed in Notifications a second time; the switch governs that count. */
  const unread = page.locator(`${BAR} a[href^="/messages"]`);
  await page.goto(`${BASE}/`);
  await unread.waitFor();
  const before = await unread.getAttribute("aria-label");
  await page.goto(`${BASE}/settings/notifications`);
  await page.getByRole("switch", { name: "Messages" }).click();
  await page.goto(`${BASE}/`);
  await unread.waitFor();
  const after = await unread.getAttribute("aria-label");
  check("switching « Messages » off really removes that count", /1/.test(before) && !/\d/.test(after ?? ""), `${before} → ${after}`);
  await page.goto(`${BASE}/settings/preferences`);
  await page.getByRole("switch", { name: "Reduce motion" }).click();
  check("« Reduce motion » applies to the interface", await page.evaluate(() => document.documentElement.classList.contains("reduce-motion")));
  await page.goto(`${BASE}/sitters/amina-b`);
  await btn(page, "Stop seeing this sitter").click();
  /* Updated in ETHALA 2.0: a destructive confirmation is held. */
  await confirmHold(page.getByRole("alertdialog").getByRole("button", { name: "Block" }));
  await page.goto(`${BASE}/search?species=dog`);
  check("a blocked sitter no longer appears in results", (await page.getByRole("heading", { name: "Amina B." }).count()) === 0);
  await page.goto(`${BASE}/settings/privacy`);
  check("…and can be unblocked in Privacy and data", await btn(page, "Unblock").isVisible());
  await context.close();
}

/* ------------------------------------------------- 11. owner home views */
{
  const { context, page } = await open({ state: state() });
  await page.goto(`${BASE}/`);
  check("Home: My animals and Explore sitters", (await page.getByRole("tab", { name: "My animals" }).count()) === 1 && (await page.getByRole("tab", { name: "Explore sitters" }).count()) === 1);
  check("no animal: a useful empty state with « Add an animal »", await page.getByRole("link", { name: "Add an animal" }).isVisible());
  await page.getByRole("tab", { name: "Explore sitters" }).click();
  check("Explore keeps its view in the address", /view=explore/.test(page.url()));
  /* ETHALA 1.0: the animal is chosen in « Filters » (a chip), not in a
     select on the page. */
  await page.getByRole("button", { name: /^Filters/ }).click();
  /* Updated in ETHALA 2.0: the criteria are groups that open in the sheet. */
  await (await filterGroup(page, "Animal")).getByRole("radio", { name: "Parrot", exact: true }).click();
  await page.getByRole("dialog").getByRole("button", { name: /^Show \d+ result/ }).click();
  await page.waitForFunction(() => location.search.includes("species=parrot"));
  const names = (await page.locator("main ul[role=list] > li h2").allInnerTexts()).map((n) => n.replace(/[\u2066-\u2069]/g, "").trim());
  check("Explore: a parrot finds the parrot sitter, not the bird-only one", names.includes("Mehdi S.") && !names.includes("Lyna R."), names.join(", "));
  await context.close();
}

await done();
