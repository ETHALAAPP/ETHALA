/* Nidz 1.6 — the navigation refactoring.
   Guards the five defects of the 1.5 navigation audit (NAV-01…05) and the
   approved structure: four tabs per side, search under Accueil, animals and
   Paramètres under Compte, Messages as a tab with notifications inside.
   Updated for Nidz 1.7 (§15–§22): the SAME four tabs in both spaces
   (Accueil · Demandes · Messages · Compte); the owner's Accueil is « Mes
   animaux » / « Explorer les pet-sitters »; « Mon profil pet-sitter » moved
   into Compte; the space switch lives in Compte only. NAV-01…05 keep their
   guards. */
import { ACCOUNT, BASE, check, clean, done, isoIn, open, pickCombobox, publishedSitter, seedState, storedState, placeWay } from "./lib.mjs";

const pet = { id: "pet-rex", name: "Rex", age: "3 ans", sex: "unknown", notes: "", species: "dog", details: { size: "medium" } };
const request = (over = {}) => ({
  id: "req-1",
  createdAt: "2026-11-20T10:00:00.000Z",
  sitterId: "sitter-local",
  pet,
  careType: "boarding",
  dates: { start: isoIn(5), end: isoIn(7) },
  communeCode: "hydra",
  ownerName: "Lina K.",
  displayedRate: { amount: 900, careType: "boarding" },
  status: "pending",
  respondedAt: null,
  ...over,
});
/* Updated in ETHALA 1.2: a draft is a DRAFT APPLICATION (legal identity and
   area given), never an approved profile left unpublished. */
const draftSitter = () => ({
  ...publishedSitter({}, { application: null }),
  published: false,
  application: { status: "draft", general: { legalFirstName: "Lina", legalLastName: "Kaci", birthDate: "1990-04-02", phone: "", email: "" } },
});
/* The phone bar (the desktop header carries the same list, hidden below md). */
const BAR = "nav.md\\:hidden";
/* Updated in ETHALA 2.0: the phone's bar shows its icons alone — what each is
   called is its accessible name (« Messages, 1 conversation non lue ») — and
   Notifications is a tab of it. */
const nameOf = (links) => links.map((a) => (a.getAttribute("aria-label") ?? a.textContent).split(/[,،]/)[0].trim());
const tabs = async (page) => (await page.locator(`${BAR} li a`).evaluateAll(nameOf)).map(clean);
const current = async (page) => {
  await page.locator(`${BAR} [aria-current='page']`).first().waitFor().catch(() => {});
  return clean((await page.locator(`${BAR} [aria-current='page']`).evaluateAll(nameOf))[0] ?? "");
};
const FIVE = JSON.stringify(["Accueil", "Demandes", "Messages", "Notifications", "Compte"]);

/* ------------------------------------------------ 1. the approved bars */
{
  const state = seedState({ account: ACCOUNT, capabilities: { owner: true, sitter: false }, pets: [{ ...pet, care: {} }] });
  const { page, context } = await open({ lang: "fr", state });
  await page.goto(`${BASE}/`);
  check("owner bar: Accueil · Demandes · Messages · Notifications · Compte", JSON.stringify(await tabs(page)) === FIVE);
  check(
    "Messages is a tab, not a header icon: one visible way to it",
    (await page.locator("a[href='/messages']:visible").count()) === 1 && (await page.locator(`${BAR} a[href='/messages']`).count()) === 1,
  );
  /* Retired in Nidz 1.7: « Accueil leads with the search » and « Voir tous
     les pet-sitters ». Accueil is now Mes animaux / Explorer (§16). */
  check("Accueil: « Mes animaux » and « Explorer les pet-sitters »", (await page.getByRole("tab", { name: "Mes animaux" }).count()) === 1 && (await page.getByRole("tab", { name: "Explorer les pet-sitters" }).count()) === 1);
  await page.getByRole("tab", { name: "Explorer les pet-sitters" }).click();
  await page.waitForURL(/view=explore/);
  check("free browsing: the example sitters, no brief needed", (await page.locator("main ul[role=list] > li").count()) > 0);
  /* Retired in ETHALA 1.0: « Recherche détaillée » → /search and « results
     have a Back to the same Explore view ». The explorer now carries the
     filters itself (« Filtres », §5.1), so there is no second search screen
     to go to from it; /search is reached from the need flow. The tab rule
     still holds there. */
  check("Explorer: « Filtres » replaces « Recherche détaillée »", (await page.getByRole("link", { name: "Recherche détaillée" }).count()) === 0 && (await page.getByRole("button", { name: /^Filtres/ }).count()) === 1);
  await page.goto(`${BASE}/search?species=dog`);
  check("results sit under Accueil (tab stays current)", (await current(page)) === "Accueil");
  await page.goto(`${BASE}/`);

  await page.getByRole("link", { name: "Compte" }).click();
  await page.waitForURL(/\/account$/);
  check("Compte: the person first", (await page.locator("main").innerText()).includes("Lina Kaci"));
  check("Compte: no duplicate Mes animaux link", (await page.getByRole("link", { name: /Mes animaux/ }).count()) === 0);
  await page.getByRole("link", { name: "Accueil", exact: true }).click();
  await page.waitForURL((u) => u.pathname === "/");
  await page.getByRole("tab", { name: "Mes animaux" }).click();
  check("Mes animaux is the owner's Accueil", (await current(page)) === "Accueil" && (await page.getByRole("tab", { name: "Mes animaux" }).getAttribute("aria-selected")) === "true");
  await page.getByRole("link", { name: "Compte" }).click();
  await page.getByRole("link", { name: "Paramètres" }).click();
  await page.waitForURL(/\/settings$/);
  const settings = clean(await page.locator("main").innerText());
  /* Updated in ETHALA 1.6: Paramètres is grouped in three categories; security
     and privacy are two sections. */
  check("Paramètres: categories, security, privacy and account management among them", settings.toLowerCase().includes("compte et confidentialité") && settings.includes("Sécurité du compte") && settings.includes("Confidentialité et données") && settings.includes("Langue et accessibilité") && settings.includes("Gestion du compte"));
  check("Paramètres sits under Compte", (await current(page)) === "Compte");
  await page.getByRole("button", { name: "Retour", exact: true }).click();
  await page.waitForURL(/\/account$/);
  check("Back from Paramètres returns to Compte", page.url().endsWith("/account"));

  /* Editing the account from Compte comes back to Compte. */
  await page.getByRole("link", { name: /Informations personnelles/ }).click();
  await page.waitForURL(/\/owner\/account/);
  /* Updated: a place given by hand needs its commune. */
  await placeWay(page, "administrative");
  await pickCombobox(page, "Commune", "Hydra");
  await page.getByRole("button", { name: /Enregistrer|Continuer|Créer/ }).last().click();
  await page.waitForURL(/\/account$/);
  check("the account form returns to Compte once saved", page.url().endsWith("/account"));
  check("no errors", page.errors.length === 0, page.errors.join(" | "));
  await context.close();
}

/* Deep links into Help land back on Compte, not on the old settings. */
{
  const { page, context } = await open({ lang: "fr", state: seedState({ account: ACCOUNT, capabilities: { owner: true, sitter: false } }) });
  await page.goto(`${BASE}/help`);
  await page.getByRole("button", { name: "Retour" }).click();
  await page.waitForURL(/\/account$/);
  check("Help deep link: Back goes to Compte", page.url().endsWith("/account"));
  await context.close();
}
{
  /* Retired in Nidz 1.7: « browsing without an account is a normal state in
     Compte ». Without a session, Compte opens the welcome screen (§2). */
  const { page, context } = await open({ lang: "fr", state: seedState({}) });
  await page.goto(`${BASE}/account`);
  await page.waitForURL(/\/welcome/);
  check("no account: Compte opens the welcome screen", page.url().endsWith("/welcome"));
  await page.goto(`${BASE}/help`);
  check("…while Help stays readable", (await page.locator("h1").count()) === 1 && page.url().endsWith("/help"));
  await context.close();
}

/* -------------------------------------- 2. NAV-01: one way back to a draft */
{
  const state = seedState({ account: ACCOUNT, capabilities: { owner: true, sitter: true }, activeWorkspace: "owner", sitter: draftSitter() });
  const { page, context } = await open({ lang: "fr", state });
  /* Retired in Nidz 1.7: the switch on the owner's Accueil — the space
     switch lives in Compte (§22). */
  await page.goto(`${BASE}/account`);
  await page.getByRole("button", { name: /Espace pet-sitter/ }).click();
  /* Updated in the workspace-switch transition: a change of space always
     lands on the destination's Accueil, a draft profile included (it was the
     profile to resume, NAV-01). The draft stays reachable from Compte. */
  await page.waitForURL(/\/sitter\/feed/);
  check("the switch lands on the sitter's Accueil, even with a draft", (await current(page)) === "Accueil" && (await tabs(page)).length === 5);
  await page.goto(`${BASE}/sitter/profile`);
  check("the draft has the sitter bar; the profile sits under Compte", (await current(page)) === "Compte" && (await tabs(page)).length === 5);
  /* Updated in ETHALA 1.3: the stage card titles a draft « Votre candidature »
     and continues it, instead of the 1.2 status line. */
  check("…and says the application is in preparation", (await page.locator("main").innerText()).includes("Votre candidature") && (await page.getByRole("link", { name: "Continuer ma candidature" }).count()) === 1);
  /* Retired: « the logo leads to Accueil » — the wordmark is no longer a
     link; Accueil is the tab beside it. */
  /* §17: the sitter's Accueil (the feed) offers to finish the profile. */
  await page.getByRole("link", { name: "Accueil", exact: true }).click();
  await page.waitForURL(/\/sitter\/feed/);
  check("the feed offers to resume the unfinished profile", (await page.getByRole("link", { name: "Voir ma candidature" }).count()) >= 1);
  await page.getByRole("link", { name: "Demandes" }).click();
  await page.waitForURL(/\/sitter\/requests/);
  check("the inbox says the profile is not visible yet", (await page.locator("main").innerText()).includes("pas encore visible"));
  await page.getByRole("link", { name: "Continuer ma candidature" }).click();
  await page.waitForURL(/\/sitter\//);
  check("NAV-01 the inbox resumes the profile, never the sign-up start", page.url().endsWith("/sitter/profile"));
  await page.goto(`${BASE}/account`);
  await page.getByRole("button", { name: /Espace propriétaire/ }).click();
  await page.waitForURL(`${BASE}/`);
  await page.goto(`${BASE}/account`);
  await page.getByRole("button", { name: /Espace pet-sitter/ }).click();
  /* Updated in the workspace-switch transition: always the Accueil. */
  await page.waitForURL(/\/sitter\/feed/);
  check("Compte's switch lands on the sitter's Accueil again", page.url().endsWith("/sitter/feed"));
  await page.goto(`${BASE}/sitter/start`);
  check("the introduction offers to continue, not to start over", await page.getByRole("button", { name: "Continuer ma candidature" }).isVisible());
  await context.close();
}

/* Updated in ETHALA 1.2: an owner account becoming a sitter starts the
   application on its LEGAL identity — private, and never taken from the
   account's display name. Retired: « owner account → straight to the area
   step » (/sitter/join is gone). */
{
  const state = seedState({ account: ACCOUNT, capabilities: { owner: true, sitter: false } });
  const { page, context } = await open({ lang: "fr", state });
  await page.goto(`${BASE}/sitter/start`);
  await page.getByRole("button", { name: /Commencer|Créer/ }).click();
  await page.waitForURL(/\/sitter\/apply\//);
  check("owner account → the sitter assessment", page.url().endsWith("/sitter/apply/quiz"));
  await context.close();
}

/* ------------------------------ 3. NAV-02: "published" only while visible */
{
  const hidden = publishedSitter({ services: [], rates: {} });
  const state = seedState({ account: ACCOUNT, capabilities: { owner: true, sitter: true }, activeWorkspace: "sitter", sitter: hidden });
  const { page, context } = await open({ lang: "fr", state });
  await page.goto(`${BASE}/sitter/published`);
  const text = clean(await page.locator("main").innerText());
  /* Updated in ETHALA 2.0: the confirmation is the profile's own page, whose
     heading says whether owners can find it. */
  check("NAV-02 a hidden profile is not announced as published", !text.includes("Profil actif") && text.includes("Profil non visible"));
  check("NAV-02 no link to a public page owners cannot open", (await page.locator("a[href^='/sitters/']").count()) === 0);
  check("NAV-02 the missing essential is a link", (await page.getByRole("link", { name: /Services et tarifs/ }).count()) >= 1);
  check("NAV-02 the old confirmation address leads to the dashboard", new URL(page.url()).pathname === "/sitter/profile");
  /* Updated in ETHALA 1.2: the application dashboard states it. */
  check("the dashboard says not visible, and why", text.includes("ne peuvent pas le trouver") && text.includes("information essentielle manque"));
  await page.goto(`${BASE}/sitter/requests`);
  check("the inbox says it no longer appears, with no public link", /n.apparaît pas/.test(await page.locator("main").innerText()) && (await page.locator("main a[href^='/sitters/']").count()) === 0);
  await page.goto(`${BASE}/account`);
  check("Compte offers no public profile while hidden", (await page.getByRole("link", { name: /Mon profil public/ }).count()) === 0);
  await context.close();
}
{
  const state = seedState({ account: ACCOUNT, capabilities: { owner: true, sitter: true }, activeWorkspace: "sitter", sitter: publishedSitter() });
  const { page, context } = await open({ lang: "fr", state });
  await page.goto(`${BASE}/sitter/published`);
  check("a listed profile is confirmed as published", /Profil actif[\s\S]*Visible par les propriétaires/.test(await page.locator("main").innerText()));
  await page.goto(`${BASE}/account`);
  check("Compte links the public profile while listed", (await page.getByRole("link", { name: /Mon profil public/ }).count()) === 1);
  await context.close();
}

/* --------------------------- 4. NAV-03: the Messages view survives a detour */
{
  const at = (d) => `2026-11-2${d}T10:00:00.000Z`;
  const conversation = {
    id: "conv-1",
    sitterId: "sitter-local",
    ownerName: "Lina K.",
    createdAt: at(1),
    context: { pet: null, careType: null, dates: null, communeCode: null },
    messages: [
      { id: "m1", author: "owner", text: "Bonjour", createdAt: at(1) },
      { id: "m2", author: "sitter", text: "Bonjour, avec plaisir.", createdAt: at(2) },
    ],
    seen: { owner: at(1), sitter: at(2) },
  };
  const state = seedState({
    account: ACCOUNT,
    capabilities: { owner: true, sitter: true },
    activeWorkspace: "owner",
    sitter: publishedSitter(),
    conversations: [conversation],
  });
  const { page, context } = await open({ lang: "fr", state });
  await page.goto(`${BASE}/`);
  check("Messages tab carries the unread count in words", (await page.getByRole("link", { name: /Messages, 1 conversation non lue/ }).count()) === 1);
  await page.getByRole("link", { name: /Messages, 1 conversation non lue/ }).click();
  await page.waitForURL(/\/messages$/);
  /* Updated in ETHALA 2.0: Notifications is a screen of its own (a tab of the
     phone's bar), and an unread conversation is counted by Messages alone. The
     old address still leads there; a conversation goes back to its list. */
  await page.getByRole("link", { name: /Lina K\./ }).first().click();
  await page.waitForURL(/\/messages\/conv-1/);
  await page.getByRole("button", { name: /Retour/ }).click();
  await page.waitForURL(/\/messages$/);
  check("NAV-03 Back returns to the conversations", await page.getByRole("link", { name: /Lina K\./ }).first().isVisible());
  await page.getByRole("link", { name: /Lina K\./ }).first().click();
  await page.waitForURL(/\/messages\/conv-1/);
  await page.goBack();
  await page.waitForURL(/\/messages$/);
  check("NAV-03 browser Back returns to Conversations", (await current(page)) === "Messages");
  await page.goto(`${BASE}/messages?tab=notifications`);
  await page.waitForURL(/\/notifications$/);
  check("NAV-03 the old Notifications address leads to the screen", (await current(page)) === "Notifications");
  check("no errors", page.errors.length === 0, page.errors.join(" | "));
  await context.close();
}

/* ------------------------------- 5. NAV-04: one address per confirmation */
{
  const state = seedState({
    account: ACCOUNT,
    capabilities: { owner: true, sitter: false },
    pets: [{ ...pet, care: {} }],
    requests: [request({ sitterId: "karim-b" })],
  });
  const { page, context } = await open({ lang: "fr", state });
  await page.goto(`${BASE}/owner/request/amina-b/sent?id=req-1`);
  /* Updated in ETHALA 2.0: the old confirmation address opens the request
     itself, which can only name its own sitter. */
  await page.waitForURL(/\/owner\/requests\/req-1/);
  check("NAV-04 a contradictory path is replaced by the request's own screen", new URL(page.url()).pathname === "/owner/requests/req-1");
  check("NAV-04 the screen names that sitter", clean(await page.locator("main").innerText()).includes("Karim"));
  /* Updated in ETHALA 2.0: it is said, with a way back, instead of a silent
     change of screen; and no address of an item that is not here breaks. */
  for (const path of ["/owner/request/karim-b/sent?id=nope", "/owner/requests/nope", "/owner/requests?open=request%3Anope"]) {
    await page.goto(`${BASE}${path}`);
    await page.getByText("Cette demande n'existe pas").first().waitFor();
    check(`NAV-04 an unknown request says so and leads back (${path})`, (await page.getByRole("link", { name: /demandes|Retour/i }).count()) + (await page.getByRole("button", { name: /Retour/ }).count()) > 0);
  }
  for (const path of ["/owner/posts/nope", "/sitter/posts/nope"]) {
    await page.goto(`${BASE}${path}`);
    await page.locator("main").waitFor();
    check(`NAV-04 an unknown published request does not break (${path})`, !(await page.locator("body").innerText()).includes("Something went wrong"));
  }
  await context.close();
}

/* ---------------------- 6. NAV-05: no false conflict on a direct join link */
{
  const state = seedState({ account: ACCOUNT, capabilities: { owner: true, sitter: false } });
  const { page, context } = await open({ lang: "fr", state });
  await page.goto(`${BASE}/sitter/join/location`);
  await page.waitForURL(/\/sitter\/start$/);
  check("NAV-05 no profile: the area step opens the introduction instead", page.url().endsWith("/sitter/start"));
  check("NAV-05 no conflict message", !(await page.locator("body").innerText()).toLowerCase().includes("conflit"));
  const st = await storedState(page);
  check("nothing was written on the way", !st?.sitter);
  await context.close();
}

/* ------------------------------------------------------- 7. tab badges */
{
  const asked = request({ sitterId: "amina-b", thread: [{ id: "q1", author: "sitter", text: "Il mange quoi ?", createdAt: "2026-11-21T10:00:00.000Z" }] });
  const state = seedState({ account: ACCOUNT, capabilities: { owner: true, sitter: false }, pets: [{ ...pet, care: {} }], requests: [asked] });
  const { page, context } = await open({ lang: "fr", state });
  await page.goto(`${BASE}/`);
  check("owner Demandes: a question waiting, in words", (await page.getByRole("link", { name: "Demandes, 1 question attend votre réponse" }).count()) === 1);
  await context.close();
}
{
  const state = seedState({ account: ACCOUNT, capabilities: { owner: true, sitter: true }, activeWorkspace: "sitter", sitter: publishedSitter(), requests: [request()] });
  const { page, context } = await open({ lang: "fr", state });
  await page.goto(`${BASE}/sitter/profile`);
  { const t = await tabs(page); check("sitter bar: the same five", JSON.stringify(t) === FIVE, t.join("|")); }
  check("sitter Demandes: a request to decide, in words", (await page.getByRole("link", { name: "Demandes, 1 demande attend votre décision" }).count()) === 1);
  await context.close();
}

/* ---------------------------------------- 8. Arabic: same places, mirrored */
{
  const state = seedState({ account: ACCOUNT, capabilities: { owner: true, sitter: false } });
  const { page, context } = await open({ lang: "ar", viewport: { width: 320, height: 720 }, state });
  await page.goto(`${BASE}/account`);
  check("ar: document is RTL", (await page.evaluate(() => document.documentElement.dir)) === "rtl");
  const box = await page.getByRole("link", { name: "الإعدادات" }).boundingBox();
  check("ar: the gear sits at the inline end (left)", box && box.x < 160);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  check("ar 320px: no horizontal scroll on Compte", overflow <= 0, `overflow ${overflow}px`);
  check("ar: five tabs", (await tabs(page)).length === 5);
  await context.close();
}

await done();
