import { ACCOUNT, BASE, check, done, open, seedState } from "./lib.mjs";

const { page, context } = await open({
  state: seedState({ account: ACCOUNT, capabilities: { owner: true, sitter: false } }),
  viewport: { width: 1366, height: 840 },
});
await context.addInitScript(() =>
  localStorage.setItem("ethala.admin.session", JSON.stringify({ adminId: "admin-nadia", since: "2026-03-01" })),
);
page.setDefaultTimeout(8000);
await page.goto(BASE + "/admin/applications");
const main = page.locator("#admin-main");
const click = (name) => main.getByRole("button", { name, exact: true }).first().click();
await main.getByRole("link", { name: /Walid/ }).first().click();
await click("Documents");
await main.locator("#d-content [role=checkbox]").first().click();
await click("Assessment");
await main.locator("button:visible").filter({ hasText: "To clarify" }).first().click();
await main.getByText("2 / 10", { exact: true }).waitFor();
await page.getByRole("link", { name: "Overview" }).click();
await main.locator("#workload").waitFor();
await page.locator("aside nav a").nth(1).click();
await main.locator("#d-quiz").waitFor();
check("question retained after leaving dossier", await main.getByText("2 / 10", { exact: true }).isVisible());
await click("Prerequisites");
check("one manual check, shared between sections", (await main.locator("#d-content [role=checkbox][aria-checked=true]").count()) === 1);
await page.setViewportSize({ width: 390, height: 844 });
await click("Decision");
await page.getByRole("dialog").waitFor();
check("mobile uses one decision sheet", (await page.getByRole("dialog").count()) === 1);
const sheet = page.getByRole("dialog");
check("no decision preselected", (await sheet.locator("[role=radio][aria-checked=true]").count()) === 0);
await sheet.getByRole("radio", { name: "Decline" }).click();
await sheet.locator("textarea").fill("Unsent decision for this application");
await page.keyboard.press("Escape");
await sheet.waitFor({ state: "hidden" });
await click("Decision");
check("decision draft retained", (await sheet.locator("textarea").inputValue()) === "Unsent decision for this application");
await page.keyboard.press("Escape");
await sheet.waitFor({ state: "hidden" });
await page.getByRole("button", { name: "Nadia K." }).click();
await page.getByRole("menuitem", { name: "Leave the admin session" }).click();
await page.getByRole("heading", { name: "Administration area" }).waitFor();
const stored = await page.evaluate(() => [localStorage.getItem("ethala.admin.session"), JSON.stringify(localStorage)]);
check("sign-out removes admin session, drafts never persisted", !stored[0] && !stored[1].includes("Unsent decision"));
check("no browser errors", page.errors.length === 0, page.errors.join(" "));
await context.close();
await done();
