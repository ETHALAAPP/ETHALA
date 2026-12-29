import { ACCOUNT, BASE, check, done, open, seedState } from "./lib.mjs";
const { page, context } = await open({
  viewport: { width: 1440, height: 900 },
  state: seedState({ account: ACCOUNT }),
  reducedMotion: "reduce",
});
await context.addInitScript(() =>
  localStorage.setItem("ethala.admin.session", JSON.stringify({ adminId: "admin-nadia", since: "2026-03-01" })),
);
await page.goto(BASE + "/admin/applications");
const main = page.locator("#admin-main");
const button = (name) => main.getByRole("button", { name, exact: true }).first();
const keys = (key) => page.keyboard.press(key);
const search = main.getByRole("searchbox");
await keys("/");
check("slash focuses search", await search.evaluate((el) => el === document.activeElement));
await keys("j");
check("typing stays in the search", (await search.inputValue()) === "j");
await search.fill("");
await search.blur();
await keys("?");
const dialog = page.getByRole("dialog");
await dialog.waitFor();
check("registry explains global and answer shortcuts", (await dialog.locator("kbd").count()) === 11);
await keys("Escape");
await dialog.waitFor({ state: "hidden" });
await keys("Control+k");
await dialog.getByRole("searchbox").fill("Constantine");
await dialog.getByRole("link", { name: /Walid/ }).click();
await main.locator("#d-content").waitFor();
const file = page.url();
await keys("/");
await dialog.waitFor();
check("slash opens global search outside lists", await dialog.getByRole("searchbox").isVisible());
await keys("Escape");
await dialog.waitFor({ state: "hidden" });
check("single list of blockers", (await main.getByText("Approval blockers", { exact: true }).count()) === 1);
await keys("j");
await page.waitForFunction((before) => location.href !== before, file);
await keys("k");
await page.waitForURL(file);
const note = main.getByLabel("Internal note");
await note.fill("Test note for the review team");
await button("Save note").click();
await page.reload();
check("internal note survives reload", (await note.inputValue()) === "Test note for the review team");
await button("Assessment").click();
const counter = (i) => main.getByText(i + " / 10", { exact: true });
await counter(1).waitFor();
await keys("ArrowRight");
await counter(2).waitFor();
await keys("ArrowLeft");
await counter(1).waitFor();
await page.evaluate(() => {
  const real = Storage.prototype.setItem;
  Storage.prototype.setItem = function (key, value) {
    if (key === "nidz.demo") throw new DOMException("quota", "QuotaExceededError");
    return real.call(this, key, value);
  };
  window.restoreWrites = () => (Storage.prototype.setItem = real);
});
await keys("1");
const retry = main.getByRole("button", { name: "Try again" }).first();
await retry.waitFor();
check("failed write stays on question", await counter(1).isVisible());
await page.evaluate(() => window.restoreWrites());
await retry.click();
await counter(2).waitFor();
await keys("2");
await counter(3).waitFor();
await keys("3");
await counter(4).waitFor();
check("marks advance to the next unread answer", await counter(4).isVisible());
await main.getByRole("radio", { name: "Decline" }).click();
await button("Animal welfare").click();
const reason = main.getByLabel("Reason, as the sitter will read it");
check("preset stays editable", !!(await reason.inputValue()) && !(await page.getByRole("alertdialog").count()));
await reason.fill("Fictional manual decision after reading the application.");
await button("Confirm decline").click();
const alert = page.getByRole("alertdialog");
await alert.waitFor();
await keys("j");
check("shortcut inactive during confirmation", page.url() === file);
await alert.getByRole("button", { name: "Confirm decline" }).click();
await main.getByRole("link", { name: /Next application/ }).waitFor();
check("next link follows a confirmed decision", await main.getByText(/Remaining 2/).isVisible());
await page.goto(BASE + "/admin/settings");
await main.getByRole("switch", { name: "Enable shortcuts" }).click();
await page.reload();
await keys("?");
check(
  "disabled shortcuts stay disabled",
  !(await dialog.count()) && (await main.getByRole("switch", { name: "Enable shortcuts" }).getAttribute("aria-checked")) === "false",
);
check("no browser errors", !page.errors.length, page.errors.join(" ").slice(0, 200));
await context.close();
await done();
