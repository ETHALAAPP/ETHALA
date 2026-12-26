/* ETHALA 2.0 — one place for one thing.

   An animal is edited in Mes animaux only, and a request is prepared on the
   sitter's profile only: every other screen leads there and is found again as
   it was left. The former addresses still open the right screen. */
import { readFileSync } from "node:fs";
import { ACCOUNT, BASE, check, datesOf, done, isoIn, open, pickDates, publishedSitter, seedState, storedState } from "./lib.mjs";

const pets = [
  { id: "rex", name: "Rex", species: "dog", details: {}, care: {} },
  { id: "mimi", name: "Mimi", species: "cat", details: {}, care: {} },
];
const query = (page) => new URL(page.url()).searchParams;
const path = (page) => new URL(page.url()).pathname;

for (const [width, lang] of [[1440, "fr"], [390, "ar"]]) {
  const words = JSON.parse(readFileSync(new URL(`../src/locales/${lang}.json`, import.meta.url), "utf8"));
  const { page, context } = await open({ lang, viewport: { width, height: 844 }, state: seedState({ account: ACCOUNT, pets }) });
  page.setDefaultTimeout(6000);
  await page.goto(BASE + "/sitters/amina-b?booking=when&care=boarding");
  const panel = page.locator("[data-booking]");
  await pickDates(panel, isoIn(5), isoIn(8));
  check(`${width} the two days are kept`, String(await datesOf(panel)) === String([isoIn(5), isoIn(8)]));
  await panel.locator("[data-continue]").click();
  const rex = panel.getByRole("radio", { name: /Rex/ });
  await rex.waitFor();
  if (!(await rex.isChecked())) await rex.click();
  const url = page.url();
  await panel.getByRole("button", { name: words.request.review.editPet.replace("{{name}}", "Rex") }).click();
  const profile = page.locator("[data-animal-profile]");
  await profile.locator('[data-edit-pet="name"]').waitFor();
  check(`${width} editing opens Mes animaux on that animal`, path(page) === "/" && query(page).get("animal") === "rex", page.url());
  if (width > 1024) {
    const cards = await page.locator("[data-row-id=rex]").boundingBox();
    const sheet = await profile.boundingBox();
    check("the cards move aside and the profile opens beside them", cards.x + cards.width <= sheet.x + 1, JSON.stringify([cards, sheet]));
  }
  await profile.locator('[data-edit-pet="name"]').click();
  await profile.locator('input[maxlength="40"]:visible').fill("Rexy");
  await profile.getByRole("button", { name: words.pets.save, exact: true }).click();
  await page.waitForFunction(() => JSON.parse(localStorage.getItem("nidz.demo")).pets[0].name === "Rexy");
  await profile.getByRole("button", { name: words.home.animals.backToRequest }).last().click();
  await panel.getByRole("radio", { name: /Rexy/ }).waitFor();
  check(`${width} back on the same request, the animal still chosen`, page.url() === url && await panel.getByRole("radio", { name: /Rexy/ }).isChecked(), page.url());
  await panel.locator("nav button").first().click();
  check(`${width} the dates did not move`, String(await datesOf(panel)) === String([isoIn(5), isoIn(8)]), String(await datesOf(panel)));
  check(`${width} no error`, !page.errors.length, page.errors.join(" | "));
  await context.close();
}

/* The former addresses. */
{
  const care = `care=boarding&from=${isoIn(5)}&to=${isoIn(8)}`;
  const { page, context } = await open({ lang: "fr", viewport: { width: 1280, height: 844 }, state: seedState({
    account: ACCOUNT, pets,
    need: { species: "dog", kindId: null, petId: "rex", wilayaCode: "alger", communeCode: "hydra", nearMe: false, dates: { start: isoIn(5), end: isoIn(8) }, careType: "boarding", minPrice: null, maxPrice: null, step: "care", updatedAt: new Date().toISOString() },
  }) });
  page.setDefaultTimeout(6000);
  for (const [from, to] of [
    ["/owner/pets/rex", "/?animal=rex"],
    ["/owner/pets/new", "/?panel=add"],
    ["/owner/request/amina-b", "/sitters/amina-b?booking=when"],
    [`/owner/request/amina-b?${care}`, `/sitters/amina-b?${care}&booking=pet`],
    [`/owner/request/amina-b?${care}&pet=rex`, `/sitters/amina-b?${care}&pet=rex&booking=review`],
    [`/owner/request/amina-b/when?${care}&pet=rex`, `/sitters/amina-b?${care}&pet=rex&booking=when`],
    [`/owner/request/amina-b/verify?${care}`, `/sitters/amina-b?${care}&booking=pet`],
    ["/owner/request/amina-b/sent", "/owner/requests"],
    ["/owner/need/location?pet=rex", "/?pet=rex&intent=search&animal=rex&panel=location"],
    ["/owner/need/publish?pet=rex&intent=publish", "/?pet=rex&intent=publish&animal=rex&panel=publish"],
    ["/owner/need/care", "/?pet=rex&intent=search&animal=rex&panel=care"],
    ["/owner/need/pet", "/"],
    ["/owner/need/unknown", "/"],
    ["/book/anything", "/search"],
    ["/chat/anything", "/messages"],
  ]) {
    await page.goto(BASE + from);
    await page.waitForURL(BASE + to, { timeout: 5000 }).catch(() => {});
    check(`${from} leads to ${to}`, page.url() === BASE + to, page.url());
  }
  await page.goto(BASE + `/owner/request/amina-b?${care}&pet=rex`);
  await page.locator("[data-booking]").getByRole("button", { name: "Envoyer ma demande" }).waitFor();
  check("the former summary opens on the last step", true);
  check("no error on the former addresses", !page.errors.length, page.errors.join(" | "));
  await context.close();
}

/* A care journey left half-way is found again beside its animal's card, with
   the way it was started with. */
{
  const { page, context } = await open({ lang: "fr", viewport: { width: 390, height: 844 }, state: seedState({ account: ACCOUNT, pets }) });
  page.setDefaultTimeout(6000);
  await page.goto(BASE + "/?pet=rex&intent=publish&animal=rex&panel=location");
  await page.evaluate(() => 0);
  const sheet = page.locator("[data-animal-profile]");
  await sheet.waitFor();
  const saved = await storedState(page);
  check("opening the journey writes nothing", !saved.need?.step);
  await context.close();
  const at = new Date().toISOString();
  const second = await open({ lang: "fr", viewport: { width: 390, height: 844 }, state: seedState({ account: ACCOUNT, pets,
    need: { species: "dog", kindId: null, petId: "rex", wilayaCode: "alger", communeCode: "hydra", nearMe: false, dates: null, careType: "boarding", minPrice: null, maxPrice: null, step: "care", intent: "publish", updatedAt: at } }) });
  second.page.setDefaultTimeout(6000);
  await second.page.goto(BASE + "/owner/requests?tab=sent");
  await second.page.locator('a[href*="panel=care"]').first().click();
  await second.page.waitForURL(/panel=care/);
  check("the draft resumes to publish, as it was started", query(second.page).get("intent") === "publish" && query(second.page).get("animal") === "rex");
  await second.page.locator("[data-animal-profile]").getByRole("button", { name: "Continuer", exact: true }).waitFor();
  check("its one action goes on: only the last step says « Publier »", (await second.page.getByRole("button", { name: "Publier ma demande" }).count()) === 0);
  await second.context.close();
}

/* The settings' test tool: a trial request to one's own profile. */
{
  const own = publishedSitter({}, {});
  const { page, context } = await open({ lang: "fr", viewport: { width: 1280, height: 844 }, state: seedState({ account: ACCOUNT, pets, sitter: own }) });
  page.setDefaultTimeout(6000);
  await page.goto(BASE + "/settings/account");
  await page.getByRole("link", { name: "M'adresser une demande d'essai" }).click();
  await page.waitForURL(/\/sitters\/.+booking=when/);
  const panel = page.locator("[data-booking]");
  await panel.getByRole("radio").first().click();
  await pickDates(panel, isoIn(5), isoIn(7)).catch(async () => pickDates(panel, isoIn(5)));
  await panel.locator("[data-continue]").click();
  await panel.getByRole("radio", { name: /Rex/ }).click();
  await panel.locator("[data-continue]").click();
  await panel.getByRole("button", { name: "Envoyer ma demande" }).click();
  await page.waitForFunction(() => JSON.parse(localStorage.getItem("nidz.demo")).requests.length === 1);
  check("the trial request reaches one's own profile", (await storedState(page)).requests[0].sitterId === own.profile.id);
  await page.goto(BASE + `/sitters/${own.profile.id}`);
  await page.getByRole("link", { name: "Modifier mon profil" }).first().waitFor().catch(() => {});
  check("one's own profile still takes no request", (await page.locator("[data-start-booking]").count()) === 0);
  check("no error on the trial request", !page.errors.length, page.errors.join(" | "));
  await context.close();
}
await done();
