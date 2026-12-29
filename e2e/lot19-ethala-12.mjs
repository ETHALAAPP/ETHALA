/* ETHALA 1.2 — admission, administration and reviews, end to end in the
   browser (brief §2–§4, §6).

   One device, two sessions: the sitter's account and the separate demo
   admin session. The sitter's profile sections (services, animals, care…)
   are seeded complete — lot05 drives those screens — and everything the
   1.2 application adds is driven through the interface:

   1. General information (identity, contact, area) and the required photo,
      which now survives a reload.
   2. The quiz: a wrong critical answer fails even at 9/10; a retry passes.
   3. The simulated identity document, with fictional specimens only.
   4. Sending: three commitments, publication after approval left unticked.
   5. Admin: separate login (keyboard), review, a correction request with a
      reason and a section, the sitter's resubmission, approval refused until
      every check is ticked, then approved.
   6. Activation by the sitter, the public profile « New on ETHALA ».
   7. Suspension removes the profile and is shown to the sitter;
      reinstatement restores it.
   8. A reader reports a review; the admin hides the comment; the rating
      still counts.
   9. Arabic: the application and the admin area render right to left.

   Updated in ETHALA 1.3 (sitter admission simplification), each change with
   its reason:
   - The hub is a stage card with a five-step meter, not three counted
     groups: « general group to do / 4 of 4 / Still to complete: 2 » now
     read the meter (« Steps complete: n/5 »).
   - The general screens are three (identity, contact, area): « Step 1 of 4 »
     became « Step 1 of 3 »; the photo moved to publication but its
     reload check is kept.
   - The quiz is an assessment: retired « states the pass rule », « 9/10
     with a critical wrong is not a pass », « explanations are shown after
     sending », « a retry passes » — there is no pass mark, nothing is shown
     to the applicant and there is no free retry. Instead: the attempt is
     finalised behind an inline confirmation, locked across a reload, and a
     new attempt exists only once the admin asks for it (the correction
     request now names « Assessment » instead of « Presentation »).
   - Retired « publication after approval was left off » — the consent no
     longer exists; approval never publishes. The snapshot keeps the
     assessed attempt instead.
   - The checklist item is « Assessment read… », not « Admission quiz
     passed »; the dossier shows attempts, score and critical mistakes.
   - Activation needs the publication essentials: « Finish my profile »
     leads to availability before « Activate my profile » appears.
   lot20 covers the rest of 1.3. */
import { ACCOUNT, BASE, SAFE_ANSWER, check, clean, done, evaluateAnswers, open, pickCombobox, storedState, takeAssessment, placeWay } from "./lib.mjs";

const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
  "base64",
);
const text = async (page) => clean(await page.locator("main").innerText());
const body = async (page) => clean(await page.locator("body").innerText());

/** A sitter whose profile sections are complete and whose application is
    empty: built from the app's own constructors (served by Vite), so the
    seed cannot drift from the domain model. */
async function seedApplicant(page) {
  await page.goto(`${BASE}/welcome`);
  await page.evaluate(async (account) => {
    const { emptySitterProfile } = await import("/src/state/demo/reducer.ts");
    const { emptyApplication } = await import("/src/data/admission.ts");
    const text = (s) => ({ en: s, fr: s, ar: s });
    const base = emptySitterProfile("sitter-local");
    const profile = {
      ...base,
      services: ["walk"],
      rates: { walk: 600 },
      foodProvided: false,
      serviceDurations: { walk: 45 },
      acceptedSpecies: ["cat"],
      maxAnimals: 2,
      confirmedSections: ["limits", "experience"],
      experience: {
        ...base.experience,
        years: 3,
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
    localStorage.setItem(
      "nidz.demo",
      JSON.stringify({
        version: 5,
        entered: true,
        signedIn: true,
        account,
        capabilities: { owner: true, sitter: true },
        activeWorkspace: "sitter",
        sitter: { profile, published: false, hidden: false, idDocument: null, application: {
          ...emptyApplication("sitter-local"), general: {
            legalFirstName: account.firstName, legalLastName: account.lastName,
            birthDate: null, phone: "", email: "",
          },
        } },
      }),
    );
  }, ACCOUNT);
}

async function adminDecide(page, applicationLink, steps) {
  await page.goto(`${BASE}/admin/applications`);
  await page.getByRole("link", { name: applicationLink }).first().click();
  await page.waitForURL(/\/admin\/applications\/.+/);
  await steps();
}

const { page, context } = await open();
await seedApplicant(page);

let t;
let st;
await page.goto(`${BASE}/sitter/apply/identity`);
await page.waitForURL(/\/apply\/quiz/);
check("the application opens with the assessment", (await text(page)).includes("Assessment"));

/* ------------------------------------------------------------------- 2. quiz */
/* Updated in the pre-beta: ten written answers, the same questions for all;
   nothing is scored, and no answer is suggested. */
await page.goto(`${BASE}/sitter/apply/quiz`);
check("the assessment states there is no pass mark", (await body(page)).includes("There is no mark"));
await takeAssessment(page);
t = await body(page);
check("a completed attempt is finalised", t.includes("Assessment finalised"), t.slice(0, 300));
check("no score, correction or critical verdict is shown to the applicant", !/9 \/ 10|Right answer|Wrong answer|Critical/.test(t));
/* Updated: the sentence was removed from the screen; the claim must still
   never be made. */
check("the assessment is never presented as a certification", !/certif/i.test(t));
await page.reload();
t = await body(page);
check("a reload keeps it locked, with no new attempt offered", t.includes("Your answers are locked") && (await page.getByRole("button", { name: "Start", exact: true }).count()) === 0);
st = await storedState(page);
check("one attempt is kept with the application", st.sitter.application.quiz.length === 1 && st.sitter.application.quiz[0].answers.length === 10 && !("score" in st.sitter.application.quiz[0]));

/* -------------------------------------------------------------- 3. documents */
await page.goto(`${BASE}/sitter/apply/documents`);
t = await body(page);
check("identity step uses specimens only", t.includes("Use only the samples provided.") && t.includes("Never use a real identity document."));
const nationalId = page.getByRole("radio", { name: /^National identity card/ });
check("the national identity card is optional", await nationalId.getAttribute("aria-checked") === "false");
await nationalId.click();
{
  /* Keyboard: arrow keys move the choice and leave the specimens open. */
  const front = page.locator("section", { has: page.getByRole("heading", { name: "Front", exact: true }) });
  const options = await front.getByRole("radio").count();
  await front.getByRole("radio").first().focus();
  await page.keyboard.press("ArrowRight");
  await page.waitForTimeout(150);
  check("arrow keys browse the specimens without closing the choice", options > 1 && (await front.getByRole("radio").count()) === options, `${options} options`);
}
for (const [slot, choice] of [
  ["Front", "Clear specimen"],
  ["Back", "Clear specimen"],
  ["Selfie (a photo of you)", "Fictional face A"],
]) {
  const section = page.locator("section", { has: page.getByRole("heading", { name: slot, exact: true }) });
  await section.getByText(choice, { exact: true }).first().click();
}
check("every specimen is watermarked as fictional", (await page.locator("svg").filter({ hasText: "FICTIONAL SPECIMEN" }).count()) >= 3);
await page.getByRole("button", { name: /^(Save|Save and continue)$/ }).click();
await page.waitForTimeout(300);
st = await storedState(page);
check("the identity materials are specimen ids, never files", st.sitter.application.identity.front === "nid-front-a" && st.sitter.application.identity.selfie?.startsWith("selfie-"), JSON.stringify(st.sitter.application.identity));

/* ----------------------------------------------------------------- 4. submit */
await page.goto(`${BASE}/sitter/apply/submit`);
t = await body(page);
check("the submission says what stays private", t.includes("never published"));
/* `aria-disabled`, not `disabled`: the button stays reachable and says why
   when pressed. Playwright waits for « enabled », so the press is forced. */
await page.getByRole("button", { name: "Send my application" }).click({ force: true });
await page.waitForTimeout(200);
check("sending without the three commitments is refused", (await body(page)).includes("Tick the three commitments before sending."));
for (const ack of ["I confirm that the information", "I commit to caring for animals", "I have read how my information is used"]) {
  await page.getByText(ack).click();
}
await page.getByRole("button", { name: "Send my application" }).click();
await page.waitForTimeout(400);
st = await storedState(page);
check("the application is sent, as version 1", st.sitter.application.status === "submitted" && st.sitter.application.snapshots.length === 1);
check("the version sent carries the assessed attempt", st.sitter.application.snapshots[0].assessment?.id === st.sitter.application.quiz[0].id);
await page.goto(`${BASE}/sitter/profile`);
t = await text(page);
/* Updated in ETHALA 2.0: the state is the panel's title, said once. */
check("the sitter sees it is sent and under review, and no promised time", t.includes("Application sent") && t.includes("The ETHALA team is reviewing it") && !/within \d+|\d+ (hours|days)/i.test(t));

/* Personal details can be completed while the submitted application is under review. */
await page.goto(`${BASE}/sitter/apply/identity`);
check("identity step: step 1 of 3 general screens", (await page.getByRole("progressbar").getAttribute("aria-valuetext")) === "Step 1 of 3");
check("the profile reuses the account name", (await page.getByLabel("First name").count()) === 0 && (await page.getByLabel("Last name").count()) === 0);
await page.getByLabel("Date of birth").fill("2015-01-01");
await page.getByRole("button", { name: "Continue" }).click();
await page.waitForTimeout(200);
check("under 19 is refused with the age, and the page stays", page.url().includes("/identity") && (await body(page)).includes("You must be 19 or older"));
await page.getByLabel("Date of birth").fill("1994-05-12");
await page.getByRole("button", { name: "Continue" }).click();
await page.waitForURL(/\/apply\/contact/);

await page.getByLabel("Phone").fill("12345");
await page.getByRole("button", { name: "Continue" }).click();
await page.waitForTimeout(200);
check("a non-Algerian number is refused", page.url().includes("/contact") && (await body(page)).includes("This is not a valid Algerian number"));
check("contact step omits the SMS notice", !/no SMS is sent/.test(await body(page)));
await page.getByLabel("Phone").fill("0550 12 34 56");
await page.getByRole("button", { name: "Continue" }).click();
await page.waitForURL(/\/apply\/area/);

/* Updated: an address is never asked; a precise point is the sitter's own
   choice, off until they take it, and the step says who would see it. */
check("the area step says who sees the place, and asks for no address", /owners will see this place/.test(await body(page)) && !/street|address/i.test(await body(page)));
/* Updated: one of three ways; the account's own place is proposed. */
await placeWay(page, "administrative");
await page.getByRole("combobox", { name: "Wilaya" }).click();
await page.getByRole("option", { name: "Algiers", exact: true }).click();
/* Updated: a place given by hand needs its commune. */
await pickCombobox(page, "Commune", "Hydra");
await page.getByRole("button", { name: "Continue" }).click();
await page.waitForURL((u) => !u.pathname.includes("/apply/area"));

st = await storedState(page);
check("public name is first name and last-name initial", st.sitter.profile.publicName === "Lina K.", st.sitter.profile.publicName);
check("the phone is stored normalised, privately", st.sitter.application.general.phone === "+213550123456", st.sitter.application.general.phone);
check("no precise point is stored for the sitter", JSON.stringify(st.sitter.profile.publicLocation) === JSON.stringify({ mode: "administrative" }));

/* Presentation: the photo is required now, and survives a reload. */
await page.goto(`${BASE}/sitter/profile/about`);
check("the presentation photo is no longer called optional", !/Your photo\s*·\s*Optional/.test(await body(page)));
await page.locator('input[type="file"]').setInputFiles({ name: "me.png", mimeType: "image/png", buffer: PNG });
await page.waitForSelector('img[alt]:not([alt=""])', { timeout: 5000 }).catch(() => {});
await page.getByLabel("In one sentence").fill("I walk cats on a harness and visit them at home.");
await page.getByRole("button", { name: /^(Save|Continue)$/ }).first().click();
await page.waitForTimeout(400);
await page.reload();
st = await storedState(page);
check("the photo is kept as a device media reference, so a reload keeps it", /^media:photo-/.test(st.sitter.profile.photoUrl ?? ""), String(st.sitter.profile.photoUrl).slice(0, 30));
await page.goto(`${BASE}/sitters/sitter-local`);
check("a sent application is not a public profile", (await text(page)).includes("This profile does not exist"));

/* ------------------------------------------------------------------ 5. admin */
await page.setViewportSize({width:1440,height:900});
await page.goto(`${BASE}/admin`);
await page.waitForURL(/\/admin\/login/);
t = await body(page);
check("admin area needs a separate login without a demo banner", !t.includes("A demo with no security") && await page.getByRole("radio", { name: /Nadia K\./ }).isVisible());
/* Keyboard only: the first identity, then the button. */
await page.getByRole("radio", { name: /Nadia K\./ }).focus();
await page.keyboard.press("Space");
await page.keyboard.press("Tab");
await page.keyboard.press("Enter");
await page.waitForURL((u) => u.pathname === "/admin");
check("the admin session opens from the keyboard, under the fictional name", (await body(page)).includes("Nadia K."));
st = await storedState(page);
check("the admin session is not the account's session", st.signedIn === true && !("admin" in st));

await adminDecide(page, /Lina/, async () => {
  await page.getByRole("button",{name:"Identity",exact:true}).first().click();
  t = await body(page);
  check("the dossier reads the identity details from the submitted snapshot", t.includes("Kaci") && !t.includes("+213550123456"));
  const tab = name=>page.locator("#admin-main header nav").getByRole("button",{name,exact:true}).click();
  await tab("Assessment");
  await page.locator('#d-quiz').waitFor();
  await page.locator('button[aria-label^="10 ·"]').first().click();
  t = await body(page);
  check("the dossier shows the attempt and written answers, with no score", t.includes("Attempt 1") && t.includes(`${SAFE_ANSWER} (10)`) && t.includes("Answers evaluated: 0 of 10") && !/score:|The right answer:/i.test(t));
  await tab("Documents");
  await page.getByText(/there is no automatic matching/).waitFor();
  check("the face comparison is manual", (await page.locator("#d-content").innerText()).includes("there is no automatic matching"));
  await page.getByRole("button", { name: "Start the review" }).click();
  await page.waitForTimeout(200);
  await page.getByRole("radio", { name: "Request corrections" }).click();
  await page.getByRole("button", { name: "Send the correction request" }).click();
  await page.waitForTimeout(200);
  check("a correction request needs a part and a reason", /Choose at least one part to correct\.|Enter a reason\./.test(await body(page)));
  await page.getByLabel("Assessment (one new attempt)").check();
  check("asking to correct the assessment says it grants one attempt", (await body(page)).includes("grants exactly one new attempt"));
  await page.getByLabel("Reason, as the sitter will read it").fill("Please take the assessment again after reading the emergency guide.");
  await page.getByRole("button", { name: "Send the correction request" }).click();
  await page.waitForTimeout(200);
  /* Updated in ETHALA 1.5 (ADM-R07): a decision is confirmed in a dialog that repeats its consequence. */
  check("the correction is confirmed in a dialog that repeats the reason", (await page.getByRole("alertdialog").innerText()).includes("Please take the assessment again"));
  await page.getByRole("alertdialog").getByRole("button", { name: "Send the correction request" }).click();
  await page.waitForTimeout(300);
});
st = await storedState(page);
check("the application is waiting for corrections", st.sitter.application.status === "correction");

await page.goto(`${BASE}/sitter/profile`);
t = await text(page);
check("the sitter reads the team's message and the part to revisit", t.includes("Corrections requested") && t.includes("Please take the assessment again") && t.includes("To revisit: Assessment (one new attempt)."));
await page.goto(`${BASE}/sitter/apply/quiz`);
t = await body(page);
check("the new attempt is introduced with the team's reason", t.includes("A new attempt") && t.includes("Please take the assessment again"));
await takeAssessment(page);
st = await storedState(page);
check("the earlier attempt is kept and the grant is used", st.sitter.application.quiz.length === 2 && st.sitter.application.reassessments[0]?.attemptId === st.sitter.application.quiz[1].id);
await page.goto(`${BASE}/sitter/apply/submit`);
for (const ack of ["I confirm that the information", "I commit to caring for animals", "I have read how my information is used"]) {
  const box = page.getByRole("checkbox", { name: new RegExp(ack) });
  if ((await box.getAttribute("aria-checked")) !== "true") await page.getByText(ack).click();
}
await page.getByRole("button", { name: "Send my application" }).click();
await page.waitForTimeout(400);
st = await storedState(page);
check("the corrected application is sent again, as version 2", st.sitter.application.status === "submitted" && st.sitter.application.snapshots.length === 2);

await adminDecide(page, /Lina/, async () => {
  await page.getByRole("button", { name: "Start the review" }).click();
  await page.waitForTimeout(200);
  await page.getByRole("radio", { name: "Approve" }).click();
  check("the approval says it publishes nothing", (await body(page)).includes("Approval publishes nothing"));
  await page.getByRole("button", { name: "Confirm approval" }).click({ force: true });
  await page.waitForTimeout(200);
  check("approval is refused until every check is ticked", (await body(page)).includes("Every check must be ticked to approve."));
  await page.locator("#admin-main header nav").getByRole("button",{name:"Assessment"}).click();
  check("the reviewer evaluates each of the ten answers", (await evaluateAnswers(page)) === 10 && (await body(page)).includes("Answers evaluated: 10 of 10"));
  await page.locator("#admin-main header nav").getByRole("button",{name:"Prerequisites"}).click();
  for (const c of [
    "Document readable and valid",
    "Identity and age consistent with the document",
    "Selfie face matches the document (manual comparison)",
    "Questionnaire answers read in full",
  ]) {
    await page.locator("#d-content").getByRole("checkbox",{name:c}).click();
  }
  await page.getByRole("button", { name: "Confirm approval" }).click();
  await page.waitForTimeout(200);
  /* Updated in ETHALA 1.5 (ADM-R07): a decision is confirmed in a dialog that repeats its consequence. */
  check("the approval is confirmed in a dialog that says it publishes nothing", (await page.getByRole("alertdialog").innerText()).includes("Approval publishes nothing"));
  await page.getByRole("alertdialog").getByRole("button", { name: "Confirm approval" }).dblclick();
  await page.waitForTimeout(300);
});
st = await storedState(page);
check("approved, not yet published", st.sitter.application.status === "approved" && st.sitter.published === false && st.sitter.application.approvedVersion === 2);
check("the history records every step with its actor", st.sitter.application.history.map((e) => e.action).join(",") === "submit,startReview,requestCorrection,submit,startReview,approve");

/* ------------------------------------------------------------- 6. activation */
await page.goto(`${BASE}/sitters/sitter-local`);
check("approved but not activated: still not public", (await text(page)).includes("This profile does not exist"));
await page.goto(`${BASE}/sitter/profile`);
t = await text(page);
check("approved with a gap: « Finish my profile », no activation yet", t.includes("Application approved") && (await page.getByRole("button", { name: "Activate my profile" }).count()) === 0);
await page.getByRole("link", { name: "Finish my profile" }).click();
await page.waitForURL(/\/sitter\/profile\/availability/);
await page.getByRole("button", { name: "Save and continue" }).click();
await page.waitForURL(/\/sitter\/profile$/);
check("the profile is ready to activate", (await text(page)).includes("Ready to activate"));
await page.getByRole("button", { name: "Activate my profile" }).click();
await page.waitForTimeout(400);
check("activated: visible to owners", (await text(page)).includes("Visible to owners"));
await page.goto(`${BASE}/sitters/sitter-local`);
t = await text(page);
check("the public profile shows first name and initial, never the surname", t.includes("Lina K.") && !t.includes("Kaci"));
check("an unreviewed sitter is « New on ETHALA », with no score", t.includes("New on ETHALA") && !/out of 5/.test(t));
check("the public profile carries no phone or birth date", !t.includes("0550") && !t.includes("+213") && !t.includes("1994"));

/* ---------------------------------------------------- 7. suspend / reinstate */
await page.goto(`${BASE}/admin/users`);
await page.locator("tbody").getByRole("button",{name:/Lina/}).first().click();
await page.getByRole("dialog").getByRole("button",{name:"Pet-sitter",exact:true}).click();
const row = page.getByRole("dialog").locator("li").first();
/* Updated in ETHALA 1.5 (ADM-R08, D16): the row's quiet « Suspend » opens a
   dialog that asks for the reason and holds the terracotta confirmation. */
const dialog = page.getByRole("alertdialog");
await row.getByRole("button", { name: "Suspend" }).click();
await dialog.getByRole("button", { name: "Confirm suspension" }).click();
await page.waitForTimeout(200);
check("a suspension needs a reason", (await dialog.innerText()).includes("Enter a reason.") && (await dialog.innerText()).includes("At least 3 characters."));
await dialog.getByLabel("Reason").fill("A report is being checked.");
await dialog.getByRole("button", { name: "Confirm suspension" }).click();
await page.waitForTimeout(300);
await dialog.waitFor({state:"hidden"});
check("the dialog closes once the suspension is written", (await dialog.count()) === 0);
await page.goto(`${BASE}/sitters/sitter-local`);
check("a suspended profile is not served", (await text(page)).includes("This profile does not exist"));
await page.goto(`${BASE}/sitter/profile`);
check("the sitter is told the profile is suspended", (await text(page)).includes("Profile suspended"));
await page.goto(`${BASE}/admin/users`);
await page.locator("tbody").getByRole("button",{name:/Lina/}).first().click();
await page.getByRole("dialog").getByRole("button",{name:"Pet-sitter",exact:true}).click();
await row.getByRole("button", { name: "Reinstate" }).click();
await dialog.getByLabel("Reason").fill("Report checked: nothing to hold.");
await dialog.getByRole("button", { name: "Confirm reinstatement" }).click();
await page.waitForTimeout(300);
await page.goto(`${BASE}/sitters/sitter-local`);
check("reinstated: the profile is served again", (await text(page)).includes("Lina K."));

/* --------------------------------------------------- 8. report and moderate */
await page.goto(`${BASE}/sitters/amina-b`);
const ratingBefore = (await text(page)).match(/(\d[.,]\d) out of 5/)?.[1];
await page.getByRole("button", { name: "Report", exact:true }).first().click();
const reportForm=page.locator("form").filter({has:page.getByLabel("Reason for reporting")});
await reportForm.locator("textarea").fill("Personal details in the comment.");
await reportForm.getByRole("button",{name:"Report",exact:true}).click();
await page.getByText("Reported",{exact:true}).first().waitFor();
await page.waitForTimeout(300);
check("a reader can report a review, once", (await text(page)).includes("Reported"));
await page.goto(`${BASE}/admin/reviews`);
await page.locator("#admin-main button[aria-pressed=false]").filter({hasText:"/5"}).first().click();
await page.locator("article").getByRole("button",{name:"Hide the comment"}).click();
const modal=page.getByRole("alertdialog");
await modal.getByRole("button",{name:"Hide the comment"}).click();
check("hiding a comment needs a reason", (await modal.innerText()).includes("Enter a reason."));
await modal.locator("textarea").fill("Personal details in the comment.");
await modal.getByRole("button",{name:"Hide the comment"}).click();
await modal.waitFor({state:"hidden"});
await page.getByRole("button",{name:"Reports",exact:true}).click();
await page.locator("#admin-main button[aria-pressed=false]").filter({hasText:"/5"}).first().click();
check("the decision names the fictional admin", (await body(page)).includes("Comment hidden by Nadia K."));
await page.goto(`${BASE}/sitters/amina-b`);
t = await text(page);
check("the reader sees the comment hidden, and that the rating still counts", t.includes("Comment hidden by the ETHALA team after a report. The rating still counts."));
check("hiding a comment changes no score", t.match(/(\d[.,]\d) out of 5/)?.[1] === ratingBefore, `${ratingBefore} → ${t.match(/(\d[.,]\d) out of 5/)?.[1]}`);
check("no page errors in the English journey", page.errors.length === 0, page.errors.join(" | "));
await context.close();

/* ----------------------------------------------------------------- 9. arabic */
{
  const { page, context } = await open({ lang: "ar" });
  await seedApplicant(page);
  await page.goto(`${BASE}/sitter/profile`);
  check("AR: the application renders right to left", (await page.evaluate(() => document.documentElement.dir)) === "rtl");
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  check("AR: no horizontal overflow on the application at 390px", overflow <= 1, String(overflow));
  await page.goto(`${BASE}/admin/login`);
  check("AR: the admin login renders right to left", (await page.evaluate(() => document.documentElement.dir)) === "rtl");
  check("AR: no raw keys on the admin login", !/admin\.[a-z]+\./.test(await body(page)));
  check("AR: no page errors", page.errors.length === 0, page.errors.join(" | "));
  await context.close();
}

await done();
