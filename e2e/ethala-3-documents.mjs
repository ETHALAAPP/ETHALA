import { ACCOUNT, BASE, check, done, open, publishedSitter, seedState, storedState } from "./lib.mjs";

const sitter = publishedSitter();
const questionIds = [
  "experience",
  "owner-info",
  "safety",
  "fearful",
  "disease",
  "medication",
  "escape",
  "emergency",
  "unmet-needs",
  "interrupted",
].map((id) => "o-" + id);
const at = "2026-01-01T00:00:00.000Z";
sitter.published = false;
Object.assign(sitter.application, {
  status: "draft",
  approvedVersion: null,
  history: [],
  snapshots: [],
  identity: {},
  identityStatus: "notStarted",
  quiz: [
    { id: "attempt", kind: "open", startedAt: at, submittedAt: at, questionIds, answers: questionIds.map((id) => "Written answer " + id) },
  ],
});
const { page, context } = await open({
  state: seedState({ account: ACCOUNT, capabilities: { owner: true, sitter: true }, activeWorkspace: "sitter", sitter }),
});
page.setDefaultTimeout(8000);
const url = BASE + "/sitter/apply/documents";
await page.goto(url);
const ids = page.getByRole("radio", { name: /^(Passport|National identity card|Driving licence)/ });
await ids.first().waitFor();
check(
  "all identity types offered with no forced choice",
  (await ids.count()) === 3 && (await ids.evaluateAll((nodes) => nodes.every((n) => n.getAttribute("aria-checked") === "false"))),
);
for (const label of ["National identity card", "Driving licence", "Passport"]) {
  await page.getByRole("radio", { name: new RegExp("^" + label) }).click();
  await page.locator("#slot-front").waitFor();
  check(
    label + " shows only the required specimens",
    (await page.locator("#slot-selfie").count()) === 1 && (await page.locator("#slot-back").count()) === (label === "Passport" ? 0 : 1),
  );
}
check("no file picker or camera", (await page.locator("input[type=file],video").count()) === 0);
for (const slot of ["front", "selfie"])
  await page
    .locator('section[aria-labelledby="slot-' + slot + '"]')
    .locator("label[for^=specimen-]")
    .first()
    .click();
await page.getByRole("button", { name: /^(Save|Save and continue)$/ }).click();
await page.waitForFunction(() => JSON.parse(localStorage.getItem("nidz.demo")).sitter.application.identity.documentType === "passport");
await page.goto(url);
const identity = (await storedState(page)).sitter.application.identity;
check(
  "passport restored with a page and selfie, no back",
  identity.front &&
    identity.selfie &&
    !identity.back &&
    (await page.getByRole("radio", { name: /^Passport/ }).getAttribute("aria-checked")) === "true",
);
check("no browser errors", page.errors.length === 0, page.errors.join(" "));
await context.close();
await done();
