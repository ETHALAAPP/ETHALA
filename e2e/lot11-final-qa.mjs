/* Audit 1.3 LOT 11 — the two journeys end to end, through the real UI, from
   a fresh browser, in French at 390×844. Screenshots go to $QA_SHOTS when set.
   Rewritten for Nidz 1.7: the account is opened first (welcome → sign-up →
   first choice), the animal journey has its own steps (animal, breed, name,
   needs, place, care), dog sizes are gone (§9), the sitter space opens on
   the feed and the test tools sit in Paramètres › Gestion du compte. The
   checks keep the 1.3 intent: same sitter, same animal, same dates from
   search to sent request; a question changes no status; a decision does. */
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { BASE, check, clean, completeCareDetails, createAnimal, done, frontCard, isoIn, open, pickCombobox, publishedSitter, storedState, signUp, pickDates, placeWay } from "./lib.mjs";

const SHOTS = process.env.QA_SHOTS ?? null;
if (SHOTS) mkdirSync(SHOTS, { recursive: true });
let n = 0;
const shot = async (page, name) => {
  if (SHOTS) await page.screenshot({ path: join(SHOTS, `${String(++n).padStart(2, "0")}-${name}.png`), fullPage: false });
};
/* Updated 2026-12-28: the page a profile was opened from is kept under it, unseen; the title is the one that shows. */
const h1 = async (page) => clean(await page.locator("h1").filter({ visible: true }).first().innerText());
const main = async (page) => clean(await page.locator("main").innerText());
/* Updated in ETHALA 2.0: the phone's tabs are symbols; their words are their
   accessible names. */
const tab = (page, label) => page.locator(`nav.md\\:hidden a[aria-label^="${label}"]`);
const continuer = (page) => page.getByRole("button", { name: "Continuer", exact: true });
/* Go to a space through Compte: the row is a button when the space is not the
   current one, and a plain "current" row when it already is. */
async function toSpace(page, space) {
  await page.goto(`${BASE}/account`);
  const label = space === "sitter" ? /Espace pet-sitter/ : /Espace propriétaire/;
  const button = page.getByRole("button", { name: label });
  if (await button.count()) {
    await button.click();
    await page.waitForURL(space === "sitter" ? /\/sitter\/feed/ : (u) => u.pathname === "/");
  }
  if (space === "sitter") await page.goto(`${BASE}/sitter/requests`);
}
/* Updated in ETHALA 2.0: Received is a list of cards; the request is answered
   on its own sheet, inside Demandes. */
async function openReceived(page, id) {
  await page.goto(`${BASE}/sitter/requests?tab=received&open=${encodeURIComponent(`request:${id}`)}`);
  await page.locator(`[data-request-detail="${id}"]`).waitFor();
}

const { page, context } = await open({ lang: "fr", viewport: { width: 390, height: 844 } });

/* ======================================================= ACCOUNT FIRST */
await page.goto(`${BASE}/`);
await page.waitForURL(/\/welcome/);
await shot(page, "accueil");
await page.getByRole("link", { name: "Faire garder mon animal" }).click();
/* Updated in ETHALA 2.0: the number is a step of the one sign-up journey,
   no longer a way of signing up by itself. */
await signUp(page, {
  lang: "fr",
  atName: async (next) => {
    await page.getByLabel("Prénom").fill("Lina");
    await next.click();
    check("ACCOUNT: a missing last name is named and the first name kept", (await page.getByRole("alert").count()) > 0 && (await page.getByLabel("Prénom").inputValue()) === "Lina");
  },
});
/* Updated: an opened account lands on Accueil; the animal is added in its
   step panel, and its card carries the two ways to find care. */
await page.waitForURL((u) => u.pathname === "/");
check("ACCOUNT: opened and signed in", (await storedState(page)).signedIn === true);
await page.getByRole("link", { name: "Ajouter un animal" }).filter({ visible: true }).first().click();
await createAnimal(page, { name: "Milo", species: "Chien" });
await page.waitForURL((u) => !u.searchParams.has("panel"));
await page.keyboard.press("Escape");
await page.getByRole("link", { name: /Trouver un pet-sitter/ }).filter({ visible: true }).first().click();
await placeWay(page, "administrative");
await pickCombobox(page, "Wilaya", "Alger");
/* Updated: a place given by hand needs its commune. */
await pickCombobox(page, "Commune", "Hydra");
await continuer(page).click();
await page.waitForURL(/panel=care/);
await page.getByRole("radio", { name: /Garde chez le pet-sitter/ }).click();
await pickDates(page, isoIn(4), isoIn(7));
await page.getByRole("button", { name: "Voir les pet-sitters" }).click();
await page.waitForURL(/view=explore/);
await shot(page, "resultats-chien");
const results = (await page.locator("main ul[role=list] > li h2").allInnerTexts()).map(clean);
check("OWNER: a dog in Algiers, boarding → Amina among the results, nearest first", results.includes("Amina B.") && /Les plus proches/i.test(await page.locator("main p[aria-live]").textContent()), results.join(", "));
check("OWNER: no dog size anywhere in the results", !/(petits|moyens|grands) chiens/i.test(await main(page)));

await (await frontCard(page, "Amina B.")).getByRole("link", { name: /Voir le profil/ }).click();
await page.waitForURL(/\/sitters\/amina-b/);
/* Updated 2026-12-28: the address comes first; the profile is made ready, and then shown. */
await page.locator("[data-profile-id]:not([data-beside] *)").waitFor();
await shot(page, "profil-amina");
/* Updated in the pre-beta: Amina asks for a recent antiparasitic treatment and
   Milo's sheet says nothing about it, so the profile says what is left to
   confirm instead of « Bien adapté à Milo ». */
check("OWNER: Amina's profile says what is to be confirmed for Milo", (await main(page)).includes("Exige un traitement antiparasitaire de moins de 3 mois : indiquez sa date") && !(await main(page)).includes("Bien adapté à Milo"));
await page.getByRole("link", { name: "Demander une garde" }).filter({ visible: true }).click();
const booking = page.locator("[data-booking]");
await booking.locator("[data-continue]").click();
check("OWNER: same animal, service and dates", (await booking.getByRole("radio", { name: /Milo/ }).isChecked()) && new URL(page.url()).searchParams.get("from") === isoIn(4) && new URL(page.url()).searchParams.get("care") === "boarding");
/* Pre-beta: the care details are asked once, before the first request. */
await completeCareDetails(page);
await booking.locator("[data-continue]").click();
await shot(page, "recapitulatif-amina");
check("OWNER: same sitter, profile and review", (await h1(page)) === "Amina B." && (await booking.innerText()).includes("Amina B."));
await page.getByRole("button", { name: "Envoyer ma demande" }).click();
await booking.locator("[data-success]").waitFor();
await shot(page, "demande-envoyee");
check("OWNER: saved request without local disclaimer", /Demande enregistrée/.test(await booking.innerText()) && !/démo|aucun pet-sitter/i.test(await booking.innerText()));
await page.getByRole("link", { name: "Voir ma demande" }).click();
await page.waitForURL(/\/owner\/requests\/req-/);
check("OWNER: request detail shows « En attente »", (await main(page)).includes("En attente"));
/* Updated: one request's sheet is a focus screen — Back, and no bar. */
check("OWNER: the request's sheet draws no main navigation", (await tab(page, "Demandes").count()) === 0);
await page.goto(`${BASE}/`);
await tab(page, "Demandes").click();
await page.waitForURL(/\/owner\/requests/);
await page.getByRole("tab", { name: /Envoyées/ }).click();
/* Updated in ETHALA 2.0: a card names the animal, then the sitter. */
const sentTo = (name) => page.locator("main a, main li").filter({ hasText: "Milo" }).filter({ hasText: name });
check("OWNER: Envoyées lists Milo and Amina B. on one card", (await sentTo("Amina B.").count()) > 0);

/* =========================================================== SITTER */
await tab(page, "Compte").click();
await page.waitForURL(/\/account/);
await page.getByRole("link", { name: /Espace pet-sitter/ }).or(page.getByRole("button", { name: /Espace pet-sitter/ })).first().click();
await page.waitForURL(/\/sitter\/start/);
/* Updated in ETHALA 1.5: the entrance says what it opens — the application. */
await page.getByRole("link", { name: "Commencer ma candidature" }).or(page.getByRole("button", { name: "Commencer ma candidature" })).first().click();
/* Updated in ETHALA 1.2: the application opens on the LEGAL identity, which
   is private and never taken from the account's display name. */
await page.waitForURL(/\/sitter\/apply\/quiz/);
check("SITTER: « Commencer ma candidature » opens the assessment", page.url().endsWith("/sitter/apply/quiz"));
/* Updated in ETHALA 1.2: the whole admission path (general information,
   profile, quiz, specimens, submission, the admin's review) is covered by
   lot19. Here the account's own profile arrives APPROVED by a fictional
   administrator, so the rest of this journey — a request received, a local
   question, an acceptance — is checked exactly as before.
   Retired in ETHALA 1.2, with their reason: « the account's name and phone
   are not asked again » (/sitter/join is gone), « Pour publier » and
   « Enrichir mon profil », « 4 sur 4 », « Publier mon profil » and
   « published locally » (no self-publication exists). */
await page.evaluate((sitter) => {
  const s = JSON.parse(localStorage.getItem("nidz.demo"));
  s.sitter = sitter;
  s.capabilities = { ...s.capabilities, sitter: true };
  localStorage.setItem("nidz.demo", JSON.stringify(s));
}, publishedSitter({
  headline: { fr: "Je promène les chiens à Hydra.", en: "Je promène les chiens à Hydra.", ar: "Je promène les chiens à Hydra." },
  services: ["walk"],
  rates: { walk: 500 },
  serviceDurations: { walk: 45 },
  housing: { type: null, outdoor: null, residentPets: [], canSeparateAnimals: "unknown", conditions: null },
}));
await page.goto(`${BASE}/sitter/profile`);
await shot(page, "tableau-de-bord-sitter");
check("SITTER: the dashboard says the application is approved", /acceptée|approuvée/i.test(await main(page)));
await page.goto(`${BASE}/sitter/preview`);
await shot(page, "apercu");
const walk = await page.locator(".profile-service:has([data-service=walk])").innerText();
check("SITTER: preview shows the walking rate and unit", /Promenade[\s\S]*500\s?DA\s*\/(?:promenade|\d+\s*min)/.test(walk), walk);

/* A request reaches the sitter: through the separated test tool. */
await page.goto(`${BASE}/settings/account`);
await page.getByRole("link", { name: "M'adresser une demande d'essai" }).click();
/* Updated in ETHALA 2.0: a request is prepared on the sitter's profile. */
await page.waitForURL(/booking=when/);
await page.getByRole("radio", { name: /Promenade/ }).click();
await pickDates(booking, isoIn(6));
await booking.locator("[data-continue]").click();
await booking.getByRole("radio", { name: /Milo/ }).waitFor();
await booking.locator("[data-continue]").click();
await page.getByRole("button", { name: "Envoyer ma demande" }).click();
await booking.locator("[data-success]").waitFor();

await toSpace(page, "sitter");
check("SITTER: the request is received", (await main(page)).includes("Milo"));
const received = (await storedState(page)).requests.find((r) => r.sitterId === "sitter-local");
await openReceived(page, received.id);
await page.getByRole("button", { name: "Poser une question" }).click();
await page.getByRole("button", { name: /Pourrions-nous nous rencontrer/ }).click();
await page.getByRole("button", { name: "Ajouter à la demande" }).click();
await shot(page, "question-locale");
let st = await storedState(page);
const selfReq = st.requests.find((r) => r.sitterId === st.sitter.profile.id);
check("SITTER: local question added, request still « En attente »", selfReq.thread.length === 1 && selfReq.status === "pending");

await toSpace(page, "owner");
await tab(page, "Demandes").click();
await page.waitForURL(/\/owner\/requests/);
await page.getByRole("tab", { name: /Envoyées/ }).click();
check("OWNER: « Une question pour vous » on the list", (await main(page)).includes("Une question pour vous"));
await page.getByRole("link", { name: /Une question pour vous/ }).click();
await page.getByRole("button", { name: "Répondre à la question" }).click();
await page.getByLabel("Votre message au pet-sitter").fill("Oui, samedi matin.");
await page.getByRole("button", { name: "Ajouter à la demande" }).click();

await toSpace(page, "sitter");
await openReceived(page, selfReq.id);
await page.getByRole("button", { name: "Accepter la demande" }).click();
st = await storedState(page);
check("SITTER: accepting changes the status", st.requests.find((r) => r.id === selfReq.id).status === "accepted");

await toSpace(page, "owner");
await page.goto(`${BASE}/owner/requests/${selfReq.id}`);
await shot(page, "statut-proprietaire");
check("OWNER: accepted status without booking disclaimer", (await main(page)).includes("Acceptée") && !/pas une réservation|ni réservation|ni une réservation/i.test(await main(page)));
await page.goto(`${BASE}/owner/requests?tab=sent`);
check("OWNER: the request to Amina is still « En attente » (nobody answers examples)", (await sentTo("Amina B.").filter({ hasText: "En attente" }).count()) > 0);
check("no page errors across both journeys", page.errors.length === 0, page.errors.slice(0, 2).join(" | "));
await context.close();

/* ======================================================== EDGE CASES */
{
  const { page, context } = await open({ lang: "fr" });
  /* Retired in Nidz 1.7: « Youcef + large dog ». The same guarantee on breeds. */
  await page.goto(`${BASE}/sitters/mehdi-s?species=parrot&kind=parrot.macaw`);
  check("EDGE: Mehdi + a macaw → mismatch stated, no 'Bien adapté'", (await main(page)).includes("Ne correspond pas à ce que vous cherchez") && !(await main(page)).includes("Bien adapté"));
  await page.goto(`${BASE}/search?species=cat`);
  const catFacts = await main(page);
  check("EDGE: cat search states nothing about dogs as a reason", !/Accepte les chiens|Chiens :/.test(catFacts));
  await page.goto(`${BASE}/search?species=parrot&kind=parrot.macaw`);
  check("EDGE: no result → honest empty state with 'Effacer tous les critères'", (await page.getByText("Aucun pet-sitter ne correspond à ces critères").isVisible()) && (await page.getByRole("button", { name: "Effacer tous les critères" }).isVisible()));
  await page.goto(`${BASE}/owner/request/amina-b?care=walk&from=${isoIn(3)}&to=${isoIn(3)}`);
  /* Updated in ETHALA 2.0: a request is prepared on the public profile, so a
     visitor sees it with their service and date; going on asks to sign up. */
  await page.waitForURL(/\/sitters\/amina-b\?/);
  check("EDGE: request without an account → the profile, service and date kept", new URL(page.url()).searchParams.get("care") === "walk" && new URL(page.url()).searchParams.get("from") === isoIn(3));
  await page.locator("[data-booking] [data-continue]").click();
  await page.waitForURL(/\/register\?next=/);
  check("EDGE: going on → sign-up carrying the request", decodeURIComponent(page.url()).includes("/sitters/amina-b"));
  await context.close();
}

await done();
