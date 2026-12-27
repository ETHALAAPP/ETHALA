/* ETHALA 2.0 — the sitter's profile, divided like « Mes animaux ».

   The list of sections stays; a section opens beside it on a wide screen and
   in a sheet over it on a phone, at the address it always had. With nothing
   open, a wide screen shows the public profile, which answers what was saved. */
import { ACCOUNT, BASE, approvedApplication, check, clean, done, open, publishedSitter, seedState, storedState } from "./lib.mjs";

const HUB = `${BASE}/sitter/profile`;
const WIDE = { width: 1440, height: 900 };
const base = { account: ACCOUNT, capabilities: { owner: true, sitter: true }, activeWorkspace: "sitter" };
const active = seedState({ ...base, sitter: publishedSitter() });
const pending = seedState({ ...base, sitter: { ...publishedSitter({}, { application: { ...approvedApplication(publishedSitter().profile), status: "submitted", approvedVersion: null, identityStatus: "submitted" } }), published: false } });
const draft = seedState({ ...base, sitter: { ...publishedSitter({}, { application: { ...approvedApplication(publishedSitter().profile), status: "draft", approvedVersion: null, quiz: [], versions: [] } }), published: false } });

const path = (page) => new URL(page.url()).pathname;
const at = (page, wanted) => page.waitForFunction((p) => location.pathname === p, wanted);
const row = (page, id) => page.locator(`[data-hub-row="${id}"]`);
const panel = (page) => page.locator("[data-side-panel]");
/** The home section, answered: a garden, no animal of one's own. */
const answerHome = async (page) => {
  await page.getByRole("radio", { name: "Garden" }).click();
  await page.getByRole("radiogroup", { name: "Do any animals live with you?" }).getByRole("radio", { name: "No", exact: true }).click();
  await panel(page).getByRole("button", { name: "Save", exact: true }).click();
};
const focusedRow = (page, id) => page.waitForFunction((wanted) => document.activeElement?.getAttribute("data-hub-row") === wanted, id, { timeout: 3000 }).then(() => true, () => false);

/* 1. Wide: the list and the panel */
{
  const { page } = await open({ viewport: WIDE, state: active });
  await page.goto(HUB);
  await panel(page).waitFor();
  check("wide · with nothing open, the panel shows the public profile", clean(await panel(page).innerText()).includes("This is what owners see."));
  check("wide · its row is marked", (await row(page, "preview").getAttribute("aria-current")) === "true");
  check("wide · no close control on a panel that only shows", (await panel(page).getByRole("button", { name: "Close" }).count()) === 0);

  await row(page, "services").click();
  await at(page, "/sitter/profile/services");
  const title = panel(page).getByRole("heading", { level: 2 }).first();
  await title.waitFor();
  check("wide · a section opens in the panel, the list stays", await row(page, "animals").isVisible());
  check("wide · the page keeps one h1", (await page.locator("h1").count()) === 1);
  check("wide · the open section is the marked row", (await row(page, "services").getAttribute("aria-current")) === "true" && (await row(page, "preview").getAttribute("aria-current")) === null);
  await page.waitForFunction(() => document.activeElement?.closest("[data-side-panel]"));
  check("wide · the focus is in the panel", true);

  await row(page, "limits").click();
  await at(page, "/sitter/profile/limits");
  await page.goBack();
  await at(page, "/sitter/profile");
  check("wide · Back leaves the sections, whichever was open last", path(page) === "/sitter/profile");
  check("wide · and gives the focus back to the row", await focusedRow(page, "limits"));

  await row(page, "services").click();
  await page.getByRole("radio", { name: "Yes" }).first().waitFor();
  await page.getByRole("radio", { name: "Yes" }).first().focus();
  await page.keyboard.press("Escape");
  await at(page, "/sitter/profile");
  check("wide · Escape closes the section", await focusedRow(page, "services"));

  await row(page, "housing").click();
  await answerHome(page);
  await at(page, "/sitter/profile");
  check("wide · saving returns to the list", (await storedState(page)).sitter.profile.housing.outdoor === "garden");
  await page.waitForFunction(() => document.querySelector("[data-side-panel]")?.textContent.includes("Garden"));
  check("wide · the profile beside it already says it", true);
  check("wide · the page itself has not moved", (await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)) <= 0);
  check("wide · no errors", page.errors.length === 0, page.errors.join(" | "));
  await page.context().close();
}

/* 2. A section's own address */
{
  const { page } = await open({ viewport: WIDE, state: active });
  await page.goto(`${HUB}/animals`);
  await panel(page).getByRole("heading", { level: 2 }).first().waitFor();
  check("address · a section opened directly has its list beside it", await row(page, "services").isVisible());
  await panel(page).getByRole("button", { name: "Close" }).click();
  await at(page, "/sitter/profile");
  check("address · closing it shows the profile", clean(await panel(page).innerText()).includes("This is what owners see."));
  await page.goto(`${BASE}/sitter/preview`);
  await panel(page).waitFor();
  check("address · the preview is the panel at rest", (await row(page, "preview").getAttribute("aria-current")) === "true");
  await page.context().close();
}

/* 3. The application: what stands beside it, then its steps */
{
  const { page } = await open({ viewport: WIDE, state: draft });
  await page.goto(HUB);
  await panel(page).getByRole("heading", { name: "How it works" }).waitFor();
  check("application · before there is a profile, the panel shows the path", true);
  await row(page, "next").click();
  await at(page, "/sitter/apply/quiz");
  await panel(page).getByRole("button", { name: "Start" }).click();
  await panel(page).locator("textarea").first().fill("A calm answer, written in full, about how I would look after an animal.");
  check("application · the assessment is written beside the list", await row(page, "quiz").isVisible());
  await page.waitForTimeout(400);
  await page.reload();
  await panel(page).locator("textarea").first().waitFor();
  check("application · what was typed survives a reload", (await panel(page).locator("textarea").first().inputValue()).startsWith("A calm answer"));
  await page.keyboard.press("Escape");
  check("application · no errors", page.errors.length === 0, page.errors.join(" | "));
  await page.context().close();
}

/* 4. Phone and tablet: the same sections in a sheet */
for (const viewport of [{ width: 390, height: 844 }, { width: 768, height: 1024 }]) {
  const { page } = await open({ viewport, state: active });
  const name = `${viewport.width}`;
  await page.goto(HUB);
  await row(page, "services").waitFor();
  check(`${name} · nothing covers the list at rest`, (await panel(page).count()) === 0);
  await row(page, "experience").click();
  await at(page, "/sitter/profile/experience");
  await panel(page).getByRole("heading", { level: 2 }).first().waitFor();
  await page.waitForFunction(() => { const el = document.querySelector("[data-sheet]"); return el && !el.getAnimations().length; });
  const box = await panel(page).boundingBox();
  check(`${name} · the section rises from the bottom edge`, Math.abs(box.y + box.height - viewport.height) <= 1 && box.y > 40, JSON.stringify(box));
  await page.goBack();
  await panel(page).waitFor({ state: "detached" });
  check(`${name} · Back closes it`, path(page) === "/sitter/profile");
  check(`${name} · the row has the focus again`, await focusedRow(page, "experience"));
  await row(page, "housing").click();
  await answerHome(page);
  await panel(page).waitFor({ state: "detached" });
  check(`${name} · saving closes it`, (await storedState(page)).sitter.profile.housing.outdoor === "garden" && path(page) === "/sitter/profile");
  await row(page, "preview").click();
  /* Another home is read again by the team first: the profile says it is not public meanwhile. */
  await panel(page).getByText("This profile is not public").waitFor();
  await panel(page).getByRole("button", { name: "Close" }).click();
  await panel(page).waitFor({ state: "detached" });
  check(`${name} · the preview opens and closes the same way`, path(page) === "/sitter/profile" && (await focusedRow(page, "preview")));
  check(`${name} · no errors`, page.errors.length === 0, page.errors.join(" | "));
  await page.context().close();
}

/* 5. Under review, in Arabic: nothing overflows, nothing is raw */
for (const viewport of [WIDE, { width: 390, height: 844 }, { width: 320, height: 640 }]) {
  const { page } = await open({ viewport, lang: "ar", state: pending });
  await page.goto(HUB);
  await row(page, "services").waitFor();
  const over = () => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  const raw = () => page.evaluate(() => /\b(admission|sitterFlow|ethala14|profile)\.[a-zA-Z.]+/.test(document.body.innerText));
  check(`ar ${viewport.width} · hub`, (await over()) <= 0 && !(await raw()));
  await row(page, "services").click();
  await panel(page).getByRole("heading", { level: 2 }).first().waitFor();
  check(`ar ${viewport.width} · section`, (await over()) <= 0 && !(await raw()));
  if (viewport === WIDE) {
    const [list, side] = [await row(page, "services").boundingBox(), await panel(page).boundingBox()];
    check("ar · the panel is on the left of the list", side.x + side.width <= list.x);
  }
  await page.context().close();
}

await done();
