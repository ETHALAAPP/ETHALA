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
   requestable; the preview's outline.

   Updated in ETHALA 1.3 (admission simplification):
   - « three numbered groups and an optional one », « each group is counted
     on its own », « FR: the three groups » — the hub is a stage card with a
     five-step meter and a disclosed step list; the checks read those.
   - The rate refusal moved to the approved block: before approval the
     services screen asks for the services only (rates come after it).
   - Multi-screen steps disclose their screens: the test opens a step
     before following one of its links. */
import { ACCOUNT, BASE, check, clean, done, open, publishedSitter, seedState, storedState } from "./lib.mjs";

const text = async (page) => clean(await page.locator("main").innerText());
/* Updated in ETHALA 2.0: a section, a step or the preview opens in a panel
   over the hub (`SidePanel`), so what it says is read there. */
const panel = (page) => page.locator("[data-side-panel]");
const panelText = async (page) => {
  await panel(page).waitFor();
  return clean(await panel(page).innerText());
};
/** The hub, with nothing open over it any more. */
const hub = async (page) => {
  await page.waitForURL(/\/sitter\/profile$/);
  await panel(page).waitFor({ state: "detached" });
};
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
    "the two application steps are named",
    ["Assessment", "Identity"].every((s) => t.includes(s)) && !t.includes("Experience and services"),
  );
  check("the meter says what is done and what is next, in words", /Steps complete: \d\/2 · Next: /.test(t), t.match(/Steps complete[^\n]*/)?.[0]);
  check("no « (s) » anywhere", !/\(s\)/.test(t));
  check("one primary action: continue the application", (await page.getByRole("link", { name: "Continue my application" }).count()) === 1);
  check("no send action while requirements are missing", (await page.getByRole("link", { name: "Review and send" }).count()) === 0);
check("application omits the simulation banner", !/review is simulated/i.test(t));

  /* The preview publishes nothing and says so. */
  await page.goto(`${BASE}/sitter/preview`);
  const preview0 = await panelText(page);
  check("the preview is reachable before approval and says it is not public", /not public/i.test(preview0));
  check("the preview offers no publication", (await page.getByRole("button", { name: /Publish/i }).count()) === 0);

  /* A pending application opens the profile steps. The fixtures here only
     set the status, the application submission itself is covered in lot21. */
  await page.evaluate(() => {
    const state = JSON.parse(localStorage.getItem("nidz.demo"));
    state.sitter.application = { status: "submitted" };
    localStorage.setItem("nidz.demo", JSON.stringify(state));
  });
  await page.goto(`${BASE}/sitter/profile`);
  /* Updated in ETHALA 1.5: the hub's steps list their screens on a rail,
     always visible — there is no fold to open first. */
  await page.getByRole("link", { name: /Services and rates/ }).first().click();
  await page.waitForURL(/\/services/);
  t = await text(page);
  await page.getByRole("checkbox", { name: "Boarding at the sitter's home" }).click();
  check("the sitter can set rates while the application is pending", (await page.getByRole("spinbutton").count()) === 1);
  await page.getByRole("spinbutton").fill("900");
  await page.getByRole("radio", { name: "Yes", exact: true }).click();
  await page.getByRole("button", { name: "Save" }).click();
  await hub(page);
  t = await text(page);
  check("boarding adds the home to the care step", (await page.getByRole("link", { name: "Home — to do" }).count()) === 1, t.match(/Care and safety[\s\S]{0,200}/)?.[0]);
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
  const preview = await panelText(page);
  /* ETHALA 1.0: the profile lists accepted animals by category name (« Dog »). */
  /* Updated in ETHALA 1.3: no price before approval, so the preview shows none
     (« per night » was dropped from this check). */
  check("preview shows the declared facts", preview.includes("Lina K.") && /\bDogs?\b/.test(preview) && !/Sloughi/.test(preview), preview.slice(0, 300));
  check("preview never calls the profile verified", !/\bverified (profile|sitter)\b|profil vérifié/i.test(preview));
  const st = await storedState(page);
  check("nothing was published", st.sitter.published === false && st.sitter.application.status === "submitted");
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

  /* Rates are set after approval (moved here in ETHALA 1.3). */
  await page.goto(`${BASE}/sitter/profile/services`);
  await page.getByRole("radio", { name: "No", exact: true }).click();
  await page.getByLabel("Boarding at the sitter's home").last().fill("450");
  await page.getByRole("button", { name: "Save" }).click();
  await page.getByText(/below the minimum/).first().waitFor({ timeout: 5000 }).catch(() => {});
  const t = await panelText(page);
  check("a rate under the minimum is refused with the limit, and the page stays", page.url().includes("/services") && /below the minimum \(DZD\s500\)/.test(t), page.url());
  check("…and the typed value is kept, never clamped", (await page.getByLabel("Boarding at the sitter's home").last().inputValue()) === "450");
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
  /* Updated in ETHALA 2.0: a request is prepared on the sitter's profile, and
     there is no profile here to prepare it on. */
  await page.waitForURL(/\/sitters\/sitter-local/);
  check("lost essential: no request flow", (await text(page)).includes("This profile does not exist") && (await page.locator("[data-booking]").count()) === 0);
  await page.goto(`${BASE}/settings`);
  check("lost essential: no test request offered", (await page.getByText("Test tools for this demonstration").count()) === 0);
  await context.close();
}
{
  const { page, context } = await open({ state: seedState({ account: ACCOUNT, capabilities: { owner: true, sitter: true }, sitter: { ...publishedSitter(), published: false } }) });
  await page.goto(`${BASE}/sitter/preview`);
  const levels = await panel(page).locator("h1, h2, h3, h4").and(page.locator(":not(.sr-only)")).evaluateAll((els) => els.map((e) => Number(e.tagName[1])));
  const jumpsUp = levels.slice(levels.indexOf(2) + 1).some((l) => l <= 2);
  check("preview outline: nothing climbs back to h2 after the name", !jumpsUp, levels.join(","));
  /* Retired in ETHALA 2.0: « Back to my application » — the preview is a
     panel over the application, and its close control does that. */
  await panel(page).getByRole("button", { name: "Close" }).click();
  await hub(page);
  check("closing the preview returns to the dashboard", true);
  await context.close();
}

/* French: the group names. */
{
  const { page, context } = await open({ lang: "fr", state });
  await page.goto(`${BASE}/sitter/profile`);
  const t = await text(page);
  /* Updated in ETHALA 1.5: French puts a no-break space before « : » (\s matches it). */
  check("FR: the two application steps and the meter", t.includes("Identité") && t.includes("Évaluation") && /Étapes terminées\s: \d\/2/.test(t), t.slice(0, 300));
  await context.close();
}

await done();
