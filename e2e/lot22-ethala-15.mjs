/* ETHALA 1.5 — the owner's discovery (Gate B Q1, OWN-007 to OWN-010, D10, D11).
   Real MapLibre on a mocked style (no tiles fetched): the list and the map
   share ONE selection; the map carries only pins; details live in the
   list; the selection and the scroll come back after a profile and Back.
   Section 8 covers the sitter space (increment 4); section 9 the admin demo (increment 5);
   section 10 the cross-role screens (increment 6: D05, D06, D17, OWN-014, 016, 017, 018). */
import { evaluateAnswers, ACCOUNT, BASE, check, clean, done, isoIn, open, seedState, storedState, filterGroup } from "./lib.mjs";

const owner = () => seedState({ account: ACCOUNT, capabilities: { owner: true, sitter: false } });
const carts = (page) => page.locator("[data-pin]:not([aria-hidden]), [data-pin-group]");
const box = (locator) => locator.boundingBox();
const overlap = (a, b) => a && b && a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
const pressedRows = (page) => page.locator("[data-row-id] h2 button[aria-pressed=true]");
const pressedCarts = (page) => page.locator("[data-pin]:not([aria-hidden])[aria-pressed=true]");

/* 1. Wide: list and map side by side. Updated with the shared map pins: the
   selection itself (pin ↔ card ↔ camera, return, reload, phone) is covered in
   both spaces by explorer-sync.mjs; here, what stands around it. */
{
  const { page, context } = await open({ state: owner(), viewport: { width: 1440, height: 900 } });
  await page.goto(`${BASE}/search?species=dog&care=boarding&display=map`);
  await carts(page).first().waitFor({ timeout: 15000 });
  const rows = page.locator("[data-row-id]");
  const front = page.locator("[data-row-id][data-current]");
  const map = page.locator(".maplibregl-map");
  check("wide: the list and the map are both shown, whatever display says", (await rows.count()) > 0 && (await map.isVisible()));
  check("wide: no List / Map toggle", !(await page.getByRole("button", { name: "Map", exact: true }).isVisible()));
  const [list0, map0] = [await box(front), await box(map)];
  check("wide: the list stands before the map in reading order (left in LTR)", list0.x + list0.width <= map0.x);
  check("wide: the map has its size from the first paint", map0.height >= 400, `${map0.height}`);

  /* No pin covers another: one that would folds under it. */
  const boxes = await carts(page).evaluateAll((els) => els.map((e) => { const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; }));
  check("wide: no two pins overlap", boxes.every((a, i) => boxes.every((b, j) => i >= j || !overlap(a, b))), JSON.stringify(boxes));

  /* Hover a row: its pin (or the shared pin holding it) lights. */
  await front.locator("h2").hover();
  check("row hover lights the same sitter on the map", await page.evaluate(() => {
    const id = document.querySelector("[data-row-id][data-current]").dataset.rowId;
    const own = document.querySelector(`[data-pin="${id}"]:not([aria-hidden])`);
    return own ? own.closest(".map-pin").hasAttribute("data-hot") : Boolean(document.querySelector(".map-pin[data-hot] [data-pin-group]"));
  }));

  const id = await front.getAttribute("data-row-id");
  await front.locator("h2 button").click();
  await page.locator(`[data-pin="${id}"][aria-pressed=true]`).waitFor({ timeout: 3000 }).catch(() => {});
  check("list → map: one card and one pin are pressed", (await pressedRows(page).count()) === 1 && (await pressedCarts(page).count()) === 1);
  await front.locator("h2 button").click();
  check("pressing the selected card again releases it", (await pressedRows(page).count()) === 0 && (await pressedCarts(page).count()) === 0);

  /* « Passer la carte »: the keyboard can step over the map. */
  const skip = page.getByRole("link", { name: "Skip the map" });
  await skip.focus();
  check("skip link: shown when focused", await skip.isVisible());
  const skipBox = await skip.boundingBox();
  check("skip link: a 44 px target once focused", (skipBox?.height ?? 0) >= 44, String(skipBox?.height));
  await page.keyboard.press("Enter");
  check("skip link: lands under the map", await page.evaluate(() => document.activeElement?.id.endsWith("-after-map")));
  check("wide: no page errors", page.errors.length === 0, page.errors.join(" | "));
  await context.close();
}

/* 2. D10 — the front card, the scroll and the focus come back after a profile
   and Back; criteria that drop the sitter drop the selection. */
{
  const { page, context } = await open({ state: owner(), viewport: { width: 1280, height: 720 } });
  await page.goto(`${BASE}/search?species=dog`);
  await carts(page).first().waitFor({ timeout: 15000 });
  const front = page.locator("[data-row-id][data-current]");
  await page.locator(".sitter-list").focus();
  await page.keyboard.press("ArrowDown");
  await page.waitForTimeout(600);
  await front.locator("h2 button").click();
  await page.waitForTimeout(400);
  const id = await front.getAttribute("data-row-id");
  await page.evaluate(() => window.scrollBy(0, 60));
  await page.waitForTimeout(200);
  const link = front.getByRole("link", { name: /View profile/ });
  await link.evaluate(el => el.addEventListener("click", () => {
    sessionStorage.setItem("test:departure", String(Math.round(window.scrollY)));
  }, { capture: true, once: true }));
  await link.click();
  await page.waitForURL(/\/sitters\//);
  const scrolled = await page.evaluate(() => Number(sessionStorage.getItem("test:departure")));
  await page.goBack();
  await carts(page).first().waitFor({ timeout: 15000 });
  await page.waitForTimeout(700);
  check("D10: back from a profile, that sitter is in front and still selected", (await front.getAttribute("data-row-id")) === id && (await front.locator("h2 button").getAttribute("aria-pressed")) === "true");
  check("D10: …the page is where it was", Math.abs((await page.evaluate(() => window.scrollY)) - scrolled) <= 4, `${await page.evaluate(() => window.scrollY)} vs ${scrolled}`);
  check("D10: …and focus is on the link that was followed", await link.evaluate((el) => el === document.activeElement));
  check("D10: the selection is not in the address", !/sel|selected/.test(new URL(page.url()).search));

  /* Criteria that no longer hold the sitter clear the selection. */
  await page.getByRole("button", { name: /^Filters/ }).click();
  /* Updated in ETHALA 2.0: each criterion is folded under its name. */
  await (await filterGroup(page, "Animal")).getByRole("radio", { name: "Cat", exact: true }).click();
  await page.getByRole("dialog").getByRole("button", { name: /^Show \d+ result/ }).click();
  await page.waitForURL(/species=cat/);
  const stillThere = (await page.locator(`[data-row-id="${id}"]`).count()) > 0;
  check("criteria change: the selection stays only while it is a result", (await pressedRows(page).count()) === (stillThere ? 1 : 0));
  check("criteria change: the count, the list and the map agree", await page.evaluate(() => {
    const n = Number((document.querySelector('main p[role="status"]')?.textContent ?? "").match(/\d+/)?.[0] ?? -1);
    const rows = document.querySelectorAll("[data-row-id]").length;
    const pins = document.querySelectorAll("[data-pin]").length;
    return n === rows && pins <= rows && pins > 0;
  }));
  check("D10: no page errors", page.errors.length === 0, page.errors.join(" | "));
  await context.close();
}

/* 3. Phone: the toggle stays; what to do with the open pin is a row under the
   map, always there, so nothing moves. */
{
  const { page, context } = await open({ state: owner() });
  await page.goto(`${BASE}/search?species=dog&care=boarding`);
  const front = page.locator("[data-row-id][data-current]");
  const id = await front.getAttribute("data-row-id");
  const rowName = clean(await front.locator("h2").innerText()).trim();
  await front.locator("h2 button").click();
  await page.getByRole("button", { name: "Map", exact: true }).click();
  await carts(page).first().waitFor({ timeout: 15000 });
  await page.waitForTimeout(1500);
  const own = page.locator(`[data-pin="${id}"]`);
  check("phone: the map opens on the list's selection, named", (await own.getAttribute("aria-pressed")) === "true" && clean(await own.innerText()).includes(rowName));
  const strip = await box(page.getByRole("link", { name: /View profile/ }).filter({ visible: true }));
  const mapBox = await box(page.locator(".maplibregl-map"));
  check("phone: its actions sit under the map, not over it", strip.y >= mapBox.y + mapBox.height - 1);
  await page.getByRole("button", { name: "List", exact: true }).click();
  await page.waitForFunction(() => !location.search.includes("display=map"));
  check("phone: back on the list, the map is kept but not shown", (await page.locator(".maplibregl-map").count()) === 1 && !(await page.locator(".maplibregl-map").isVisible()));
  check("phone: no page errors", page.errors.length === 0, page.errors.join(" | "));
  await context.close();
}

/* 4. Arabic, wide: the list on the right, the map on the left. */
{
  const { page, context } = await open({ lang: "ar", state: owner(), viewport: { width: 1440, height: 900 } });
  await page.goto(`${BASE}/search?species=dog&care=boarding`);
  await carts(page).first().waitFor({ timeout: 15000 });
  const row = page.locator("[data-row-id][data-current]");
  const [r, m] = [await box(row), await box(page.locator(".maplibregl-map"))];
  check("ar wide: the list is on the right, the map on the left", r.x >= m.x + m.width);
  check("ar wide: no horizontal scroll", await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
  check("ar wide: no page errors", page.errors.length === 0, page.errors.join(" | "));
  await context.close();
}

/* 5. The profile's « Your request » panel (OWN-011/012, D12, D13). From 1024 px
   it replaces the pinned bar and stays beside the profile; below, the bar is
   pinned and the page is padded. No single price until a service is chosen. */
{
  const { page, context } = await open({ lang: "en", state: owner(), viewport: { width: 1440, height: 900 } });
  await page.goto(`${BASE}/sitters/amina-b?species=dog&care=walk`);
  const panel = page.getByRole("complementary", { name: "Your request" });
  check("profile wide: the panel is shown", await panel.isVisible());
  check("profile wide: it quotes the searched service with its unit", clean(await panel.innerText()).includes("per walk") && (await panel.locator("[data-panel-rate]").getAttribute("data-panel-rate")) === "600");
  check("profile wide: one action, « Request care », carrying the search", (await panel.getByRole("link", { name: /Request care/ }).getAttribute("href"))?.includes("care=walk"));
  const ctas = page.locator("a").filter({ hasText: "Request care" });
  check("profile wide: the pinned bar is drawn but hidden", (await ctas.count()) === 2 && !(await ctas.nth(1).isVisible()));
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await page.waitForTimeout(200);
  const [p, a] = [await box(panel), await box(page.locator("main article"))];
  check("profile wide: scrolled to the end, the panel stays in view beside the profile", p.y >= 0 && p.y + p.height <= 900 && p.x >= a.x + a.width);
  await page.goto(`${BASE}/sitters/amina-b?species=dog`);
  check("profile wide: no service chosen, no single price (D12)", (await panel.locator("[data-panel-rate]").count()) === 0 && clean(await panel.innerText()).includes("To choose"));
  check("profile wide: no page errors", page.errors.length === 0, page.errors.join(" | "));
  await context.close();
}
{
  const { page, context } = await open({ lang: "en", state: owner(), viewport: { width: 390, height: 844 } });
  await page.goto(`${BASE}/sitters/amina-b?species=dog`);
  const cta = page.getByRole("link", { name: /Request care/ }).last();
  check("profile phone: the panel is not shown", !(await page.getByRole("complementary", { name: "Your request" }).isVisible()));
  check("profile phone: the bar quotes no price without a service (D12)", !/DZD|DA/.test(clean(await cta.locator("xpath=ancestor::div[contains(@class,'rounded-full')][1]").innerText())));
  const transformed = await cta.evaluate((el) => {
    for (let n = el.parentElement; n && n !== document.body; n = n.parentElement) {
      const s = getComputedStyle(n);
      if (s.transform !== "none" || s.filter !== "none" || s.contain.includes("paint")) return n.className;
    }
    return "";
  });
  check("profile phone: no ancestor of the pinned bar keeps a transform (C05)", transformed === "", transformed);
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await page.waitForTimeout(200);
  const last = await page.locator("main article > *").last().boundingBox();
  const bar = await cta.boundingBox();
  check("profile phone: the end of the profile clears the pinned bar", last && bar && last.y + last.height <= bar.y);
  check("profile phone: no page errors", page.errors.length === 0, page.errors.join(" | "));
  await context.close();
}

/* 6. The request summary beside its steps (UX architecture: the prototype's
   steps list rendered as the summary with edit links, no new route). */
{
  const dog = { id: "pet-rex", name: "Rex", age: "", sex: "unknown", notes: "", care: {}, species: "dog", details: {} };
  const q = `care=boarding&from=${isoIn(3)}&to=${isoIn(6)}&species=dog`;
  const { page, context } = await open({ lang: "en", state: seedState({ account: ACCOUNT, capabilities: { owner: true, sitter: false }, pets: [dog] }), viewport: { width: 1440, height: 900 } });
  await page.goto(`${BASE}/owner/request/amina-b?${q}`);
  const steps = page.getByRole("navigation", { name: "Request steps" });
  check("request wide: the steps stand beside the stage", await steps.isVisible() && (await box(steps)).x + (await box(steps)).width <= (await box(page.locator("h1"))).x);
  const states = await steps.locator("[data-rail-step]").evaluateAll((els) => els.map((e) => e.getAttribute("data-rail-step")));
  check("request wide: care and animal done, sending current", states.join(",") === "done,done,current", states.join(","));
  check("request wide: each state is said in words", (await steps.innerText()).includes("Done") && (await steps.innerText()).includes("In progress"));
  const send = page.getByRole("button", { name: "Send my request" });
  check("request wide: one send button, in the stage after the summary", (await send.count()) === 1 && (await box(send)).y > (await box(page.locator("h1"))).y);
  await steps.getByRole("link", { name: "Change the service or dates" }).click();
  await page.waitForURL(/\/owner\/request\/amina-b\/when/);
  check("request wide: « Edit » goes back to service and dates", (await page.getByRole("navigation", { name: "Request steps" }).locator("[data-rail-step=current]").innerText()).includes("Care and dates"));
  check("request wide: no page errors", page.errors.length === 0, page.errors.join(" | "));
  await context.close();
}
{
  const dog = { id: "pet-rex", name: "Rex", age: "", sex: "unknown", notes: "", care: {}, species: "dog", details: {} };
  const q = `care=boarding&from=${isoIn(3)}&to=${isoIn(6)}&species=dog`;
  const { page, context } = await open({ lang: "en", state: seedState({ account: ACCOUNT, capabilities: { owner: true, sitter: false }, pets: [dog] }), viewport: { width: 390, height: 844 } });
  await page.goto(`${BASE}/owner/request/amina-b?${q}`);
  check("request phone: no steps column; the capsule carries the context", !(await page.getByRole("navigation", { name: "Request steps" }).isVisible()) && (await page.getByRole("link", { name: "Change the service or dates" }).first().isVisible()));
  check("request phone: one send button, pinned", (await page.getByRole("button", { name: "Send my request" }).count()) === 1);
  await context.close();
}

/* 7. Forms say what went wrong and what an action does (OWN-005, OWN-006). */
{
  const { page, context } = await open({ lang: "en", state: seedState({ account: ACCOUNT, capabilities: { owner: true, sitter: false } }), viewport: { width: 390, height: 844 } });
  await page.goto(`${BASE}/owner/request/amina-b/when?species=dog`);
  await page.getByRole("radio", { name: /Boarding/ }).click();
  await page.getByLabel("Start date").fill(isoIn(6));
  await page.getByLabel("End date").fill(isoIn(3));
  check("dates: a reversed period disables the action", await page.getByRole("button", { name: "See my request" }).isDisabled());
  await page.locator("#request-when").evaluate(form => form.requestSubmit());
  const end = page.getByLabel("End date");
  const described = await end.getAttribute("aria-describedby");
  check("dates: an end before the start is refused on the end field", (await end.getAttribute("aria-invalid")) === "true" && described && (await page.locator(`[id="${described}"]`).innerText()).includes("can't be before the start date"));
  check("dates: focus moves to the end field and nothing is carried on", (await end.evaluate((e) => e === document.activeElement)) && !page.url().includes("from="));
  await end.fill(isoIn(8));
  /* The message folds away before it leaves. */
  await page.locator("form [role=alert]").waitFor({ state: "detached" }).catch(() => {});
  check("dates: the message goes once the end is after the start", (await end.getAttribute("aria-invalid")) === "false" && !await page.locator("form [role=alert]").count());
  await context.close();
}
{
  const pet = { id: "pet-1", name: "Mimi", species: "cat", details: {}, care: {} };
  const { page, context } = await open({ lang: "en", state: seedState({ /* Updated: a place given by hand needs its commune. */ account: { ...ACCOUNT, communeId: "hydra" }, pets: [pet] }), viewport: { width: 390, height: 844 } });
  await page.goto(`${BASE}/owner/need/location?pet=pet-1`);
  /* Updated in the UX harmonisation: the note stands where publishing is offered. */
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await page.waitForURL(/need\/care/);
  check("care step: says that nothing is published without confirmation", await page.getByText(/Nothing is published without your confirmation/).isVisible());
  await context.close();
}

/* 8. The sitter space (increment 4: SIT-001, 003–007, 009, 013). An
   applicant built from the app's own constructors, as in lot20. */
async function applicant(page, { status = "draft", quiz = false, identity = false, acks = false, extra = {} } = {}) {
  await page.goto(`${BASE}/welcome`);
  await page.evaluate(
    async ({ account, status, quiz, identity, acks, extra }) => {
      const { emptySitterProfile } = await import("/src/state/demo/reducer.ts");
      const { emptyApplication } = await import("/src/data/admission.ts");
      const { makeOpenAttempt } = await import("/src/data/quiz.ts");
      const { ASSESSMENT_IDS } = await import("/src/data/assessment-questions.ts");
      const text = (s) => ({ en: s, fr: s, ar: s });
      const base = emptySitterProfile("sitter-local");
      const profile = {
        ...base,
        publicName: "Sami B.",
        communeCode: "hydra",
        services: ["walk"],
        rates: {},
        acceptedSpecies: ["cat"],
        maxAnimals: 2,
        professional: { ...base.professional, kind: "none" },
        care: { ...base.care, presence: "mostOfDay", emergency: { canReachVet: "yes", plan: text("I call the owner, then the vet.") } },
      };
      const answers = Object.fromEntries(ASSESSMENT_IDS.map((id) => [id, "I call the owner, then the vet."]));
      const application = {
        ...emptyApplication("sitter-local"),
        status,
        quiz: quiz ? [makeOpenAttempt("quiz-seed", answers, "2026-12-01T10:00:00.000Z", "2026-12-01T10:10:00.000Z")] : [],
        general: { legalFirstName: "Sami", legalLastName: "Benali", birthDate: "1992-03-04", phone: "+213550998877", email: "" },
        identity: identity
          ? { documentType: "nationalId", front: "nid-front-a", back: "nid-back-a", selfie: "selfie-a" }
          : { documentType: "nationalId", front: null, back: null, selfie: null },
        acknowledgments: { accuracy: acks, responsibleCare: acks, privacyRead: acks },
        ...extra,
      };
      localStorage.setItem(
        "nidz.demo",
        JSON.stringify({
          version: 6,
          entered: true,
          signedIn: true,
          account,
          activeWorkspace: "sitter",
          capabilities: { owner: true, sitter: true },
          sitter: { profile, published: false, hidden: false, idDocument: null, application },
        }),
      );
    },
    { account: ACCOUNT, status, quiz, identity, acks, extra },
  );
}
const focusedAttr = (page, attr) => page.evaluate((a) => document.activeElement?.getAttribute(a) ?? null, attr);

/* SIT-001: the entrance shows the path, promises nothing, offers one action. */
{
  const { page, context } = await open({ state: seedState({ account: ACCOUNT, capabilities: { owner: true, sitter: false } }) });
  await page.goto(`${BASE}/sitter/start`);
  const main = clean(await page.locator("main").innerText());
  check("sitter entrance: the path has four steps, application first", (await page.locator("[data-rail-step]").count()) === 4 && (await page.locator('[data-rail-step][aria-current="step"]').innerText()).includes("Your application"));
  check("sitter entrance: no money figure, no demand promise", !/\d[\d\s]*(DA|DZD|€)|per month|owners are waiting|guaranteed/i.test(main));
  check("sitter entrance: one primary action, which says it starts the application", (await page.getByRole("button", { name: "Start my application" }).count()) === 1);
  check("sitter entrance omits the demonstration banner", !(await page.getByText("This demonstration puts no profile online and pays nobody.").count()));
  await context.close();
}

/* SIT-013: the experience step never asks to leave a required answer blank. */
{
  const { page, context } = await open({});
  await applicant(page, { status: "submitted", quiz: true, identity: true, acks: true });
  await page.goto(`${BASE}/sitter/profile/experience`);
  const main = clean(await page.locator("main").innerText());
  check("experience: the intro no longer says to leave answers blank", !/leave (anything )?blank/i.test(main.split("\n").slice(0, 4).join(" ")) && main.includes("Having no experience"));
  const groups = page.getByRole("radiogroup");
  /* A chip draws its label twice (the bold copy reserves the width): read one. */
  const once = (t) => (t.length % 2 === 0 && t.slice(0, t.length / 2) === t.slice(t.length / 2) ? t.slice(0, t.length / 2) : t);
  const required = (await groups.evaluateAll((els) => els.map((g) => [...g.querySelectorAll('[role="radio"]')].map((r) => r.textContent.trim())))).map((o) => o.map(once));
  /* Updated in the pre-beta: past experience and today's willingness in one answer. */
  check("experience: each required question tells acceptance from experience", required.filter((o) => o.join("|") === "I accept, with experience|I accept, without experience|I do not accept").length === 6, JSON.stringify(required));
  await page.getByRole("checkbox", { name: "Cats" }).or(page.getByRole("button", { name: "Cats" })).first().click();
  await page.getByRole("button", { name: /^Save/ }).click();
  check("experience: an unanswered question is refused, focus on its first answer", page.url().includes("/profile/experience") && (await page.evaluate(() => document.activeElement?.getAttribute("role"))) === "radio" && (await page.getByText("Choose an answer.").count()) === 6);
  await context.close();
}

/* SIT-008/009: the hub lists every screen on a rail and brings the sitter back to the row. */
{
  const { page, context } = await open({ viewport: { width: 1440, height: 900 } });
  await applicant(page, { status: "submitted", quiz: true, identity: true, acks: true });
  await page.goto(`${BASE}/sitter/profile`);
  check("hub: no fold to open — every screen is listed, with its state in words", (await page.locator("main summary").count()) <= 1 && (await page.getByRole("link", { name: "Services and rates — to do" }).isVisible()));
  check("hub: nothing says public or active while the application is pending", !/Your profile is (public|active|visible)/i.test(clean(await page.locator("main").innerText())));
  await page.getByRole("link", { name: "Services and rates — to do" }).click();
  await page.waitForURL(/\/profile\/services/);
  await page.goBack();
  await page.waitForURL(/\/sitter\/profile$/);
  await page.waitForTimeout(200);
  check("hub: back from a screen, focus is on the row it was opened from", (await focusedAttr(page, "data-hub-row")) === "services");
  await context.close();
}

/* SIT-003/004/005: one question at a time, edit-and-return, the lock once. */
{
  const { page, context } = await open({});
  await applicant(page);
  await page.goto(`${BASE}/sitter/apply/quiz`);
  await page.getByRole("button", { name: "Start", exact: true }).click();
  const next = page.getByRole("button", { name: "Continue" });
  check("assessment: « Question 1 of 10 » in words", (await page.getByRole("progressbar").getAttribute("aria-valuetext")) === "Question 1 of 10");
  check("assessment: Continue stays reachable and says why it cannot go on", (await next.getAttribute("aria-disabled")) === "true" && (await page.getByText("Write your answer to continue.").isVisible()));
  for (let i = 0; i < 10; i++) {
    /* Updated in the pre-beta: written answers. */
    await page.locator("#quiz-answer").fill(`Answer ${i + 1}`);
    await page.getByRole("button", { name: i === 9 ? "Review my answers" : "Continue" }).click();
  }
  await page.getByRole("button", { name: /^Change — Question 5 of 10/ }).click();
  check("assessment: the answer is there to change", (await page.locator("#quiz-answer").inputValue()) === "Answer 5");
  await page.locator("#quiz-answer").fill("Another fifth answer");
  await page.getByRole("button", { name: "Back to the review" }).click();
  await page.waitForTimeout(100);
  check("assessment: a changed answer goes back to the review, focus on that question", (await page.getByRole("heading", { level: 1 }).innerText()).includes("Review my answers") && (await focusedAttr(page, "data-review-item")) === "4");
  await page.getByRole("button", { name: "Finalise my answers" }).dblclick();
  check("assessment: a double click does not also confirm the lock", (await page.getByRole("button", { name: "Yes, finalise" }).count()) === 1 && (await page.evaluate(() => JSON.parse(localStorage.getItem("nidz.demo")).sitter.application.quiz.length)) === 0);
  await page.getByRole("button", { name: "Yes, finalise" }).click();
  await page.reload();
  const locked = clean(await page.locator("main").innerText());
  check("assessment: locked after a reload, completed and not passed, with no score", locked.includes("Assessment finalised") && locked.includes("There is no score") && !/\d+\s*\/\s*10|passed|certified/i.test(locked.replace(/not a certification/i, "")));
  check("assessment: the locked screen names the next step", locked.includes("Next step: Identity"));
  await context.close();
}

/* SIT-006: specimens only, each slot says its state, the action says what is missing. */
{
  const { page, context } = await open({});
  await applicant(page, { quiz: true });
  await page.goto(`${BASE}/sitter/apply/documents`);
  const save = page.getByRole("button", { name: /^Save/ });
  check("documents: no file input anywhere", (await page.locator('input[type="file"]').count()) === 0);
  check("documents: the action stays reachable and says what is missing", (await save.getAttribute("aria-disabled")) === "true" && (await page.getByText("Still needed: Front, Back, Selfie.").isVisible()));
  await save.focus();
  await page.keyboard.press("Enter"); // Playwright will not click an aria-disabled button; a keyboard user can press it.
  check("documents: pressing it goes to the first missing piece", (await page.evaluate(() => document.activeElement?.id)) === "slot-front");
  await page.locator('[for="specimen-nid-front-a"]').click();
  check("documents: a chosen piece says so in words", (await page.locator("section[aria-labelledby=slot-front]").innerText()).includes("Selected"));
  await context.close();
}

/* SIT-007: the privacy text and the commitments come before the send; a refusal says why. */
{
  const { page, context } = await open({});
  await applicant(page, { quiz: true, identity: true });
  await page.goto(`${BASE}/sitter/apply/submit`);
  const order = await page.evaluate(() => {
    const privacy = document.getElementById("submit-privacy");
    const acks = document.querySelector("fieldset");
    return Boolean(privacy && acks && privacy.compareDocumentPosition(acks) & Node.DOCUMENT_POSITION_FOLLOWING);
  });
  check("submit: « Your information » is read before the commitment that says it was read", order);
  await page.getByRole("button", { name: "Send my application" }).focus();
  await page.keyboard.press("Enter"); // aria-disabled until ready: pressed by keyboard
  check("submit: unticked commitments are refused in words, focus on the first", (await page.getByRole("alert").innerText()).includes("Tick the three commitments") && (await page.evaluate(() => document.activeElement?.getAttribute("role"))) === "checkbox");
  for (const ack of ["I confirm that the information", "I commit to caring for animals", "I have read how my information is used"]) await page.getByText(ack).click();
  await page.getByRole("button", { name: "Send my application" }).dblclick();
  await page.waitForURL(/\/sitter\/profile$/);
  const history = await page.evaluate(() => JSON.parse(localStorage.getItem("nidz.demo")).sitter.application.history);
  check("submit: a double activation sends one application", history.filter((e) => e.action === "submit").length === 1, JSON.stringify(history.map((e) => e.action)));
  await context.close();
}

/* 9. The admin demo (increment 5, ADM-R01 to ADM-R10). */
{
  const ADMIN_SESSION = JSON.stringify({ adminId: "admin-nadia", since: new Date().toISOString() });
  const asAdmin = async (opts) => {
    const r = await open({ state: seedState({ account: ACCOUNT }), ...opts });
    await r.context.addInitScript((a) => localStorage.setItem("ethala.admin.session", a), ADMIN_SESSION);
    return r;
  };
  const overflow = (page) => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  const shownCount = async (page) => Number((await page.locator("main p[aria-live]").innerText()).match(/(\d+) of/)?.[1]);

  /* ADM-R01: the phone row keeps the identity and the exit; the current section is outlined and current. */
  for (const width of [320, 390]) {
    const { page, context } = await asAdmin({ viewport: { width, height: 800 } });
    await page.goto(`${BASE}/admin/sitters`);
    const current = page.locator('nav[aria-label="Administration"] a[aria-current="page"]');
    const cur = await box(current);
    check(`admin ${width}: the current section is « Approved sitters », in view in the row`, (await current.innerText()).includes("Approved sitters") && cur.x >= 0 && cur.x + cur.width <= width + 1, JSON.stringify(cur));
    check(`admin ${width}: the fictional identity and the exit are on screen`, (await page.getByText("Nadia K.").first().isVisible()) && (await page.getByRole("button", { name: "Leave" }).isVisible()));
    check(`admin ${width}: no horizontal overflow`, (await overflow(page)) <= 1, String(await overflow(page)));
    if (width === 390) {
      await page.getByRole("button", { name: "Leave" }).click();
      await page.waitForURL(/\/admin\/login/);
      const st = await page.evaluate(() => ({ admin: localStorage.getItem("ethala.admin.session"), demo: JSON.parse(localStorage.getItem("nidz.demo") ?? "{}") }));
      check("admin: « Leave » ends the admin session and only that", !st.admin && st.demo.signedIn === true);
    }
    await context.close();
  }

  const { page, context } = await asAdmin({ viewport: { width: 1440, height: 900 } });
  /* ADM-R02: each count opens a list with exactly that many rows. */
  await page.goto(`${BASE}/admin`);
  for (const status of ["submitted", "inReview"]) {
    const card = page.locator(`section[aria-labelledby="q-${status}"]`);
    const n = Number((await card.locator("h3 span").first().innerText()).trim());
    check(`overview: the « ${status} » queue lists as many as it counts`, (await card.locator("li").count()) === n, String(n));
  }
  const totals = await page.locator('section[aria-labelledby="totals"] a').evaluateAll((els) => els.map((a) => ({ href: a.getAttribute("href"), n: Number(a.lastElementChild.textContent) })));
  for (const { href, n } of totals) {
    await page.goto(`${BASE}${href}`);
    await page.waitForTimeout(150);
    const rows = href.includes("reviews") ? await page.locator("#awaiting li").count() : await shownCount(page);
    check(`overview: the count ${n} opens ${href} with ${n} rows`, rows === n, `${rows}`);
  }

  /* ADM-R03 / R04: a real table with headers, combined filters with a live count, clear; no score. */
  await page.goto(`${BASE}/admin/applications`);
  check("list 1440: a table with column headers", (await page.getByRole("columnheader").count()) >= 6);
  const all = await shownCount(page);
  check("list: no numeric assessment score anywhere", !/\d+ ?\/ ?10/.test(await page.locator("main").innerText()));
  await page.getByRole("combobox").nth(0).selectOption("approved");
  const approved = await shownCount(page);
  await page.getByRole("combobox").nth(2).selectOption("walk");
  const both = await shownCount(page);
  check("list: two filters combine and the live count follows", approved < all && both <= approved && both > 0, `${all} → ${approved} → ${both}`);
  await page.getByRole("button", { name: "Clear filters" }).first().click();
  check("list: clearing brings every application back", (await shownCount(page)) === all && !page.url().includes("status="));
  await page.getByRole("link", { name: /Walid Kaci/ }).focus();
  await page.keyboard.press("Enter");
  await page.waitForURL(/\/admin\/applications\/.+/);
  check("list: Enter on a row opens that dossier", (await page.getByRole("heading", { level: 1 }).innerText()).includes("Walid Kaci"));
  const dossierUrl = page.url();

  /* ADM-R04 in the dossier. Updated in the pre-beta: written answers, how many
     were evaluated, never a score. */
  const quiz = await page.locator('section[aria-labelledby="d-quiz"]').innerText();
  check("dossier: the answers are read one by one, with no score", quiz.includes("Answers evaluated: 0 of 10") && !/\d+ ?\/ ?10/.test(quiz) && quiz.includes("There is no mark"), quiz.slice(0, 200));

  /* ADM-R06: every specimen says it is fictional; the expiry is clear of the stamp. */
  const figures = page.locator('section[aria-labelledby="d-identity"] figure');
  const nFig = await figures.count();
  let labelled = 0;
  for (let i = 0; i < nFig; i++) if ((await figures.nth(i).innerText()).includes("Fictional specimen")) labelled++;
  check("dossier: each specimen is labelled fictional", nFig >= 2 && labelled === nFig, `${labelled}/${nFig}`);
  const clash = await page.locator('section[aria-labelledby="d-identity"] svg').evaluateAll((svgs) =>
    svgs.some((svg) => {
      const stamp = svg.querySelector("g[transform] rect")?.getBoundingClientRect();
      return [...svg.querySelectorAll("text")].some((t) => {
        if (!/2\d{3}-\d{2}-\d{2}/.test(t.textContent)) return false;
        const r = t.getBoundingClientRect();
        return stamp && r.x < stamp.x + stamp.width && stamp.x < r.x + r.width && r.y < stamp.y + stamp.height && stamp.y < r.y + r.height;
      });
    }),
  );
  check("dossier: no expiry date runs under the stamp", !clash);

  /* ADM-R05: the index scrolls, marks and focuses; the rail stays in view. */
  const index = page.getByRole("navigation", { name: "Dossier sections" });
  await index.locator('a[href="#d-req"]').click();
  await page.waitForTimeout(1200);
  check("index: the chosen section is current and its heading has focus", (await index.locator('a[aria-current="location"]').getAttribute("href")) === "#d-req" && (await page.evaluate(() => document.activeElement?.id)) === "d-req");
  const rail = await box(page.locator("#d-decision"));
  check("index: the decision rail stays on screen while the dossier scrolls", rail && rail.y >= 0 && rail.y < 900, JSON.stringify(rail));

  /* ADM-R07: prerequisites stated before; a double confirmation writes one decision. */
  await page.getByRole("radio", { name: "Approve" }).click();
  const prereq = await page.locator("#d-decision").locator("xpath=..").innerText();
  check("decision: what approval needs is listed before it is tried", prereq.includes("To confirm") && prereq.includes("Answers evaluated: 0 of 10") && prereq.includes("No answer judged dangerous"));
  for (const c of await page.locator('aside[aria-labelledby="d-decision"] [role="checkbox"]').all()) await c.click();
  await page.getByRole("button", { name: "Confirm approval" }).click();
  /* Updated in the pre-beta: ten evaluated answers replace the justification. */
  check("decision: refused while the answers are not evaluated, with the reason", (await page.locator('aside[aria-labelledby="d-decision"]').innerText()).includes("Evaluate all ten answers before approving."));
  await evaluateAnswers(page);
  await page.getByRole("button", { name: "Confirm approval" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Confirm approval" }).dblclick();
  await page.waitForTimeout(400);
  const history = await page.locator('section[aria-labelledby="d-history"] li').allInnerTexts();
  check("decision: a double confirmation records one approval", history.filter((h) => h.startsWith("Application approved")).length === 1, history.slice(0, 3).join(" | "));

  /* ADM-R10: the dossier's address survives a reload and a fresh sign-in. */
  await page.reload();
  check("dossier: a reload keeps the dossier", (await page.getByRole("heading", { level: 1 }).innerText()).includes("Walid Kaci"));
  check("admin: no page errors", page.errors.length === 0, page.errors.join(" | "));
  await context.close();
  {
    const { page, context } = await open({ state: seedState({ account: ACCOUNT }), viewport: { width: 1440, height: 900 } });
    await page.goto(dossierUrl);
    await page.waitForURL(/\/admin\/login\?next=/);
    await page.getByRole("radio", { name: /Nadia K\./ }).click();
    await page.getByRole("button", { name: /Enter|Open/ }).first().click();
    await page.waitForURL((u) => dossierUrl.endsWith(u.pathname));
    check("admin: signing in from a dossier address returns to that dossier", (await page.getByRole("heading", { level: 1 }).innerText()).includes("Walid Kaci"));
    await context.close();
  }

  /* RTL: the index reads right to left. */
  {
    const { page, context } = await asAdmin({ lang: "ar", viewport: { width: 1440, height: 900 } });
    await page.goto(`${BASE}/admin/applications`);
    await page.locator("main tbody a").first().click();
    await page.waitForURL(/\/admin\/applications\/.+/);
    const links = page.locator('nav[aria-label="أقسام الملف"] a:visible');
    const [first, last] = [await box(links.first()), await box(links.last())];
    check("AR: the dossier index runs right to left", first && last && first.x > last.x);
    check("AR: no horizontal overflow on the dossier", (await overflow(page)) <= 1);
    await context.close();
  }
}

/* 10. Cross-role (increment 6). Paramètres: a rail beside the section from
   1024 px, /settings in place with no redirect, Back never loops (D06,
   OWN-016). Version and build apart (D17, OWN-018). What leaves the device,
   written after the network trace (OWN-017). Messages: list and conversation
   side by side from 1024 px, a screen of its own below (D05, OWN-014). */
{
  const FAKE = /\b(sent|delivered|seen|read by)\b|message sent/i;
  {
    const { page, context } = await open({ state: owner(), viewport: { width: 1440, height: 900 } });
    await page.goto(`${BASE}/account`);
    await page.getByRole("link", { name: "Settings" }).click();
    await page.waitForURL(/\/settings$/);
    await page.waitForTimeout(300);
    const rail = page.locator('main nav[aria-label="Settings"] a');
    check("settings wide: /settings stays /settings (no redirect)", new URL(page.url()).pathname === "/settings");
    /* Updated in ETHALA 1.6: eight sections in three categories; the first is
       « Account security ». */
    check("settings wide: the rail lists eight sections", (await rail.count()) === 8);
    check("settings wide: the first section is open in place and current", (await page.locator('main nav a[aria-current="page"]').innerText()).includes("Account security") && (await page.getByRole("heading", { level: 2, name: "Account security" }).count()) === 1);
    await rail.filter({ hasText: "Notifications" }).click();
    await page.waitForURL(/\/settings\/notifications$/);
    await page.waitForTimeout(200);
    check("settings wide: choosing a section swaps the content", (await page.getByRole("heading", { level: 2, name: "Notifications" }).count()) === 1);
    check("settings wide: the rail keeps the focus and moves aria-current", await page.evaluate(() => document.activeElement?.getAttribute("aria-current") === "page" && document.activeElement.textContent.includes("Notifications")));
    await page.goBack();
    await page.waitForURL(/\/account$/);
    check("settings wide: Back leaves Paramètres for where it came from (no loop)", new URL(page.url()).pathname === "/account");
    await page.goto(`${BASE}/settings/legal`);
    /* Updated in ETHALA 1.6: the licences are folded (progressive disclosure). */
    await page.getByRole("button", { name: "See the licences" }).click();
    await page.waitForTimeout(350);
    const legal = clean(await page.locator("main").innerText());
    check("legal: the version is the 1.5 milestone, never « 1.0 »", legal.includes("ETHALA 1.5") && !/ETHALA 1\.0\b/.test(legal));
    check("legal: the build identifier is its own row (dev server: a development copy)", legal.includes("Build") && legal.includes("development copy"));
    check("legal: MapLibre GL JS and OpenStreetMap are listed with their licences", legal.includes("MapLibre GL JS") && legal.includes("BSD-3-Clause") && legal.includes("OpenStreetMap") && legal.includes("ODbL 1.0"));
    /* Updated in ETHALA 1.6: in « Privacy and data », folded under « How your data is kept ». */
    await page.goto(`${BASE}/settings/privacy`);
    await page.getByRole("button", { name: "How your data is kept" }).click();
    await page.waitForTimeout(350);
    const security = clean(await page.locator("main").innerText());
    check("security: « What leaves your device » names the tile service", security.includes("What leaves your device") && security.includes("OpenStreetMap") && security.includes("IP address"));
    check("settings wide: no page errors", page.errors.length === 0, page.errors.join(" | "));
    await context.close();
  }
  for (const lang of ["en", "fr", "ar"]) {
    const { page, context } = await open({ lang, state: owner() });
    await page.goto(`${BASE}/policies`);
    const text = clean(await page.locator("main").innerText());
    check(`policies ${lang}: no « no third-party service » claim, the tile transfer is stated`, !/no third-party service|aucun service tiers|خدمة طرف ثالث/.test(text) && text.includes("OpenStreetMap"));
    await context.close();
  }
  {
    const { page, context } = await open({ state: owner() });
    await page.goto(`${BASE}/settings`);
    check("settings phone: the index (eight rows, no section open)", (await page.locator("main nav a").count()) === 8 && (await page.getByRole("heading", { level: 2 }).count()) === 0);
    await page.getByRole("link", { name: /Account security/ }).click();
    await page.waitForURL(/\/settings\/security$/);
    check("settings phone: a section is its own screen", (await page.getByRole("heading", { level: 1, name: "Account security" }).count()) === 1);
    await page.goBack();
    await page.waitForURL(/\/settings$/);
    check("settings phone: Back returns to the index", (await page.locator("main nav a").count()) === 8);
    await context.close();
  }

  const T1 = new Date(Date.now() - 3600e3).toISOString();
  const unread = { id: "c-unread", sitterId: "amina-b", ownerName: "Lina K.", createdAt: T1, context: { pet: null, careType: null, dates: null, communeCode: null }, messages: [{ id: "m1", author: "sitter", text: "Hello", createdAt: T1 }], seen: { owner: null, sitter: T1 } };
  {
    const { page, context } = await open({ state: seedState({ account: ACCOUNT, capabilities: { owner: true, sitter: false }, conversations: [unread] }), viewport: { width: 1440, height: 900 } });
    await page.goto(`${BASE}/messages`);
    await page.waitForTimeout(300);
    check("messages wide: nothing opens by itself — a prompt beside the list", (await page.getByText("Choose a conversation").count()) === 1);
    check("messages wide: …so the conversation is still unread", (await storedState(page)).conversations[0].seen.owner === null);
    await page.goto(`${BASE}/messages/to/karim-b`);
    await page.locator("#message-field").fill("Hello, are you free in August?");
    await page.getByRole("button", { name: "Add the message" }).click();
    await page.waitForURL(/\/messages\/conv-/);
    await page.waitForTimeout(300);
    check("messages wide: list and conversation together at the conversation's address", (await page.locator("[data-conversation]").count()) === 2 && (await page.locator("#conversation-title").count()) === 1);
    check("messages wide: the open conversation is current in the list", (await page.locator('[data-conversation][aria-current="page"]').count()) === 1);
    check("messages wide: focus stays in the composer after the first message", await page.evaluate(() => document.activeElement?.id === "message-field"));
    check("messages wide: the composer is in view without scrolling", await page.evaluate(() => { const r = document.querySelector("#message-field").getBoundingClientRect(); return scrollY === 0 && r.bottom <= innerHeight; }));
    check("messages wide: the Messages tab stays current", (await page.locator('header a[aria-current="page"]').innerText()).includes("Messages"));
    check("messages wide: no sent / delivered / read wording", !FAKE.test(clean(await page.locator("main").innerText())));
    await page.reload();
    await page.waitForTimeout(500);
    check("messages wide: both survive a reload", (await page.locator("[data-conversation]").count()) === 2 && (await page.locator("#conversation-title").count()) === 1);
    const history = await page.evaluate(() => history.length);
    await page.locator('[data-conversation="c-unread"]').click();
    await page.waitForURL(/\/messages\/c-unread$/);
    await page.waitForTimeout(200);
    check("messages wide: choosing a row keeps the focus on it and adds no history entry", (await page.evaluate(() => document.activeElement?.getAttribute("data-conversation"))) === "c-unread" && (await page.evaluate(() => history.length)) === history);
    check("messages wide: opening it marks it seen", (await storedState(page)).conversations.find((c) => c.id === "c-unread").seen.owner !== null);
    check("messages wide: no page errors", page.errors.length === 0, page.errors.join(" | "));
    await context.close();
  }
  {
    const { page, context } = await open({ state: seedState({ account: ACCOUNT, capabilities: { owner: true, sitter: false }, conversations: [unread] }) });
    await page.goto(`${BASE}/messages`);
    await page.locator('[data-conversation="c-unread"]').click();
    await page.waitForURL(/\/messages\/c-unread$/);
    await page.waitForTimeout(300);
    check("messages phone: the conversation is a screen of its own (no site navigation)", (await page.locator("header nav").count()) === 0 && (await page.getByRole("heading", { level: 1, name: "Amina B." }).count()) === 1);
    await page.goBack();
    await page.waitForURL(/\/messages$/);
    await page.waitForTimeout(300);
    check("messages phone: Back returns to the list with focus on the row", (await page.evaluate(() => document.activeElement?.getAttribute("data-conversation"))) === "c-unread");
    await context.close();
  }
}

/* 11. One filters/place dialog (OWN-007): a side panel from 720 px, at the
   inline end (the left in Arabic), a bottom sheet below; focus kept inside,
   Escape closes it and gives the focus back to the chip; « Réinitialiser » and
   « Voir les résultats » stay in view on a short phone. */
{
  /* The page's own width: the scrollbar keeps its room beside it. */
  const panelBox = (page) => page.getByRole("dialog").evaluate((d) => { const r = d.getBoundingClientRect(); return { l: Math.round(r.left), r: Math.round(r.right), t: Math.round(r.top), b: Math.round(r.bottom), w: Math.round(r.width), page: Math.round(document.body.getBoundingClientRect().width) }; });
  {
    const { page, context } = await open({ viewport: { width: 1440, height: 900 }, state: owner() });
    await page.goto(`${BASE}/?view=explore`);
    const chip = page.getByRole("button", { name: /^Filters/ });
    await chip.focus();
    await page.keyboard.press("Enter");
    await page.getByRole("dialog").waitFor();
    await page.waitForTimeout(400);
    const box = await panelBox(page);
    check("filters wide: a side panel at the inline end, full height", box.r === box.page && box.t === 0 && box.b === 900 && box.w < 520, JSON.stringify(box));
    let inside = true;
    for (let i = 0; i < 25; i++) {
      await page.keyboard.press("Tab");
      if (!(await page.evaluate(() => !!document.activeElement?.closest("[role=dialog]")))) inside = false;
    }
    check("filters wide: Tab stays inside the panel", inside);
    const dialog = page.getByRole("dialog");
    check("filters wide: Reset and Show results are in view", (await dialog.getByRole("button", { name: "Reset" }).isVisible()) && (await dialog.getByRole("button", { name: "Show results" }).isVisible()));
    await page.keyboard.press("Escape");
    await page.waitForTimeout(400);
    check("filters wide: Escape closes it and the focus is back on the chip", (await page.getByRole("dialog").count()) === 0 && (await page.evaluate(() => /^Filters/.test(document.activeElement?.getAttribute("aria-label") ?? document.activeElement?.textContent ?? ""))));
    await context.close();
  }
  {
    const { page, context } = await open({ viewport: { width: 1440, height: 900 }, lang: "ar", state: owner() });
    await page.goto(`${BASE}/?view=explore`);
    await page.locator("main").getByRole("button").filter({ has: page.locator('[data-symbol="slider.horizontal.3"]') }).first().click();
    await page.getByRole("dialog").waitFor();
    await page.waitForTimeout(400);
    const box = await panelBox(page);
    check("filters wide, Arabic: the panel opens on the left", box.l === 0 && box.b === 900, JSON.stringify(box));
    await context.close();
  }
  {
    const { page, context } = await open({ viewport: { width: 390, height: 600 }, state: owner() });
    await page.goto(`${BASE}/?view=explore`);
    await page.getByRole("button", { name: /^Filters/ }).click();
    await page.getByRole("dialog").waitFor();
    await page.waitForTimeout(400);
    const box = await panelBox(page);
    const dialog = page.getByRole("dialog");
    const inView = async (name) => { const r = await dialog.getByRole("button", { name }).boundingBox(); return !!r && r.y >= 0 && r.y + r.height <= 600; };
    check("filters phone: a bottom sheet", box.b === 600 && box.l === 0 && box.r === box.page, JSON.stringify(box));
    check("filters phone 390×600: Reset and Show results stay in view", (await inView("Reset")) && (await inView("Show results")));
    await page.keyboard.press("Escape");
    await page.waitForTimeout(400);
    check("filters phone: closing gives the focus back to the chip", await page.evaluate(() => document.activeElement?.getAttribute("aria-label") === "Filters"));
    await context.close();
  }
}

/* 12. SIT-014: the rejected state — the team's reason in words, the parts
   open to change, nothing public or active, no overflow at 320 px. */
{
  const reason = "The emergency plan needs a named vet.";
  for (const width of [320, 1440]) {
    const { page, context } = await open({ viewport: { width, height: 900 } });
    await applicant(page, { status: "rejected", quiz: true, identity: true, acks: true, extra: { rejectionReason: reason } });
    await page.goto(`${BASE}/sitter/profile`);
    const main = clean(await page.locator("main").innerText());
    check(`hub rejected ${width}: titled as not accepted, with the team's reason`, main.includes("Application not accepted") && main.includes(reason));
    check(`hub rejected ${width}: one action — change the application and send it again`, await page.getByRole("link", { name: "Change and send again" }).isVisible());
    check(`hub rejected ${width}: nothing says public or active`, !/Your profile is (public|active|visible)/i.test(main));
    check(`hub rejected ${width}: no horizontal overflow`, await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth));
    await context.close();
  }
}

/* 13. SIT-012: the sitter's animal categories at 390 — an empty selection is
   refused with a message and the focus on the group; a category toggles by
   keyboard and says so; the last one can be reached above the action bar. */
{
  const { page, context } = await open({ viewport: { width: 390, height: 844 } });
  await applicant(page, { status: "draft" });
  await page.evaluate(() => {
    const st = JSON.parse(localStorage.getItem("nidz.demo"));
    st.sitter.profile.acceptedSpecies = [];
    localStorage.setItem("nidz.demo", JSON.stringify(st));
  });
  await page.goto(`${BASE}/sitter/profile/animals`);
  const boxes = page.locator("main").getByRole("checkbox");
  await page.getByRole("button", { name: /^Save/ }).click();
  check("animals: an empty selection is refused with a message", page.url().includes("/sitter/profile/animals") && (await page.getByText("State at least one species you can look after.").isVisible()));
  check("animals: the focus goes to the categories", await page.evaluate(() => /Animal categories/.test(document.activeElement?.getAttribute("aria-label") ?? document.activeElement?.textContent ?? "")));
  await boxes.first().focus();
  await page.keyboard.press("Space");
  check("animals: Space ticks a category and it is announced as checked", (await boxes.first().getAttribute("aria-checked")) === "true");
  const last = boxes.last();
  await last.scrollIntoViewIfNeeded();
  const lastBox = await last.boundingBox();
  const barTop = await page.evaluate(() => { const b = [...document.querySelectorAll("button")].find((e) => /^Save/.test(e.textContent.trim())); let n = b; while (n && getComputedStyle(n).position !== "fixed" && getComputedStyle(n).position !== "sticky") n = n.parentElement; return (n ?? b).getBoundingClientRect().top; });
  check("animals 390: the last category is reachable above the action bar", !!lastBox && lastBox.y + lastBox.height <= barTop + 1, JSON.stringify({ bottom: lastBox && Math.round(lastBox.y + lastBox.height), barTop: Math.round(barTop) }));
  await context.close();
}

await done();
