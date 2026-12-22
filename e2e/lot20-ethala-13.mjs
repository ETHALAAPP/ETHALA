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
import { ACCOUNT, BASE, check, clean, done, open, storedState } from "./lib.mjs";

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

async function quizBank(page) {
  return page.evaluate(async () => {
    const m = await import("/src/data/quiz-bank.ts");
    return [...m.COMMON_QUESTIONS, ...m.ADAPTED_QUESTIONS].map((q) => ({
      scenario: q.scenario.en,
      wrong: q.options[(q.correct + 1) % q.options.length].en,
    }));
  });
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
check("the guided path opens the missing step: the assessment", t.includes("There is no pass mark") && t.includes("there is one attempt"));
const bank = await quizBank(page);
await page.getByRole("button", { name: "Start", exact: true }).click();
for (let i = 0; i < 10; i++) {
  const scenario = clean(await page.locator("#quiz-scenario").innerText());
  const q = bank.find((b) => b.scenario === scenario);
  await page.getByRole("radio", { name: q.wrong, exact: true }).click();
  await page.getByRole("button", { name: i === 9 ? "Review my answers" : "Continue" }).click();
}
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
check("0/10 with critical mistakes is recorded as a completed attempt", st.sitter.application.quiz.length === 1 && st.sitter.application.quiz[0].score === 0 && st.sitter.application.quiz[0].criticalMistakes.length > 0);
check("the applicant sees no score and no correction", t.includes("Assessment finalised") && !/0 \/ 10|Right answer|Wrong answer|critical mistake/i.test(t));
await page.reload();
check("a reload shows the locked attempt, never a new one", (await body(page)).includes("Your answers are locked") && (await page.getByRole("button", { name: "Start", exact: true }).count()) === 0);
await page.goto(`${BASE}/sitter/profile`);
t = await text(page);
check("both application steps are complete", t.includes("Both application steps are complete."));

await page.getByRole("link", { name: "Review and send" }).click();
await page.waitForURL(/\/apply\/submit/);
t = await text(page);
check("the submit screen explains profile completion while waiting", t.includes("While you wait") && t.includes("once the application is approved and the profile is complete"));
check("no publish-on-approval consent remains", !/Publish my profile automatically/.test(t));
for (const ack of ["I confirm that the information", "I commit to caring for animals", "I have read how my information is used"]) {
  await page.getByText(ack).click();
}
await page.getByRole("button", { name: "Send my application" }).click();
await page.waitForTimeout(400);
st = await storedState(page);
check("a 0/10 application can be sent", st.sitter.application.status === "submitted");
check("…and its version keeps the assessed attempt", st.sitter.application.snapshots[0].assessment?.score === 0);

/* ------------------------------------------- 2. admin: justified approval */
await page.goto(`${BASE}/admin/login`);
await page.getByRole("radio", { name: /Nadia K\./ }).focus();
await page.keyboard.press("Space");
await page.keyboard.press("Tab");
await page.keyboard.press("Enter");
await page.waitForURL((u) => u.pathname === "/admin");
await page.goto(`${BASE}/admin/applications`);
t = await body(page);
/* Updated in ETHALA 1.5 (ADM-R04, C14): the list says whether a critical
   mistake was made and never shows the score; the score is read in the dossier. */
check("the list shows the critical mistakes and no score", /\d+ critical mistakes?/.test(t) && !/\d+ ?\/ ?10/.test(t), t.match(/[^\n]*critical[^\n]*/)?.[0]);
await page.getByRole("link", { name: /Sami/ }).first().click();
await page.waitForURL(/\/admin\/applications\/.+/);
t = await body(page);
check("the dossier shows the score, each answer and the right one", t.includes("Attempt 1") && t.includes("0 / 10") && t.includes("Your answer:") && t.includes("The right answer:"));
check("the dossier says there is no pass mark", t.includes("There is no pass mark"));
await page.getByRole("button", { name: "Start the review" }).click();
await page.waitForTimeout(200);
await page.getByRole("radio", { name: "Approve" }).click();
for (const c of [
  "Document readable and valid",
  "Identity and age consistent with the document",
  "Selfie face matches the document (manual comparison)",
  "Assessment read, including any critical mistake",
]) {
  await page.getByLabel(c).check();
}
check("approval after a critical mistake asks for a justification", (await body(page)).includes("Why approve despite a critical mistake"));
await page.getByRole("button", { name: "Confirm approval" }).click({ force: true });
await page.waitForTimeout(200);
check("…and is refused without one", (await body(page)).includes("Write a justification of at least 15 characters.") && (await storedState(page)).sitter.application.status === "inReview");
await page.getByLabel(/Why approve despite a critical mistake/).fill("Discussed by phone: knows the emergency steps well.");
await page.getByRole("button", { name: "Confirm approval" }).click();
await page.waitForTimeout(200);
/* Updated in ETHALA 1.5 (ADM-R07): the dialog repeats the justification before it is written. */
check("the confirmation repeats the justification", (await page.getByRole("alertdialog").innerText()).includes("Discussed by phone"));
await page.getByRole("alertdialog").getByRole("button", { name: "Confirm approval" }).click();
await page.waitForTimeout(300);
st = await storedState(page);
check("approved with the justification on record, nothing published", st.sitter.application.status === "approved" && st.sitter.published === false && st.sitter.application.history.at(-1).reason?.startsWith("Discussed by phone"));

/* ---------------------------------------- 3. finish the profile, activate */
await page.goto(`${BASE}/sitter/profile`);
t = await text(page);
check("approved: private, with three publication steps", t.includes("Application approved") && /Steps complete: 0\/3 · Next: Personal details/.test(t), t.match(/Steps complete[^\n]*/)?.[0]);
check("the justification is for the team only", !t.includes("Discussed by phone"));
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
    .locator("span > span")
    .first()
    .evaluate((el) => getComputedStyle(el).transitionDuration);
  check("reduced motion: the meter fill does not animate", parseFloat(duration) < 0.001, duration);
  await context.close();
}

await done();
