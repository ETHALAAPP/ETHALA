/* ETHALA 2.0 — the second audit, as decided (docs/ETHALA-2.0-DESIGN-SYSTEM.md):
   where the results are, one missing answer after another, a care asked for
   again, dates in one tap, a refusal in one sentence, one way to write, and a
   heart on pet-sitters. */
import { readFileSync } from "node:fs";
import { ACCOUNT, BASE, check, clean, datesOf, done, isoIn, open, publishedSitter, seedState, storedState } from "./lib.mjs";

const fr = JSON.parse(readFileSync(new URL("../src/locales/fr.json", import.meta.url), "utf8"));
const pets = [
  { id: "rex", name: "Rex", species: "dog", details: {}, care: {} },
  { id: "mimi", name: "Mimi", species: "cat", details: {}, care: {} },
];
const owner = (extra = {}) => seedState({ account: ACCOUNT, pets, ...extra });
const phone = { width: 390, height: 844 }, desk = { width: 1440, height: 900 };
const text = async (locator) => clean(await locator.innerText()).replace(/\s+/g, " ").trim();
const start = async (options) => {
  const session = await open({ lang: "fr", ...options });
  session.page.setDefaultTimeout(7000);
  return session;
};
const finish = async (label, { page, context }) => {
  check(`${label}: no error`, !page.errors.length, page.errors.join(" | "));
  await context.close();
};

/* ---------------------------------------------------------------- E1 */
{
  const s = await start({ state: owner() });
  const status = s.page.locator("p[role=status]").first();
  await s.page.goto(BASE + "/?view=explore&wilaya=tamanrasset");
  const nobody = await text(status);
  check("E1 nobody in the wilaya asked for is said first, then where they are", /^Personne à Tamanrasset ?, 8 pet-sitters ailleurs, du plus proche/.test(nobody), nobody);
  await s.page.goto(BASE + "/?view=explore&wilaya=alger");
  const some = await text(status);
  const [here, away] = [...some.matchAll(/\d+/g)].map(Number);
  check("E1 those there, then those elsewhere", / à Alger /.test(some) && here + away === (await s.page.locator("[data-row-id]").count()), some);
  await finish("E1", s);
}

/* ---------------------------------------------------------------- E8 */
for (const [viewport, reducedMotion] of [[phone], [desk], [phone, "reduce"]]) {
  const label = `E8 ${viewport.width}${reducedMotion ? " reduced" : ""}`;
  const s = await start({ viewport, reducedMotion, state: owner() });
  const { page } = s;
  await page.goto(BASE + "/?view=explore");
  const card = page.locator("[data-row-id][data-current]").first();
  const id = await card.getAttribute("data-row-id");
  const heart = page.locator(`[data-row-id="${id}"] [data-favorite]`);
  const box = await heart.boundingBox(), sheet = await card.locator("article").boundingBox();
  check(`${label}: a 44px heart in the card's top corner`, Math.min(box.width, box.height) >= 43.5 && box.y - sheet.y < 12 && sheet.x + sheet.width - (box.x + box.width) < 12, JSON.stringify([box, sheet]));
  const [moving] = await heart.evaluate(async (node) => {
    node.click();
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    return [node.getAnimations({ subtree: true }).filter((a) => !(a instanceof CSSTransition)).length];
  });
  check(`${label}: ${reducedMotion ? "only its colour changes" : "it plays"}`, reducedMotion ? moving === 0 : moving >= 2, String(moving));
  check(`${label}: it is on, and kept`, (await heart.getAttribute("aria-pressed")) === "true" && (await storedState(page)).favoriteSitters.join() === id);
  await page.waitForTimeout(500);
  const [stroke, fill] = await heart.locator("svg").evaluate((n) => [getComputedStyle(n).color, getComputedStyle(n).fill]);
  check(`${label}: filled with its own colour`, stroke === fill, `${stroke} ${fill}`);
  check(`${label}: the card is still the one in front, the profile was not opened`, (await card.getAttribute("data-row-id")) === id && new URL(page.url()).pathname === "/");
  await page.reload();
  check(`${label}: still on after a reload`, (await heart.getAttribute("aria-pressed")) === "true");

  /* The filter, and a slip of the finger inside it. */
  await page.getByRole("button", { name: /^Filtres/ }).first().click();
  await page.getByRole("switch", { name: fr.favorites.only }).click();
  await page.getByRole("button", { name: /Afficher 1 résultat/ }).click();
  await page.waitForURL(/saved=1/);
  check(`${label}: the filter shows those alone`, (await page.locator("[data-row-id]").count()) === 1 && (await page.locator("[data-row-id]").getAttribute("data-row-id")) === id);
  await heart.click();
  check(`${label}: taken back, the card stays to be corrected`, (await heart.getAttribute("aria-pressed")) === "false" && (await storedState(page)).favoriteSitters.length === 0);
  await heart.click();

  /* The same heart on the profile. */
  await page.goto(`${BASE}/sitters/${id}`);
  const same = page.locator("[data-profile-id] [data-favorite]");
  check(`${label}: the profile has the same heart`, (await same.getAttribute("aria-pressed")) === "true");
  await same.click();
  check(`${label}: and takes it back`, (await storedState(page)).favoriteSitters.length === 0);
  await finish(label, s);
}
{
  const s = await start({ state: null });
  await s.page.goto(BASE + "/sitters/amina-b");
  await s.page.locator("[data-profile-id]").waitFor();
  check("E8 nobody signed in: no heart", (await s.page.locator("[data-favorite]").count()) === 0);
  await finish("E8 visitor", s);
}

/* ---------------------------------------------------------------- F2 */
{
  const s = await start({ state: owner() });
  const { page } = s;
  await page.goto(BASE + "/sitters/amina-b?species=dog&pet=rex");
  await page.evaluate(() => { navigator.share = undefined; Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: async (v) => { window.__copied = v; } } }); });
  const share = page.locator("[data-share]");
  await share.click();
  await page.waitForFunction(() => window.__copied);
  check("F2 the link copied is the profile's own, without what was searched", (await page.evaluate(() => window.__copied)) === new URL("/sitters/amina-b", BASE).href, await page.evaluate(() => window.__copied));
  await page.waitForTimeout(500);
  check("F2 the button says so in its place", (await text(share)).startsWith(fr.share.copied), await text(share));
  await page.evaluate(() => { navigator.share = async (data) => { window.__shared = data; }; });
  await share.click();
  check("F2 the device's own sheet is used when there is one", (await page.evaluate(() => window.__shared?.url)) === new URL("/sitters/amina-b", BASE).href);
  await finish("F2", s);
}

/* ---------------------------------------------------------------- E3, E4 */
const care = (extra) => ({ id: "r1", createdAt: `${isoIn(-9)}T10:00:00.000Z`, sitterId: "amina-b", pet: { ...pets[0], care: undefined }, careType: "boarding", dates: { start: isoIn(-6), end: isoIn(-3) }, communeCode: "hydra", ownerName: "Lina K.", displayedRate: { amount: 1200, careType: "boarding" }, status: "accepted", respondedAt: `${isoIn(-8)}T10:00:00.000Z`, ...extra });
{
  const need = { species: "dog", kindId: null, petId: "rex", wilayaCode: "alger", communeCode: "hydra", nearMe: false, dates: { start: isoIn(30), end: isoIn(32) }, careType: "walk", minPrice: null, maxPrice: null };
  const s = await start({ state: owner({ need, requests: [care({ completion: { confirmedAt: `${isoIn(-2)}T10:00:00.000Z`, review: null } })], requestDraft: { sitterId: "amina-b", search: "care=walk&from=2020-01-01&booking=when", petHandoff: null, updatedAt: "2026-01-01T00:00:00.000Z" } }) });
  const { page } = s;
  await page.goto(BASE + "/owner/requests/r1");
  await page.locator("[data-ask-again]").click();
  const panel = page.locator("[data-booking]");
  await panel.locator("[data-date-field=start]").waitFor();
  check("E3 the same service, and no date carried from elsewhere", String(await datesOf(panel)) === String(["", ""]) && await panel.getByRole("radio", { name: /Garde chez/ }).isChecked(), String(await datesOf(panel)));
  await panel.locator("[data-date-field=start]").click();
  await panel.locator("[data-quick-dates=week]").click();
  check("E4 seven days in one tap, and the calendar stays open on them", String(await datesOf(panel)) === String([isoIn(0), isoIn(6)]) && await panel.locator(`button[data-iso="${isoIn(0)}"]`).isVisible(), String(await datesOf(panel)));
  await panel.locator("[data-quick-dates=today]").click();
  check("E4 today", String(await datesOf(panel)) === String([isoIn(0), isoIn(0)]));
  await panel.locator(`[data-quick-dates=week]`).click();
  await panel.locator("[data-continue]").click();
  const draft = async () => new URLSearchParams((await storedState(page)).requestDraft.search);
  await page.waitForFunction(() => /booking=review/.test(JSON.parse(localStorage.getItem("nidz.demo")).requestDraft.search)).catch(() => {});
  check("E3 the dates were the only question: the request is ready to read", (await draft()).get("booking") === "review" && (await draft()).get("pet") === "rex", String(await draft()));
  await finish("E3", s);
}
{
  const s = await start({ state: owner({ requests: [care()] }) });
  await s.page.goto(BASE + "/owner/requests/r1");
  await s.page.locator(".relation-hero").waitFor();
  check("E3 not before the care is confirmed as done", (await s.page.locator("[data-ask-again]").count()) === 0);
  await finish("E3 not done", s);
}

/* ---------------------------------------------------------------- E2 */
for (const viewport of [phone, desk]) {
  const s = await start({ viewport, state: owner({ pets: [{ ...pets[0], incomplete: true }] }) });
  const { page } = s;
  await page.goto(BASE + "/");
  await page.locator("[data-fill-sheet]").first().click();
  const sheet = page.locator("[data-animal-profile]");
  await sheet.waitFor();
  const seen = [];
  const skip = page.getByRole("button", { name: fr.pets.fill.skip, exact: true });
  for (let i = 0; i < 30 && (await skip.count()); i++) {
    seen.push(await sheet.locator("[data-edit-pet][aria-expanded=true]").getAttribute("data-edit-pet"));
    await skip.click();
    await page.waitForTimeout(80);
  }
  check(`E2 ${viewport.width}: each missing answer is opened once, in order, and it ends`, seen.length > 3 && new Set(seen).size === seen.length && (await skip.count()) === 0, seen.join());
  check(`E2 ${viewport.width}: back on the sheet itself`, !new URL(page.url()).searchParams.has("fill") && new URL(page.url()).searchParams.get("animal") === "rex", page.url());
  await finish(`E2 ${viewport.width}`, s);
}

/* ---------------------------------------------------------------- D1, D2 */
const both = (extra) => seedState({ account: ACCOUNT, capabilities: { owner: true, sitter: true }, activeWorkspace: "sitter", pets, sitter: publishedSitter(), ...extra });
const post = (extra) => ({ id: "p1", createdAt: `${isoIn(-1)}T10:00:00.000Z`, updatedAt: `${isoIn(-1)}T10:00:00.000Z`, pet: { ...pets[0], care: undefined }, petId: "x", careType: "boarding", dates: { start: isoIn(8), end: isoIn(11) }, wilayaCode: "alger", communeCode: "hydra", ownerName: "Samir K.", status: "open", acceptedProposalId: null, isDemoFixture: false, ...extra });
for (const viewport of [phone, desk]) {
  const s = await start({ viewport, state: both({ posts: [post({ pet: { id: "x", name: "Neige", species: "rabbit", details: {} } })] }) });
  const { page } = s;
  await page.goto(BASE + "/sitter/posts/p1");
  const notice = page.locator("[data-panel-notice]");
  await notice.waitFor();
  check(`D1 ${viewport.width}: the reason in one sentence`, (await notice.locator("p").count()) === 1 && (await text(notice.locator("p"))) === `${fr.compat.sitter.incompatible.category}.`, await text(notice));
  check(`D1 ${viewport.width}: no step, no link, no button`, (await notice.locator("a, button, ol, li").count()) === 0 && (await page.locator(".booking-steps").count()) === 0);
  check(`D1 ${viewport.width}: it is read without scrolling`, (await notice.boundingBox()).y < 300);
  await finish(`D1 ${viewport.width}`, s);
}
{
  const s = await start({ state: both({ activeWorkspace: "owner", requests: [care({ id: "r2", sitterId: "sitter-local", status: "pending", respondedAt: null, dates: { start: isoIn(5), end: isoIn(7) } })] }) });
  const { page } = s;
  await page.goto(BASE + "/owner/requests/r2");
  await page.locator(".relation-hero").waitFor();
  check("D2 « Écrire » is the only way to write", (await page.getByRole("link", { name: fr.tracking.message }).count()) === 1 && (await page.getByRole("button", { name: fr.clarify.ask }).count()) === 0);
  const hero = await text(page.locator(".relation-hero"));
  check("D2 the note stands under the price it explains", hero.includes(`par nuit ${clean(fr.tracking.rateNote)}`), hero);
  await finish("D2", s);
}
{
  const s = await start({ state: both({ activeWorkspace: "owner", requests: [care({ id: "r3", sitterId: "sitter-local", status: "pending", respondedAt: null, dates: { start: isoIn(5), end: isoIn(7) }, thread: [{ id: "q", author: "sitter", text: "Rex a-t-il déjà dormi ailleurs ?", createdAt: `${isoIn(-1)}T10:00:00.000Z` }] })] }) });
  const { page } = s;
  await page.goto(BASE + "/owner/requests/r3");
  await page.getByRole("button", { name: fr.clarify.reply }).click();
  await page.locator("textarea").first().fill("Oui, une fois.");
  await page.getByRole("button", { name: fr.clarify.add }).click();
  await page.waitForFunction(() => JSON.parse(localStorage.getItem("nidz.demo")).requests[0].thread.length === 2);
  check("D2 a question asked can still be answered, once", (await page.getByRole("button", { name: fr.clarify.reply }).count()) === 0);
  await finish("D2 question", s);
}

/* ---------------------------------------------------------------- E5 */
{
  const s = await start({ state: both() });
  const { page } = s;
  await page.goto(BASE + "/sitter/profile/experience");
  const rows = page.locator("[data-situation]");
  await rows.first().waitFor();
  await page.getByRole("checkbox", { name: fr.speciesPlural.dog, exact: true }).click();
  for (let i = 0; i < (await rows.count()); i++) await rows.nth(i).getByRole("radio", { name: i === 1 ? "Non" : "Oui", exact: true }).click();
  check("E5 « déjà fait » is asked only of what is accepted", (await rows.nth(1).getByRole("checkbox").count()) === 0 || !(await rows.nth(1).getByRole("checkbox").isVisible()));
  await rows.nth(0).getByRole("checkbox").click();
  await page.getByRole("button", { name: fr.sitterSections.save, exact: true }).click();
  const names = await rows.evaluateAll((all) => all.map((n) => n.dataset.situation)).catch(() => []);
  await page.waitForFunction(() => Object.values(JSON.parse(localStorage.getItem("nidz.demo")).sitter.profile.accepts ?? {}).filter((v) => v === "no").length === 1);
  const { accepts, experience } = (await storedState(page)).sitter.profile;
  const [a, b, c] = names.length ? names : ["puppiesKittens", "seniors", "reactiveAnimals"];
  check("E5 the three answers are stored as before", accepts[a] === "yes" && experience[a] === "yes" && accepts[b] === "no" && accepts[c] === "yes" && experience[c] === "notEncountered", JSON.stringify([accepts, experience]));
  await finish("E5", s);
}

await done();
