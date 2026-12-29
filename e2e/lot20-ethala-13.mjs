/* ETHALA 1.3 — sitter admission simplification, in the browser
   (docs/ETHALA-1.3-IMPLEMENTATION-PROMPT.md).

   1. The assessment is completed, never passed: an applicant who answers
      every question wrong (0/10, critical mistakes included) finalises the
      attempt behind an inline confirmation, sees no score, and can send the
      application. The attempt stays locked across a reload.
   2. The admin reads the score, the answers and the critical mistakes;
      approving after a critical mistake needs a written justification,
      which the applicant never sees.
   3. Approval publishes nothing. « Finish my profile » walks the three
      publication steps in order (presentation, rates, availability) with a
      compact progress; activation appears only once they are done.
   4. French and Arabic: the hub, the locked assessment and the dossier
      render without raw keys, right to left in Arabic, with no overflow.
   5. Reduced motion: the progress meter does not animate. */
import { ACCOUNT, BASE, SAFE_ANSWER, check, clean, done, evaluateAnswers, open, storedState, writeAssessment } from "./lib.mjs";

const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
  "base64",
);
const text = async (page) => clean(await page.locator("main").innerText());
const body = async (page) => clean(await page.locator("body").innerText());

/** An applicant whose five admission steps are complete except the
    assessment, built from the app's own constructors. No photo, no rates,
    no availability: those come after approval. */
async function seedApplicant(page) {
  await page.goto(`${BASE}/welcome`);
  await page.evaluate(async (account) => {
    const { emptySitterProfile } = await import("/src/state/demo/reducer.ts");
    const { emptyApplication } = await import("/src/data/admission.ts");
    const text = (s) => ({ en: s, fr: s, ar: s });
    const base = emptySitterProfile("sitter-local");
    const profile = {
      ...base,
      publicName: "Sami B.",
      communeCode: "hydra",
      services: ["walk"],
      rates: {},
      acceptedSpecies: ["cat"],
      maxAnimals: 2,
      confirmedSections: ["limits", "experience"],
      experience: {
        ...base.experience,
        years: 2,
        species: ["cat"],
        puppiesKittens: "yes",
        seniors: "yes",
        specialNeeds: "notEncountered",
        oralMedication: "yes",
        multipleAnimals: "yes",
        reactiveAnimals: "no",
        paidBefore: "no",
      },
      professional: { ...base.professional, kind: "none" },
      care: {
        ...base.care,
        presence: "mostOfDay",
        emergency: { canReachVet: "yes", plan: text("I call the owner, then the vet in Hydra, ten minutes away.") },
      },
    };
    const application = {
      ...emptyApplication("sitter-local"),
      general: { legalFirstName: "Sami", legalLastName: "Benali", birthDate: "1992-03-04", phone: "+213550998877", email: "" },
      identity: { documentType: "nationalId", front: "nid-front-a", back: "nid-back-a", selfie: "selfie-a" },
    };
    localStorage.setItem(
      "nidz.demo",
      JSON.stringify({
        version: 6,
        entered: true,
        signedIn: true,
        account,
        capabilities: { owner: true, sitter: true },
        sitter: { profile, published: false, hidden: false, idDocument: null, application },
      }),
    );
  }, ACCOUNT);
}

const { page, context } = await open();
await seedApplicant(page);

/* ------------------------------------------------- 1. assessment, 0/10 */
await page.goto(`${BASE}/sitter/profile`);
let t = await text(page);
check("the hub has a two-step application meter", t.includes("Your application") && /Steps complete: 1\/2 · Next: Assessment/.test(t), t.match(/Steps complete[^\n]*/)?.[0]);
check("…and one primary action", (await page.getByRole("link", { name: "Continue my application" }).count()) === 1);
const meter = page.getByRole("progressbar", { name: "Application progress" });
check("the meter exposes its value to assistive technology", (await meter.getAttribute("aria-valuenow")) === "1" && (await meter.getAttribute("aria-valuemax")) === "2");

await page.getByRole("link", { name: "Continue my application" }).click();
await page.waitForURL(/\/apply\/quiz/);
t = await body(page);
check("the guided path opens the missing step: the assessment", t.includes("There is no mark") && t.includes("there is one attempt"));
/* Updated in the pre-beta: an answer is free text, and even one the team
   will judge dangerous is recorded without a verdict for the applicant. */
const DANGEROUS = "I pin it to the ground until it calms down.";
await writeAssessment(page, { answer: (n) => (n === 4 ? DANGEROUS : `${SAFE_ANSWER} (${n})`) });
await page.getByRole("button", { name: "Finalise my answers" }).click();
await page.waitForTimeout(150);
check("finalising asks for an inline confirmation first", (await body(page)).includes("your answers can no longer be changed") && (await storedState(page)).sitter.application.quiz.length === 0);
await page.getByRole("button", { name: "Not yet" }).click();
check("« Not yet » steps back without recording anything", (await page.getByRole("button", { name: "Finalise my answers" }).count()) === 1);
await page.getByRole("button", { name: "Finalise my answers" }).click();
await page.getByRole("button", { name: "Yes, finalise" }).click();
await page.waitForTimeout(300);
t = await body(page);
let st = await storedState(page);
check("the ten written answers are recorded as a completed attempt", st.sitter.application.quiz.length === 1 && st.sitter.application.quiz[0].answers[3] === DANGEROUS);
check("the applicant sees no score and no correction", t.includes("Assessment finalised") && !/0 \/ 10|Right answer|Wrong answer|critical mistake/i.test(t));
await page.reload();
check("a reload shows the locked attempt, never a new one", (await body(page)).includes("Your answers are locked") && (await page.getByRole("button", { name: "Start", exact: true }).count()) === 0);
await page.goto(`${BASE}/sitter/profile`);
t = await text(page);
check("both application steps are complete", t.includes("Both application steps are complete."));

await page.getByRole("link", { name: "Review and send" }).click();
await page.waitForURL(/\/apply\/submit/);
/* Updated in ETHALA 2.0: the application's steps open in a panel over the hub. */
await page.getByText("While you wait").waitFor();
t = await body(page);
check("the submit screen explains profile completion while waiting", t.includes("While you wait") && t.includes("once the application is approved and the profile is complete"));
check("no publish-on-approval consent remains", !/Publish my profile automatically/.test(t));
for (const ack of ["I confirm that the information", "I commit to caring for animals", "I have read how my information is used"]) {
  await page.getByText(ack).click();
}
await page.getByRole("button", { name: "Send my application" }).click();
await page.waitForTimeout(400);
st = await storedState(page);
check("an application is sent whatever the answers say", st.sitter.application.status === "submitted");
check("…and its version keeps the assessed attempt", st.sitter.application.snapshots[0].assessment?.answers[3] === DANGEROUS);

/* ------------------------------------------- 2. admin: human evaluation */
/* Updated in the pre-beta: the score, the right answers and the justified
   approval after a critical mistake belonged to the multiple-choice
   questionnaire. A person evaluates each answer; a dangerous one cannot be
   approved. */
await page.setViewportSize({width:1440,height:900});
await page.goto(`${BASE}/admin/login`);
await page.getByRole("radio", { name: /Nadia K\./ }).focus();
await page.keyboard.press("Space");
await page.keyboard.press("Tab");
await page.keyboard.press("Enter");
await page.waitForURL((u) => u.pathname === "/admin");
await page.goto(`${BASE}/admin/applications`);
t = await body(page);
/* Updated in ETHALA 1.5 (ADM-R04, C14), then in the pre-beta: how far the
   reading is, never a score. */
check("the list shows the reading of the answers and no score", /Answers evaluated: \d+ of 10/.test(t) && !/\d+ ?\/ ?10/.test(t), t.match(/[^\n]*evaluated[^\n]*/)?.[0]);
await page.getByRole("link", { name: /Sami/ }).first().click();
await page.waitForURL(/\/admin\/applications\/.+/);
const tab = name => page.locator("#admin-main header nav").getByRole("button",{name,exact:true}).click();
await tab("Assessment");
await page.locator('button[aria-label^="4 ·"]').first().click();
await page.getByText(DANGEROUS,{exact:true}).waitFor();
t = await body(page);
check("the dossier shows each written answer, and no score", t.includes("Attempt 1") && t.includes(DANGEROUS) && !/score:|The right answer:/i.test(t) && await page.locator("#d-content details[open] button[aria-pressed]").count()===10);
check("the dossier says there is no mark, and that spelling does not count", t.includes("There is no mark") && t.includes("never its spelling"));
check("an answer is evaluated only once the review has started", (await page.locator('section[aria-labelledby="d-quiz"]').getByRole("radiogroup").count()) === 0);
await page.getByRole("button", { name: "Start the review" }).click();
await page.waitForTimeout(200);
await page.getByRole("radio", { name: "Approve" }).click();
await tab("Prerequisites");
for (const c of [
  "Document readable and valid",
  "Identity and age consistent with the document",
  "Selfie face matches the document (manual comparison)",
  "Questionnaire answers read in full",
]) {
  await page.locator("#d-content").getByRole("checkbox",{name:c}).click();
}
await page.getByRole("button", { name: "Confirm approval" }).click({ force: true });
await page.waitForTimeout(200);
check("approval is refused while an answer is not evaluated", (await body(page)).includes("Evaluate all ten answers before approving.") && (await storedState(page)).sitter.application.status === "inReview");
await tab("Assessment");
await page.locator("#d-quiz").waitFor();
await evaluateAnswers(page, "Satisfactory", [0, 1, 2, 4, 5, 6, 7, 8, 9]);
await evaluateAnswers(page, "Dangerous", [3]);
await page.getByRole("button", { name: "Confirm approval" }).click({ force: true });
await page.waitForTimeout(200);
check("…and while one is judged dangerous", (await body(page)).includes("An answer is judged dangerous") && (await storedState(page)).sitter.application.status === "inReview");
await evaluateAnswers(page, "To clarify", [3]);
await page.getByLabel("Note for the team (optional)").fill("Discussed by phone: knows the emergency steps well.");
await page.getByRole("button", { name: "Save note" }).click();
await page.getByRole("button", { name: "Confirm approval" }).click();
await page.waitForTimeout(200);
await page.getByRole("alertdialog").getByRole("button", { name: "Confirm approval" }).click();
await page.waitForTimeout(300);
st = await storedState(page);
check("approved with the evaluations on record, nothing published", st.sitter.application.status === "approved" && st.sitter.published === false && JSON.stringify(st.sitter.application).includes("Discussed by phone"));

await page.setViewportSize({width:390,height:844});
/* ---------------------------------------- 3. finish the profile, activate */
await page.goto(`${BASE}/sitter/profile`);
t = await text(page);
check("approved: private, with three publication steps", t.includes("Application approved") && /Steps complete: 0\/3 · Next: Personal details/.test(t), t.match(/Steps complete[^\n]*/)?.[0]);
check("the evaluations and notes are for the team only", !t.includes("Discussed by phone") && !/To clarify|Satisfactory/.test(t));
check("no activation before the essentials", (await page.getByRole("button", { name: "Activate my profile" }).count()) === 0);
await page.goto(`${BASE}/sitters/sitter-local`);
check("approved but not activated: not public", (await text(page)).includes("This profile does not exist"));

await page.goto(`${BASE}/sitter/profile`);
await page.getByRole("link", { name: "Finish my profile" }).click();
await page.waitForURL(/\/sitter\/profile\/about/);
check("guided step 1: personal details", (await page.getByRole("progressbar").getAttribute("aria-valuetext")) === "Step 1 of 3 · Personal details");
await page.locator('input[type="file"]').setInputFiles({ name: "me.png", mimeType: "image/png", buffer: PNG });
await page.waitForTimeout(300);
await page.getByLabel("In one sentence").fill("I visit cats at home and walk calm dogs.");
await page.getByRole("button", { name: "Save and continue" }).click();
await page.waitForURL(/\/sitter\/profile\/services/);
check("guided step 2: experience and services", (await page.getByRole("progressbar").getAttribute("aria-valuetext")) === "Step 2 of 3 · Experience and services");
await page.getByRole("radio", { name: "Yes", exact: true }).click();
await page.getByRole("spinbutton").first().fill("700");
const minutes = page.getByRole("spinbutton").nth(1);
if (await minutes.count()) await minutes.fill("45");
await page.getByRole("button", { name: "Save and continue" }).click();
await page.waitForURL(/\/sitter\/profile\/(availability|services)/);
if (page.url().includes("/services")) {
  /* A duration given as a choice rather than a number. */
  await page.getByRole("radio", { name: /45/ }).first().click().catch(() => {});
  await page.getByRole("button", { name: "Save and continue" }).click();
  await page.waitForURL(/\/sitter\/profile\/availability/);
}
check("guided step 3: care and safety", (await page.getByRole("progressbar").getAttribute("aria-valuetext")) === "Step 3 of 3 · Care and safety");
await page.getByRole("button", { name: "Save and continue" }).click();
await page.waitForURL(/\/sitter\/profile$/);
t = await text(page);
check("the guided path ends on the hub, ready to activate", t.includes("Ready to activate") && t.includes("Your public profile is complete."));
await page.getByRole("button", { name: "Activate my profile" }).click();
await page.waitForTimeout(400);
t = await text(page);
/* Retired: « never a guaranteed booking » — the sentence was removed from
   the hub; the calendar and /help still say it. */
check("activated: active and visible to owners", t.includes("Profile active") && t.includes("Visible to owners") && !/guaranteed/i.test(t));
await page.goto(`${BASE}/sitters/sitter-local`);
check("the public profile is served once activated", (await text(page)).includes("Sami B."));
check("…with no answer, evaluation or note on it", !/pin it to the ground|Discussed by phone|To clarify|Satisfactory/.test(await body(page)));
check("no page errors in the English journey", page.errors.length === 0, page.errors.join(" | "));
await context.close();

/* ------------------------------------------------- 4. French and Arabic */
for (const lang of ["fr", "ar"]) {
  const { page, context } = await open({ lang });
  await seedApplicant(page);
  await page.goto(`${BASE}/sitter/profile`);
  const dir = await page.evaluate(() => document.documentElement.dir);
  check(`${lang.toUpperCase()}: the hub renders ${lang === "ar" ? "right to left" : "left to right"}`, dir === (lang === "ar" ? "rtl" : "ltr"));
  t = await body(page);
  check(`${lang.toUpperCase()}: no raw keys on the hub`, !/admission\.[a-z]+\./.test(t), t.match(/admission\.[a-zA-Z.]+/)?.[0]);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  check(`${lang.toUpperCase()}: no horizontal overflow at 390px`, overflow <= 1, String(overflow));
  check(`${lang.toUpperCase()}: the application exposes two steps`, (await page.locator('section[aria-labelledby="app-steps"] a').count()) === 2);
  await page.goto(`${BASE}/sitter/apply/quiz`);
  t = await body(page);
  check(`${lang.toUpperCase()}: no raw keys on the assessment`, !/admission\.[a-z]+\./.test(t));
  check(`${lang.toUpperCase()}: no page errors`, page.errors.length === 0, page.errors.join(" | "));
  await context.close();
}

/* --------------------------------------------------- 5. reduced motion */
{
  const { page, context } = await open({ reducedMotion: "reduce" });
  await seedApplicant(page);
  await page.goto(`${BASE}/sitter/profile`);
  const duration = await page
    .getByRole("progressbar", { name: "Application progress" })
    .locator("span")
    .first()
    .evaluate((el) => getComputedStyle(el).transitionDuration);
  check("reduced motion: the meter fill does not animate", parseFloat(duration) < 0.001, duration);
  await context.close();
}

await done();
