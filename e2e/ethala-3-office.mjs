import { ACCOUNT, BASE, check, done, open, seedState } from "./lib.mjs";

const { page, context } = await open({
  state: seedState({ account: ACCOUNT, capabilities: { owner: true, sitter: false } }),
  viewport: { width: 1366, height: 840 },
});
await context.addInitScript(() =>
  localStorage.setItem("ethala.admin.session", JSON.stringify({ adminId: "admin-nadia", since: "2026-01-01" })),
);
page.setDefaultTimeout(8000);
await page.goto(BASE + "/admin/users");
await page
  .getByRole("button", { name: /Lina Kaci/ })
  .first()
  .click();
const dialog = page.getByRole("dialog");
await dialog.getByRole("button", { name: "Message", exact: true }).first().click();
async function send(container, text) {
  await container.locator("textarea").fill(text);
  await container.locator('button[type="submit"]').click();
  await container.getByText(text, { exact: true }).last().waitFor();
}
await send(dialog, "A question about your account");
await page.keyboard.press("Escape");
await page.goto(BASE + "/messages");
await page
  .getByRole("link", { name: /ETHALA Administration/ })
  .first()
  .click();
await page.getByText("A question about your account", { exact: true }).last().waitFor();
check("office thread visible to local user", (await page.locator("textarea").count()) === 1);
await send(page, "Thanks for asking");
await page.goto(BASE + "/admin/messages");
await page
  .getByRole("button", { name: /Lina Kaci/ })
  .first()
  .click();
const data = await page.evaluate(() => JSON.parse(localStorage.getItem("nidz.demo")));
const threads = Object.values(data.office);
check(
  "one account, one thread with distinct authors",
  threads.length === 1 && threads[0].messages.map((m) => m.adminId).join(",") === "admin-nadia,",
);
check("no private threads touched", data.conversations.length === 0);
check("no browser errors", page.errors.length === 0, page.errors.join(" "));
await context.close();
await done();
