import { ACCOUNT, BASE, check, done, open, seedState } from "./lib.mjs";
const reports = ["first", "second"].map((id, i) => ({
  id,
  reporterId: i ? "local:" + ACCOUNT.createdAt : null,
  at: "2026-02-02",
  reason: "Report " + id,
}));
const { page, context } = await open({
  state: seedState({ account: ACCOUNT, reviewModeration: { "r-amina-1": { reports, decisions: [] } } }),
  viewport: { width: 1320, height: 800 },
});
await context.addInitScript(() =>
  localStorage.setItem("ethala.admin.session", JSON.stringify({ adminId: "admin-nadia", since: "2026-01-01" })),
);
page.setDefaultTimeout(8000);
const main = page.locator("#admin-main");
await page.goto(BASE + "/admin/reviews?view=pending");
const report = (id) => main.getByRole("button").filter({ hasText: "Report " + id });
await report("first").click();
check(
  "anonymous report has no contact action",
  (await main.locator("article").getByRole("button", { name: "Message", exact: true }).count()) === 0,
);
async function decide(name) {
  await main.getByRole("button", { name, exact: true }).click();
  const modal = page.getByRole("alertdialog");
  await modal.locator("textarea").fill("Reviewed the complete original comment");
  await modal.getByRole("button", { name, exact: true }).click();
  await modal.waitFor({ state: "hidden" });
}
await decide("Hide the comment");
check("second report pending", (await report("second").count()) === 1 && (await report("first").count()) === 0);
await page.goto(BASE + "/admin/reviews?view=reports&record=first");
await decide("Keep");
await page.reload();
const record = await page.evaluate(() => JSON.parse(localStorage.getItem("nidz.demo")).reviewModeration["r-amina-1"]);
check(
  "revisiting keeps both moderation decisions",
  record.decisions.map((d) => d.hide).join(",") === "true,false" && record.decisions.every((d) => d.reportId === "first"),
);
check("rating remains unchanged", (await main.getByText(/5 out of 5/).count()) === 1);
check("no browser errors", page.errors.length === 0, page.errors.join(" "));
await context.close();
await done();
