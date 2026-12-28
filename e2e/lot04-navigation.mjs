/* Audit 1.3 LOT 04 — one account, two spaces, no dead tab.
   Updated for Nidz 1.6: four tabs per side (Home · Requests · Messages ·
   Account / Requests · My profile · Messages · Account), Compte at /account
   with Paramètres behind its gear, and the sitter bar from the first draft.
   Updated for Nidz 1.7 (§15): the SAME four tabs in both spaces — Home ·
   Requests · Messages · Account; the sitter's Home is the feed of published
   requests, and « My sitter profile » moved into Compte. */
import { ACCOUNT, BASE, check, clean, done, isoIn, open, publishedSitter, seedState, storedState } from "./lib.mjs";

const DEAD = "This screen is not part of the demonstration";
const barLinks = (page) => page.locator("nav.md\\:hidden a");
/* Updated in ETHALA 2.0: the phone's bar is drawn with symbols alone, so a
   tab's words are its accessible name (its count, when it has one, after a
   comma). */
const barNames = (page) => barLinks(page).evaluateAll((els) => els.map((el) => el.getAttribute("aria-label").split(",")[0]));

async function visitEach(page, links, tag) {
  const hrefs = await links.evaluateAll((els) => els.map((e) => e.getAttribute("href")));
  for (const href of hrefs) {
    await page.goto(`${BASE}${href}`);
    await page.waitForSelector("h1");
    const h1 = clean(await page.locator("h1").first().innerText());
    check(`${tag}: ${href} is a real screen`, h1 !== DEAD && !(await page.getByText(DEAD).count()), h1);
  }
  return hrefs;
}

const owner = seedState({
  account: ACCOUNT,
  capabilities: { owner: true, sitter: true },
  activeWorkspace: "owner",
  sitter: publishedSitter(),
  requestDraft: { sitterId: "amina-b", search: `care=boarding&from=${isoIn(3)}&to=${isoIn(5)}`, petHandoff: null, updatedAt: "2026-01-01T00:00:00Z" },
  pets: [{ id: "pet-rex", name: "Rex", age: "", sex: "unknown", notes: "", care: {}, species: "dog", details: { size: "medium" } }],
});

/* 1. Owner space at 390px. */
{
  const { page, context } = await open({ state: owner });
  await page.goto(`${BASE}/`);
  await page.waitForSelector("h1");
  const labels = await barNames(page);
  check("owner bar: Home · Requests · Messages · Notifications · Account", labels.join("|") === "Home|Requests|Messages|Notifications|Account", labels.join("|"));
  await visitEach(page, barLinks(page), "owner");
  check("owner bar fits 390px without horizontal scroll", await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));

  /* Switch to the sitter space from Compte, then back: nothing is lost. */
  await page.goto(`${BASE}/account`);
  check("Compte (tab root) shows no Back control", (await page.getByRole("button", { name: "Back" }).count()) === 0);
  await page.getByRole("button", { name: /Sitter space/ }).click();
  await page.waitForURL(/\/sitter\/feed/);
  const sitterLabels = await barNames(page);
  check("sitter bar: Home · Requests · Messages · Notifications · Account", sitterLabels.join("|") === "Home|Requests|Messages|Notifications|Account", sitterLabels.join("|"));
  await visitEach(page, barLinks(page), "sitter");
  await page.goto(`${BASE}/account`);
  await page.getByRole("button", { name: /Owner space/ }).click();
  await page.waitForURL((u) => u.pathname === "/");
  const st = await storedState(page);
  check("switching spaces kept the request draft", st.requestDraft?.sitterId === "amina-b");
  check("switching spaces kept the animals and the sitter profile", st.pets.length === 1 && st.sitter?.published === true);
  check("no page errors", page.errors.length === 0, page.errors.join(" | "));
  await context.close();
}

/* 2. Desktop: the same destinations in the header, no orphan settings icon. */
{
  const { page, context } = await open({ viewport: { width: 1280, height: 800 }, state: owner });
  await page.goto(`${BASE}/`);
  await page.waitForSelector("h1");
  const header = page.locator("header nav");
  const labels = (await header.locator("a").allInnerTexts()).map((s) => s.trim());
  /* Updated: Home is one of the tabs, as on a phone (one list for both bars). */
  check("desktop header: Home · Requests · Messages · Account", labels.join("|") === "Home|Requests|Messages|Account", labels.join("|"));
  check("desktop: the mobile bar is hidden", !(await page.locator("nav.md\\:hidden").isVisible()));
  await context.close();
}

/* 3. A sitter whose profile is not published: the sitter bar from the first
   draft (1.6). Nidz 1.7: « My sitter profile » is under Compte, so it has
   Back (it was a tab root in 1.6). */
{
  /* Updated in ETHALA 1.2: an unpublished profile is a DRAFT application
     (identity and area given), never an approved one waiting to be shown. */
  const draft = publishedSitter({}, { application: null });
  draft.published = false;
  draft.application = { status: "draft", general: { legalFirstName: "Lina", legalLastName: "Kaci", birthDate: "1990-04-02", phone: "", email: "" } };
  const { page, context } = await open({ state: seedState({ account: ACCOUNT, capabilities: { owner: true, sitter: true }, sitter: draft }) });
  await page.goto(`${BASE}/sitter/profile`);
  await page.waitForSelector("h1");
  check("unpublished profile: a screen under Compte, with Back", (await page.getByRole("button", { name: "Back" }).count()) === 1);
  const draftLabels = await barNames(page);
  check("unpublished profile: the sitter bar is there", draftLabels.join("|") === "Home|Requests|Messages|Notifications|Account", draftLabels.join("|"));
  check("unpublished profile: Account is the lit tab", (await page.locator('nav.md\\:hidden a[aria-label="Account"]').getAttribute("aria-current")) === "page");
  await context.close();
}

/* 4. Retired in Nidz 1.7: « Settings opened from a full-screen step (its
   gear) offers Back into that step » — §22 removed the gear from the
   journeys. Settings is reached from Compte's gear, and Back returns there. */
{
  const { page, context } = await open({ state: owner });
  await page.goto(`${BASE}/owner/request/amina-b?care=boarding&from=${isoIn(3)}&to=${isoIn(5)}`);
  await page.waitForSelector("h1");
  check("no settings gear on a request step", (await page.getByRole("link", { name: "Settings" }).count()) === 0);
  await page.goto(`${BASE}/account`);
  await page.getByRole("link", { name: "Settings" }).click();
  await page.waitForURL(/\/settings/);
  check("Settings from Compte shows Back", await page.getByRole("button", { name: "Back", exact: true }).isVisible());
  await page.getByRole("button", { name: "Back", exact: true }).click();
  await page.waitForURL(/\/account/);
  check("…and Back returns to Compte", true);
  await context.close();
}

/* 4b. Review findings: Account keeps the bar you were using; tabs open at the
   top; an unpublished sitter's Compte is not a dead end. */
{
  const { page, context } = await open({ state: owner });
  await page.goto(`${BASE}/account`);
  await page.evaluate(() => { const x = JSON.parse(localStorage.getItem("nidz.demo")); x.activeWorkspace = "sitter"; localStorage.setItem("nidz.demo", JSON.stringify(x)); });
  await page.goto(`${BASE}/sitter/feed`);
  await page.waitForSelector("h1");
  await page.locator('nav.md\\:hidden a[aria-label="Account"]').click();
  await page.waitForURL(/\/account/);
  const labels = await barNames(page);
  check("Account from the sitter bar keeps the sitter space", labels.join("|") === "Home|Requests|Messages|Notifications|Account" && (await page.getByRole("heading", { name: "My sitter profile" }).isVisible()), labels.join("|"));
  check("…and Compte names the sitter space as current", /Sitter space\s*The space you are using now/.test(clean(await page.locator("main").innerText())));

  await page.goto(`${BASE}/sitter/feed`);
  await page.waitForSelector("h1");
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await page.locator('nav.md\\:hidden a[aria-label="Account"]').click();
  await page.waitForURL(/\/account/);
  check("a tab opens its screen at the top", (await page.evaluate(() => window.scrollY)) === 0);
  await context.close();
}
{
  /* Updated in ETHALA 1.2: an unpublished profile is a DRAFT application
     (identity and area given), never an approved one waiting to be shown. */
  const draft = publishedSitter({}, { application: null });
  draft.published = false;
  draft.application = { status: "draft", general: { legalFirstName: "Lina", legalLastName: "Kaci", birthDate: "1990-04-02", phone: "", email: "" } };
  const { page, context } = await open({ state: seedState({ account: ACCOUNT, capabilities: { owner: true, sitter: true }, activeWorkspace: "sitter", sitter: draft }) });
  await page.goto(`${BASE}/account`);
  await page.waitForSelector("h1");
  check("unpublished sitter: Compte names the sitter space as current", /Sitter space\s*The space you are using now/.test(clean(await page.locator("main").innerText())));
  await page.getByRole("button", { name: /Owner space/ }).click();
  await page.waitForURL((u) => u.pathname === "/");
  await page.goto(`${BASE}/account`);
  await page.getByRole("button", { name: /continue it/ }).click();
  /* Updated: a change of space always lands on its Accueil, which offers to
     resume the profile (`workspaceAccueil`). */
  await page.waitForURL(/\/sitter\/feed$/);
  /* Updated 2026-12-28: waited for. Read as the address changed, it was found
     or not depending on how far the screen's code had come. */
  check("…and from the owner side, its card opens the space, where the profile resumes",
    await page.locator('main a[href="/sitter/profile"]').first().waitFor({ timeout: 5000 }).then(() => true, () => false));
  await context.close();
}

/* 5. Arabic, 320px. */
{
  const { page, context } = await open({ lang: "ar", viewport: { width: 320, height: 640 }, state: owner });
  await page.goto(`${BASE}/`);
  await page.waitForSelector("h1");
  const labels = await barNames(page);
  /* Updated: the notifications have their own tab, five in all. */
  check("AR 320: five labelled tabs", labels.length === 5 && labels.every((l) => l.trim().length > 0), labels.join("|"));
  check("AR 320: no horizontal scroll", await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
  const smallest = await barLinks(page).evaluateAll((els) => Math.min(...els.map((e) => Math.min(e.getBoundingClientRect().width, e.getBoundingClientRect().height))));
  check("AR 320: every tab is at least 44px", smallest >= 44, `${Math.round(smallest)}px`);
  await context.close();
}

await done();
