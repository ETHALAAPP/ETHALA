/* ---------------------------------------------------------------------------
   Browser checks for Nidz — a deliberately small harness.

   There is no test framework in this repository (see CLAUDE.md). These
   scripts drive the real app in Chromium through Playwright and print one
   PASS / FAIL line per check, so a run can be read and quoted as-is. They are
   regression guards for the journeys Audit 1.3 names, not a coverage suite.

   Run against a server you started yourself:
     npx vite --host 127.0.0.1 --port 8080      (or: npm run preview)
     node e2e/run-all.mjs        (or one lot: node e2e/lot01-request-context.mjs)
   NIDZ_URL overrides the address.
   ------------------------------------------------------------------------ */
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
/* Resolved with `require` so a globally installed Playwright (the one this
   environment ships with a matching browser) is found as well as a local
   one. */
const { chromium, webkit } = require("playwright");

export const BASE = process.env.NIDZ_URL ?? "http://127.0.0.1:8080";

/** A date `days` from today, ISO `YYYY-MM-DD`, in local time. */
export function isoIn(days) {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() + days);
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** The smallest stored state that skips the introduction (ETHALA 1.2: a v5
    record; a seed carrying an account is a signed-in session unless the
    caller says otherwise). */
export function seedState(extra = {}) {
  const session = extra.account ? { signedIn: true } : {};
  const pets = extra.pets ? { pets: extra.pets.map((pet) => completeSheet(pet)) } : {};
  return { version: 5, entered: true, ...session, ...extra, ...pets };
}

const VACCINATED = ["dog", "cat", "rabbit", "ferret"];
/** Pre-beta: a request needs the animal's vaccination and « Détails de
    garde ». A seeded animal has them, unless the check says otherwise with
    `incomplete: true` — an animal saved before those questions existed. */
export function completeSheet({ incomplete, ...pet }) {
  if (incomplete) return pet;
  const care = pet.care ?? {};
  return {
    ...pet,
    vaccination: pet.vaccination ?? (VACCINATED.includes(pet.species)
      ? { rabies: "yes", others: "yes", otherIds: ["unspecified"] }
      : { rabies: "unknown", others: "unknown", otherIds: [] }),
    care: {
      ...care,
      feeding: care.feeding || "Twice a day",
      treatment: care.treatment ?? (care.medication ? "yes" : "no"),
      medication: care.medication ?? "",
      hasVet: care.hasVet ?? (care.vet ? "yes" : "no"),
      vet: care.vet ?? "",
      emergencyContact: care.emergencyContact || "Sofiane, 0550 00 00 00",
    },
  };
}

/** The questions a sheet still misses, answered in the block that asks them
    (`SheetCompletion`), then saved. */
export async function completeCareDetails(page, { feeding = "Twice a day", contact = "Sofiane, 0550 00 00 00" } = {}) {
  const block = page.locator("[data-sheet-completion]");
  await block.waitFor();
  const rabies = block.locator('[data-vaccination="rabies"]');
  if (await rabies.count()) await rabies.getByRole("radio").first().click();
  const others = block.locator('[data-vaccination="others"]');
  if (await others.count()) await others.getByRole("radio").last().click();
  const fill = async (label, value) => {
    const field = block.getByRole("textbox", { name: label });
    if (await field.count()) await field.fill(value);
  };
  await fill(/^(Feeding|Alimentation)/, feeding);
  for (const label of [/^(No treatment|Aucun traitement)$/, /^(No usual vet|Pas de vétérinaire habituel)$/]) {
    const option = block.getByRole("radio", { name: label });
    if (await option.count()) await option.click();
  }
  await fill(/^(Emergency contact|Contact d.urgence)/, contact);
  await block.getByRole("button", { name: /^(Save and continue|Enregistrer et continuer)$/ }).click();
  await block.waitFor({ state: "detached" });
}

export const ACCOUNT = {
  firstName: "Lina",
  lastName: "Kaci",
  dateOfBirth: "1990-04-02",
  wilayaId: "alger",
  communeId: null,
  ownedSpecies: ["dog"],
  phoneNumber: "",
  accountComplete: true,
  createdAt: "2026-01-01T00:00:00.000Z",
};

let browser;
let launching;
const results = [];

/** `options`: another browser for this file, asked for before its first page. */
export async function launch(options = {}) {
  const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH;
  /* One browser even when two checks open a page at the same moment. */
  /* `E2E_BROWSER=webkit`: Safari's engine, for what it draws in its own way
     (not the iPhone itself, and no measure of its speed). */
  launching ??= process.env.E2E_BROWSER === "webkit" ? webkit.launch() : chromium.launch({ ...(executablePath ? { executablePath } : {}), ...options });
  browser = await launching;
  return browser;
}

/**
 * A fresh context. `state` (an object) is written to localStorage once, before
 * the app's first script runs — and only once, so a reload inside the test
 * reads what the app itself saved rather than the seed again.
 */
export async function open({ viewport = { width: 390, height: 844 }, lang = "en", state = null, reducedMotion, map = "mock", touch = Boolean(process.env.E2E_TOUCH) } = {}) {
  const b = await launch();
  /* `touch` (or `E2E_TOUCH=1` for a whole run): the device has a finger and no
     mouse, and the pages of the bar lie side by side (`layout/deck`). */
  const context = await b.newContext({ viewport, deviceScaleFactor: 1, reducedMotion, serviceWorkers: "block", ...(touch ? { hasTouch: true, isMobile: true } : {}) });
  /* Routine tests render a local style. Only the dedicated smoke uses live tiles. */
  if (map === "mock") await mockMapTiles(context);
  else if (typeof map === "function") await map(context);
  await context.addInitScript(
    ({ lang, state }) => {
      if (sessionStorage.getItem("__seeded")) return;
      sessionStorage.setItem("__seeded", "1");
      localStorage.clear();
      if (lang) localStorage.setItem("nidz.lang", lang);
      if (state) localStorage.setItem("nidz.demo", JSON.stringify(state));
    },
    { lang, state },
  );
  /* `E2E_TIMEOUT=5000` fails fast while a lot is being worked on. */
  if (process.env.E2E_TIMEOUT) context.setDefaultTimeout(Number(process.env.E2E_TIMEOUT));
  const page = await context.newPage();
  /* `E2E_DEBUG=1`: when a lot stops on an action, say what was on screen. */
  if (process.env.E2E_DEBUG) for (const event of ["unhandledRejection", "uncaughtException"]) process.removeAllListeners(event).once(event, async (error) => {
    console.log("STOPPED", String(error).slice(0, 400), String(error?.stack).match(/e2e\/[a-z0-9-]+\.mjs:\d+/g)?.filter((at) => !at.includes("lib.mjs")).join(" "));
    console.log("SCREEN", page.url(), await page.evaluate(() => document.body.innerText.replace(/\s+/g, " ").slice(0, 900)).catch(() => "closed"));
    process.exit(1);
  });
  /* Screens load on demand (React.lazy), so the URL changes before the screen
     exists. Every navigation helper waits for the new screen's heading, so a
     check never reads the loading placeholder or the previous screen. */
  const settle = async () => {
    await page.waitForSelector("h1", { timeout: 15000 }).catch(() => {});
    await page.waitForLoadState("networkidle", { timeout: 5000 }).catch(() => {});
  };
  for (const method of ["goto", "reload", "goBack", "waitForURL"]) {
    const original = page[method].bind(page);
    page[method] = async (...args) => {
      const result = await original(...args);
      await settle();
      /* The address changes before a screen push has drawn the new screen. */
      if (method === "waitForURL") {
        await page.waitForFunction(() => !document.documentElement.matches("[data-screen-motion], [data-tab-motion], [data-profile-motion]"), null, { timeout: 4000 }).catch(() => {});
      }
      return result;
    };
  }
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  page.errors = errors;
  return { context, page };
}

/** A finger, through the browser's own input: real touch events, so what the
    browser itself does with them (scroll, cancel) happens too. */
export async function fingerOn(page) {
  const cdp = await page.context().newCDPSession(page);
  const send = (type, points) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: points.map(([x, y]) => ({ x, y })) });
  const finger = {
    at: [0, 0],
    down: (x, y) => send("touchStart", [(finger.at = [x, y])]),
    move: (x, y = finger.at[1]) => send("touchMove", [(finger.at = [x, y])]),
    lift: () => send("touchEnd", []),
    cancel: () => send("touchCancel", []),
    async glide(x, { y = finger.at[1], steps = 8, ms = 12 } = {}) {
      const [fromX, fromY] = finger.at;
      for (let i = 1; i <= steps; i += 1) {
        await finger.move(fromX + ((x - fromX) * i) / steps, fromY + ((y - fromY) * i) / steps);
        await page.waitForTimeout(ms);
      }
    },
  };
  return finger;
}

/** One 256 px tile standing for every OpenStreetMap tile: nothing is asked of
    the real servers by a test (their policy forbids automated loads). */
const MOCK_TILE = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAQAAAAEACAMAAABrrFhUAAAACVBMVEXy7+nZ08eq09+Pw8krAAAEt0lEQVR42uXdC3bCMAxEUUb7X3RLSymBfPyRbY0mG/C57xQIjotuEL9uuC29sHr9xQGwvj/E/UsDRPCvDBDCvzBADP+6AEH8ywJE8a8KEMa/KEAc/5oAgfxLAkTyrwgQyr8gQCz//ADB/NMDRPPPDhDOPzlAPP/cAAH9UwNE9M8MENI/MUBM/7wAQf3TAkT1zwoQ1j8pQFz/nACB/VMCRPbPCBDaPyFAbP/4AMH9wwNE948OEN4/OEB8/9gABP6hARj8IwNQ+AcG4PCPC0DiHxaAxT8qAI1/UAAe/5gARP4hAZj8IwJQ+QcE4PL7ByDzuwdg83sHoPM7B+Dz+wYg9LsGYPR7BqD0Owbg9PsFIPW7BWD1ewWg9TsF4PX7BCD2uwRg9nsEoPY7BOD29wcg93cHYPf3BqD3dwbg9/cFSODvCpDB3xMghb8jQA5/e4Ak/uYAWfytAdL4GwPk8bcFSORvCpDJ3xIglb8hQC5/fYBk/uoA2fy1AdL5KwPk89cFSOivCpDRXxMgpb8iQE5/eYCk/uIAWf2lAdL6CwPk9ZcFSOwvCpDZXxIgtb8gQG7/dYDk/ssA2f1XAdL7LwLk958HEPCfBlDwnwWQ8J8E0PAfBxDxHwZQ8R8FkPEfBNDx7wcQ8u8GUPLvBZDy7wTQ8n8GEPN/BFDzvweQ878F0PNvAwj6NwEU/a8BJP0vATT9/wFE/c8Aqv6/ALL+RwBd/28AYf9PAGX/PYC0/z59XHv+OqA+f158/Zt6/xvU//6g/vqDuH9lgBjvvxD3rwsQ5fMX4v5VAeLcf0HcvyZApPtviPtXBIj1/Qvi/vkBon3/hrh/doB4+y8Q988NEHH/DeL+mQFi7r9C3D8vQNT9d4j7ZwWI+/wF4v45ASI/f4O4f0aA2M9fIe4fHyD683eI+9sC2PZi9jcEsL2L1l8bwI4vTn9lALOaAhTnj+DF/0zAcf4Kjv5tAZLzZ3DkbxKwnL+Dr/9ZgOb8IZz9jwI85y/h7f8pQHT+FO7+7wJM529HBKA6fwxxf0mAav/p16No+w/uAe5+4/EXBGjwLyxQ/frDEP+yAvXvP74Bnn5j8fsG+Pcbi/8yQKN/SYGmz1/HABu/kfgdA2z9RuK/CtDsn16g9f7TK8CH3zj8XgE+/cbhdwqw4zcOv0+APb9x+F0C7PqNw+8RYN9vHH6HAAd+4/D3BzjyG4e/O8Ch3zj8vQGO/cbh7wxw4jcOf1+AM79x+LsCnPqNw98T4NxvHP6O/YAc/vYAF34j8TcHuPIbib91VziNvzHApd9Y/G0Brv3G4m96NpjJ3/J0OJW/IUCB33j89SdEkvmrzwhl89cGKPEbk7/ynGA+f91J0YT+qrPCGf01p8VT+iv+XyDd+39lgO/1M/qLA/yun+X+tz7A3/rp/IUBXtfn3v9oC/C+Pun+Z3OA1L8/DnF/QYDkvz8Pcf9lgPTzByDuvwggMH8C4v7TABLzRyDuPwkgMn8G4v7DADLzhyDuPwggNH8K4v7dAFLzxyDu3wkgNn8O4v6PAHLzByHufwsgOH8S4v5NAMn5oxD3vwQQnT8Lcf8zgOz8YYj7HwGE509D3P8TQHr+ONTnr0N9/jzE/V8lohtFVjiimgAAAABJRU5ErkJggg==", "base64");

/** The basemap without its servers, and their failures. */
export async function mockMapTiles(context, { status = 200, abort = false } = {}) {
  await context.route(/^https:\/\/tile\.openstreetmap\.org\//, (route) => {
    if (abort) return route.abort("internetdisconnected");
    if (status !== 200) return route.fulfill({ status, contentType: "text/plain", body: "mock" });
    return route.fulfill({ status: 200, contentType: "image/png", headers: { "access-control-allow-origin": "*" }, body: MOCK_TILE });
  });
}

export function check(name, ok, detail = "") {
  results.push({ name, ok: Boolean(ok) });
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `  — ${detail}` : ""}`);
}

/** Pick an option in a Nidz `Combobox` by its visible label. */
/** Opens one of the three ways to give a place (`gps`, `map`,
    `administrative`), wherever the field stands: « Modifier » first when a
    place is already given, and nothing at all when the way is open already
    (a wilaya still waiting for its commune). */
export async function placeWay(scope, way) {
  const button = scope.locator(`button[aria-controls="location-${way}"]`).filter({ visible: true }).first();
  const row = scope.locator("[data-place-row] button").filter({ visible: true }).first();
  await button.or(row).first().waitFor();
  if (!(await button.count()) && (await row.getAttribute("aria-expanded")) !== "true") await row.click();
  if ((await button.getAttribute("aria-expanded")) !== "true") await button.click();
}
export async function pickCombobox(page, labelText, optionText) {
  await page.getByRole("combobox", { name: labelText }).click();
  await page.getByRole("option", { name: optionText, exact: true }).click();
}

/* ETHALA 2.0: one calendar for every pair of dates (`DateRangeField`). A tap
   on a field opens it; `end` is left out for a single day. */
export async function pickDates(scope, start, end = null) {
  const field = (which) => scope.locator(`[data-date-field="${which}"]`).first();
  const pick = async (iso) => {
    const day = scope.locator(`button[data-iso="${iso}"]`);
    for (let i = 0; i < 24 && !(await day.count()); i++) {
      const first = await scope.locator("button[data-iso]").first().getAttribute("data-iso");
      await scope.locator(`[data-month="${iso < first ? "previous" : "next"}"]`).click();
      await (scope.page?.() ?? scope).waitForTimeout(60);
    }
    await day.click();
  };
  /* Without a first day, only the last one changes. */
  const first = field(start ? "start" : "end");
  await first.waitFor();
  if (!(await first.getAttribute("data-active"))) await first.click();
  await scope.locator("button[data-iso]").first().waitFor();
  /* It unfolds and is brought into view: a press in the first 100 ms went down
     on one day and came up on another. Nobody is that quick; wait as they do. */
  await scope.locator("button[data-iso]").first().evaluate((el) => new Promise((ok) => {
    let top = NaN, since = performance.now();
    const look = () => {
      const now = el.getBoundingClientRect().top;
      if (Math.abs(now - top) > 0.5 || Number.isNaN(top)) { top = now; since = performance.now(); }
      if (performance.now() - since > 150 || !el.isConnected) ok(); else requestAnimationFrame(look);
    };
    look();
  }));
  /* A day pressed is a day kept: a press that is lost is said here, not three
     steps later by a button that stays closed. */
  const kept = async (which, iso) => {
    const it = field(which);
    for (let i = 0; i < 50; i++) {
      if (!(await it.count()) || (await it.getAttribute("data-value")) === iso) return;
      await (scope.page?.() ?? scope).waitForTimeout(100);
    }
    throw new Error(`the ${which} date ${iso} was pressed and not kept: ${await it.getAttribute("data-value")}`);
  };
  if (start) { await pick(start); await kept("start", start); }
  if (end) { await pick(end); await kept("end", end); }
}
/** The days shown, as ISO dates. */
export const datesOf = async (scope) => Promise.all(["start", "end"].map(async (which) => {
  const field = scope.locator(`[data-date-field="${which}"]`).first();
  return (await field.count()) ? field.getAttribute("data-value") : null;
}));

export async function storedState(page) {
  return page.evaluate(() => JSON.parse(localStorage.getItem("nidz.demo") ?? "null"));
}

export async function done() {
  await browser?.close();
  const failed = results.filter((r) => !r.ok).length;
  console.log(`\n${results.length - failed}/${results.length} checks passed`);
  process.exitCode = failed ? 1 : 0;
}

/** Interpolated names carry Unicode bidi isolates (U+2066–2069) so that a
    Latin name renders correctly inside Arabic. They are invisible but part of
    the text, so text assertions strip them and name lookups tolerate them. */
export const clean = (s) => String(s).replace(/[⁦-⁩]/g, "");
export function loose(text) {
  const esc = (c) => c.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp([...text].map(esc).join("[\\u2066-\\u2069]*"));
}

/** An admission application approved by a fictional administrator for this
    profile (ETHALA 1.2): the only way a local sitter becomes discoverable.
    Updated in ETHALA 1.3: the snapshot carries the assessed attempt (none
    here) and approval no longer carries a publish-on-approval consent.
    The approved snapshot is the profile itself, so nothing reads as a
    change awaiting review. */
export function approvedApplication(profile, { status = "approved", suspension = null } = {}) {
  const at = "2026-01-02T10:00:00.000Z";
  const general = {
    legalFirstName: "Lina",
    legalLastName: "Kaci",
    birthDate: "1990-04-02",
    phone: "+213550123456",
    email: "",
  };
  const identity = { documentType: "nationalId", front: "nid-front-a", back: "nid-back-a", selfie: "selfie-a" };
  const { photoUrl: _photo, ...snapshotProfile } = profile;
  const event = (n, action, from, to, actor = { kind: "admin", id: "admin-nadia" }) => ({
    id: `app-${profile.id}-e${n}`,
    at,
    actor,
    action,
    from,
    to,
    reason: null,
    sections: [],
    snapshotVersion: 1,
  });
  return {
    id: `app-${profile.id}`,
    sitterId: profile.id,
    status,
    identityStatus: "demoVerified",
    general,
    identity,
    quiz: [],
    acknowledgments: { accuracy: true, responsibleCare: true, privacyRead: true },
    snapshots: [
      {
        version: 1,
        submittedAt: at,
        profile: snapshotProfile,
        photoKey: null,
        general,
        identity,
        assessment: null,
      },
    ],
    approvedVersion: 1,
    correction: null,
    rejectionReason: null,
    checklist: {},
    suspension,
    reassessments: [],
    history: [
      event(1, "submit", "draft", "submitted", { kind: "sitter" }),
      event(2, "startReview", "submitted", "inReview"),
      event(3, "approve", "inReview", "approved"),
    ],
    migratedFromSelfPublication: false,
    isDemoFixture: false,
  };
}

/** « Ajouter un animal », one question per step, in the panel that is open.
    `until` stops on a step (« name », « age », « sex », « photo »,
    « vaccination », « needs »)
    with its answer given and nothing continued; otherwise the animal is saved
    without waiting for what follows. */
export async function createAnimal(page, { name, species = "Dog", until = null }) {
  const form = page.locator("#create-animal");
  const next = page.locator('button[form="create-animal"]');
  await form.getByText(species, { exact: true }).click();
  await next.click();
  await form.getByRole("radio", { name: /^(I don't know|Je ne sais pas)$/ }).click();
  await next.click();
  await form.getByRole("textbox").fill(name);
  if (until === "name") return;
  await next.click();
  await form.getByRole("checkbox", { name: /(I don.t know|Je ne connais pas)/ }).click();
  if (until === "age") return;
  await next.click();
  await form.getByRole("radio").last().click();
  if (until === "sex") return;
  await next.click();
  if (until === "photo") return;
  await page.locator("[data-animal-profile]").getByRole("button", { name: /^(Skip|Ignorer)$/ }).click();
  /* Pre-beta: the vaccination step, for the species it concerns. */
  const vaccination = form.locator("[data-vaccination]");
  await page.locator('[data-animal-profile] [data-vaccination], [data-animal-profile] textarea').first().waitFor();
  if (await vaccination.count()) {
    /* Each answer is seen to be kept before the next one: a lost one is then
       named here, not guessed from a button that stays off. */
    for (const question of await vaccination.all()) {
      await question.getByRole("radio").first().click();
      await question.getByRole("radio", { checked: true }).waitFor();
    }
    await form.getByRole("checkbox", { name: /^(I don.t know which|Je ne sais pas lesquelles)$/ }).click();
    await form.getByRole("checkbox", { name: /^(I don.t know which|Je ne sais pas lesquelles)$/, checked: true }).waitFor();
    if (until === "vaccination") return;
    await next.click();
  }
  await page.locator("[data-animal-profile]").getByRole("button", { name: /^(Nothing to report|Rien à signaler)$/ }).click();
  if (until === "needs") return;
  await next.click();
}

/** Brings one card of the stack to the front, as the keyboard does. */
export async function frontCard(page, name) {
  const list = page.locator(".sitter-list");
  const front = list.locator("[data-current]").filter({ hasText: name });
  for (let i = 0; i < 12 && !(await front.count()); i++) {
    await list.press("ArrowDown");
    await page.waitForTimeout(350);
  }
  return front;
}

/** A local sitter profile, approved and activated (ETHALA 1.2) — the smallest
    record the app restores as discoverable. `application: null` gives the
    pre-1.2 shape: a self-published record that migrates to review. */
export function publishedSitter(extra = {}, { application } = {}) {
  const text = (s) => ({ en: s, fr: s, ar: s });
  const profile = {
    id: "sitter-local",
    publicName: "Lina K.",
    communeCode: "hydra",
    headline: text("I look after dogs at home."),
    about: text(""),
    services: ["boarding"],
    rates: { boarding: 900 },
    acceptedSpecies: ["dog"],
    acceptedKinds: {},
    maxAnimals: 1,
    limits: [],
    declaredUnavailable: [],
    housing: { type: "house", outdoor: "yard", residentPets: [], canSeparateAnimals: "unknown", conditions: null },
    isDemoFixture: false,
    ...extra,
  };
  const workspace = { profile, published: true, hidden: false, idDocument: null };
  if (application === null) return workspace;
  return { ...workspace, application: application ?? approvedApplication(profile) };
}

/* ----------------------------------------------- pre-beta: the assessment */
export const SAFE_ANSWER = "I call the owner, then the vet in Hydra, and I stay with the animal.";

/** Writes the ten answers, from « Start » to the review (English). */
export async function writeAssessment(page, { answer = (n) => `${SAFE_ANSWER} (${n})` } = {}) {
  await page.getByRole("button", { name: "Start", exact: true }).click();
  for (let n = 1; n <= 10; n++) {
    await page.locator("#quiz-answer").fill(answer(n));
    await page.getByRole("button", { name: n === 10 ? "Review my answers" : "Continue", exact: true }).click();
  }
}

/** …then finalises them. */
export async function takeAssessment(page, options) {
  await writeAssessment(page, options);
  await page.getByRole("button", { name: "Finalise my answers" }).click();
  await page.waitForTimeout(150);
  await page.getByRole("button", { name: "Yes, finalise" }).click();
  await page.waitForTimeout(300);
}

/** The reviewer's reading of the ten answers of the open dossier. */
export async function evaluateAnswers(page, mark = "Satisfactory", only = null) {
  const section=page.locator('section[aria-labelledby="d-quiz"]');
  const questions=section.locator("details[open] button[aria-pressed]");
  const total=await questions.count();
  for(let i=0;i<total;i++){
    if(only&&!only.includes(i))continue;
    await questions.nth(i).click();
    await section.getByRole("radio",{name:mark,exact:true}).click();
  }
  return total;
}

/** ETHALA 2.0: a destructive confirmation is held, not clicked (`HoldButton`,
    900 ms). Holds long enough for a busy machine. */
export async function confirmHold(button) {
  await button.click({ delay: 1100 });
}

const SIGN_UP = {
  en: { method: "Continue with Google", first: "First name", last: "Last name", phone: "Mobile number", next: "Continue", skip: "Skip this step" },
  fr: { method: "Continuer avec Google", first: "Prénom", last: "Nom", phone: "Numéro de mobile", next: "Continuer", skip: "Passer cette étape" },
};
/** The sign-up journey as it is since the Google-only entry: name, number,
    code, photo. `atName` runs on the first step, before it is filled. */
export async function signUp(page, { lang = "en", atName } = {}) {
  const words = SIGN_UP[lang];
  const next = page.getByRole("button", { name: words.next, exact: true });
  await page.getByRole("button", { name: words.method }).click();
  if (atName) await atName(next);
  await page.getByLabel(words.first, { exact: true }).fill("Lina");
  await page.getByLabel(words.last, { exact: true }).fill("Kaci");
  await next.click();
  await page.getByLabel(words.phone).fill("550123456");
  await next.click();
  await page.locator('input[autocomplete="one-time-code"]').fill("123456");
  await next.click();
  await page.getByRole("button", { name: words.skip }).click();
}

/** « Filters » folds each criterion under its name (« Animal All animals »):
    unfolds one, and gives the dialog back. */
export async function filterGroup(page, name) {
  const dialog = page.getByRole("dialog");
  const group = dialog.getByRole("button", { name: new RegExp(`^${name}`) }).first();
  if ((await group.getAttribute("aria-expanded")) !== "true") await group.click();
  return dialog;
}
