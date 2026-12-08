/* Audit 1.3 LOT 05 — the sitter's profile dashboard, honestly counted; no
   publication without the essentials; preview = public profile; edit after
   publication; Back never re-opens a saved form.
   ETHALA 1.0: a sitter states categories only; breeds stay on the owner's
   animal sheet.

   Updated in ETHALA 1.2 (brief §2): a sitter no longer publishes. The
   dashboard is the APPLICATION's: three numbered groups (general
   information, profile and services, quiz and identity) and an optional
   one; an administrator approves before anyone can find the profile.
   Retired in ETHALA 1.2, with their reason:
   - « two groups: 'To publish' and 'Add more to your profile' », « publish
     group counts only its own sections (2 of 4) », « enrich group is counted
     separately and called optional », « all essentials answered (5 of 5) »,
     « FR: 'Pour publier' and 'Enrichir mon profil' » — the publication
     groups are gone; the application's groups are checked instead.
   - « cannot reach publication without the essentials » (preview redirect),
     « Publish my profile », « published locally » — no self-publication
     exists; the preview is reachable at every stage and publishes nothing.
   Kept: Back never reopens a saved form; boarding makes the home required;
   categories only; preview never says verified; edits after approval reach
   the public page; a profile that lost an essential is neither served nor
   requestable; the preview's outline. */
import { ACCOUNT, BASE, check, clean, done, open, publishedSitter, seedState, storedState } from "./lib.mjs";

const text = async (page) => clean(await page.locator("main").innerText());
const draft = publishedSitter(
  { services: [], rates: {}, acceptedSpecies: [], acceptedKinds: {}, housing: { type: null, outdoor: null, residentPets: [], canSeparateAnimals: "unknown", conditions: null } },
  { application: null },
);
draft.published = false;
const state = seedState({ account: ACCOUNT, capabilities: { owner: true, sitter: true }, sitter: draft });

{
  const { page, context } = await open({ state });
  await page.goto(`${BASE}/sitter/profile`);
  let t = await text(page);
  check(
    "three numbered groups and an optional one",
    t.includes("1. General information") && t.includes("2. Profile and services") && t.includes("3. Quiz and identity") && t.includes("Optional"),
  );
  check("each group is counted on its own", /1\. General information\s*\d+ of 4/.test(t) && /3\. Quiz and identity\s*0 of 2/.test(t), t.match(/\d+ of \d+/g)?.join(","));
  check("what is left is said as a number, without « (s) »", /Still to complete before sending: \d+\./.test(t) && !/\(s\)/.test(t));
  check("no send action while requirements are missing", (await page.getByRole("link", { name: "Review and send" }).count()) === 0);
  check("the review is announced as simulated, with no guaranteed time", /review is simulated/i.test(t) && /no timeframe is guaranteed/i.test(t));

  /* The preview publishes nothing and says so. */
  await page.goto(`${BASE}/sitter/preview`);
  const preview0 = await text(page);
  check("the preview is reachable before approval and says it is not public", /not public/i.test(preview0));
  check("the preview offers no publication", (await page.getByRole("button", { name: /Publish/i }).count()) === 0);

  /* Services: boarding makes the home required. Back never reopens the form. */
  await page.goto(`${BASE}/sitter/profile`);
  await page.getByRole("link", { name: /Services and rates/ }).first().click();
  await page.waitForURL(/\/services/);
  await page.getByRole("checkbox", { name: "Boarding at the sitter's home" }).click();
  await page.getByLabel("Boarding at the sitter's home").fill("450");
  await page.getByRole("button", { name: "Save" }).click();
  await page.waitForTimeout(300);
  t = await text(page);
  check("a rate under the minimum is refused with the limit, and the page stays", page.url().includes("/services") && /below the minimum \(DZD\s500\)/.test(t), page.url());
  check("…and the typed value is kept, never clamped", (await page.getByLabel("Boarding at the sitter's home").inputValue()) === "450");
  await page.getByLabel("Boarding at the sitter's home").fill("900");
  await page.getByRole("button", { name: "Save" }).click();
  await page.waitForURL(/\/sitter\/profile$/);
  t = await text(page);
  check("boarding adds the home to the profile group", /Home\s*— to do\s*Required for boarding/.test(t));
  await page.goBack();
  await page.waitForTimeout(300);
  check("Back from the dashboard does not reopen the saved form", !page.url().includes("/services"), page.url());

  /* Animals: categories only. (Retired in ETHALA 1.0: « certain breeds
     only needs the breeds » — the brief removes breed selection from the
     sitter side; precision goes into the stated limits. Retired in Nidz 1.7:
     « a dog without sizes is refused ».) */
  await page.goto(`${BASE}/sitter/profile`);
  await page.getByRole("link", { name: /Animals accepted/ }).first().click();
  await page.getByRole("checkbox", { name: "Dogs", exact: true }).click();
  check("ticking dogs asks no breed question (categories only)", (await page.getByRole("radio", { name: /All breeds|Certain breeds/ }).count()) === 0);
  await page.getByRole("button", { name: "Save" }).click();
  await page.waitForURL(/\/sitter\/profile$/);

  await page.goto(`${BASE}/sitter/preview`);
  const preview = await text(page);
  /* ETHALA 1.0: the profile lists accepted animals by category name (« Dog »). */
  check("preview shows the declared facts", preview.includes("Lina K.") && /\bDogs?\b/.test(preview) && !/Sloughi/.test(preview) && /per night/.test(preview), preview.slice(0, 300));
  check("preview never calls the profile verified", !/\bverified (profile|sitter)\b|profil vérifié/i.test(preview));
  const st = await storedState(page);
  check("nothing was published", st.sitter.published === false && st.sitter.application.status === "draft");
  check("no page errors", page.errors.length === 0, page.errors.join(" | "));
  await context.close();
}

/* After approval: an edit to the presentation reaches the public page
   (presentation text is a routine change, not a new review). */
{
  const { page, context } = await open({ state: seedState({ account: ACCOUNT, capabilities: { owner: true, sitter: true }, sitter: publishedSitter() }) });
  await page.goto(`${BASE}/sitter/profile/about`);
  await page.getByLabel("In one sentence").fill("Grand jardin, chiens bienvenus.");
  await page.getByRole("button", { name: "Save" }).click();
  await page.waitForURL(/\/sitter\/profile$/);
  await page.goto(`${BASE}/sitters/sitter-local`);
  check("edit after approval reaches the public profile", (await text(page)).includes("Grand jardin, chiens bienvenus."));
  await context.close();
}

/* Review findings: an approved profile that lost an essential is not
   reachable by link or requestable; the preview's outline never jumps up;
   « Back to my application » returns to the dashboard. */
{
  const lost = publishedSitter({ services: ["boarding"], rates: { boarding: 900 }, acceptedSpecies: ["dog"], acceptedKinds: {}, housing: { type: null, outdoor: null, residentPets: [], canSeparateAnimals: "unknown", conditions: null } });
  const { page, context } = await open({ state: seedState({ account: ACCOUNT, capabilities: { owner: true, sitter: true }, sitter: lost }) });
  await page.goto(`${BASE}/sitters/sitter-local`);
  check("lost essential: public profile is not served", (await text(page)).includes("This profile does not exist"));
  await page.goto(`${BASE}/owner/request/sitter-local`);
  await page.waitForURL(/\/search/);
  check("lost essential: no request flow", page.url().includes("/search"));
  await page.goto(`${BASE}/settings`);
  check("lost essential: no test request offered", (await page.getByText("Test tools for this demonstration").count()) === 0);
  await context.close();
}
{
  const { page, context } = await open({ state: seedState({ account: ACCOUNT, capabilities: { owner: true, sitter: true }, sitter: { ...publishedSitter(), published: false } }) });
  await page.goto(`${BASE}/sitter/preview`);
  const levels = await page.locator("main h1, main h2, main h3, main h4").evaluateAll((els) => els.map((e) => Number(e.tagName[1])));
  const jumpsUp = levels.slice(levels.indexOf(2) + 1).some((l) => l <= 2);
  check("preview outline: nothing climbs back to h2 after the name", !jumpsUp, levels.join(","));
  await page.getByRole("button", { name: "Back to my application" }).click();
  await page.waitForURL(/\/sitter\/profile$/);
  check("« Back to my application » returns to the dashboard", true);
  await context.close();
}

/* French: the group names. */
{
  const { page, context } = await open({ lang: "fr", state });
  await page.goto(`${BASE}/sitter/profile`);
  const t = await text(page);
  check("FR: the three groups", /1\. /.test(t) && /2\. /.test(t) && /3\. /.test(t) && t.includes("Facultatif"), t.slice(0, 200));
  await context.close();
}

await done();
