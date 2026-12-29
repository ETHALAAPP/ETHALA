/* Audit 1.3 LOT 09 — fluidity, mobile, accessibility, identity guards. */
import { ACCOUNT, BASE, check, clean, done, isoIn, open, publishedSitter, seedState } from "./lib.mjs";

const pet = { id: "pet-rex", name: "Rex", age: "", sex: "unknown", notes: "", care: {}, species: "dog", details: { size: "medium" } };
const req = { id: "req-1", createdAt: "2026-11-20T10:00:00.000Z", sitterId: "amina-b", pet, careType: "boarding", dates: { start: isoIn(5), end: isoIn(7) }, communeCode: "hydra", ownerName: "Lina K.", displayedRate: { amount: 1200, careType: "boarding" }, status: "pending", respondedAt: null };
const state = seedState({ account: ACCOUNT, capabilities: { owner: true, sitter: true }, sitter: publishedSitter(), pets: [pet], requests: [req] });
const ROUTES = [
  "/",
  "/search?species=dog&wilaya=alger",
  "/sitters/amina-b?species=dog&care=boarding",
  "/owner/requests",
  "/owner/requests/req-1",
  "/owner/pets",
  "/owner/pets/pet-rex",
  "/account",
  "/settings",
  "/messages?tab=notifications",
  "/help",
  `/owner/request/amina-b?care=boarding&from=${isoIn(3)}&to=${isoIn(5)}`,
  "/sitter/profile",
  "/sitter/requests",
];

async function sweep(page) {
  return page.evaluate(() => {
    const out = { scroll: document.documentElement.scrollWidth > window.innerWidth, small: [], unnamed: 0, h1: document.querySelectorAll("h1").length };
    for (const el of document.querySelectorAll("a, button, [role=radio], [role=checkbox], [role=combobox]")) {
      const b = el.getBoundingClientRect();
      const s = getComputedStyle(el);
      if (!b.width || !b.height || s.visibility === "hidden" || el.closest("[aria-hidden=true], [inert]")) continue;
      /* Updated in ETHALA 1.5: a visually hidden skip link (1 × 1 px until it
         is focused) is not a pointer target; lot22 measures it focused. */
      if (b.width <= 1 && b.height <= 1) continue;
      const inlineText = el.tagName === "A" && s.display === "inline";
      /* Updated in ETHALA 1.5: a control inside its own <label> (a settings
         switch row) is reached through that label — the label's box is the
         target and its text the accessible name, as browsers compute them. */
      const label = el.labels?.length ? [...el.labels].find((l) => l.contains(el)) : null;
      /* Updated: a target can be taller than its box (`::after`, on the cards
         a short window draws smaller): what is pressed there answers. */
      const reach = Math.max(0, -parseFloat(getComputedStyle(el, "::after").top || "0")) * (b.height / (el.offsetHeight || b.height));
      const height = Math.round(Math.max(b.height + 2 * (reach || 0), label ? label.getBoundingClientRect().height : 0));
      if (!inlineText && height < 44) out.small.push(`${(el.textContent || el.getAttribute("aria-label") || "").trim().slice(0, 24)}:${Math.round(height)}`);
      const name = (el.getAttribute("aria-label") || el.getAttribute("aria-labelledby") || el.textContent || (el.labels ? [...el.labels].map((l) => l.textContent).join(" ") : "") || "").trim();
      if (!name) out.unnamed += 1;
    }
    return out;
  });
}

for (const [lang, width] of [["fr", 320], ["ar", 390], ["fr", 768], ["ar", 1280]]) {
  const { page, context } = await open({ lang, viewport: { width, height: width < 700 ? 700 : 900 }, state });
  const problems = [];
  for (const route of ROUTES) {
    await page.goto(`${BASE}${route}`);
    /* Measured at rest: what opens on arrival (the bell's panel) grows into place. */
    await page.waitForTimeout(150);
    await page.waitForFunction(() => document.getAnimations().every((a) => a.playState !== "running" || a.effect?.getComputedTiming().endTime === Infinity), null, { timeout: 5000 });
    const r = await sweep(page);
    if (r.scroll) problems.push(`${route}: horizontal scroll`);
    if (r.small.length) problems.push(`${route}: small targets ${r.small.slice(0, 3).join(", ")}`);
    if (r.unnamed) problems.push(`${route}: ${r.unnamed} unnamed control(s)`);
    if (r.h1 !== 1) problems.push(`${route}: ${r.h1} h1`);
  }
  check(`${lang} ${width}px: ${ROUTES.length} screens — no sideways scroll, 44px targets, named controls, one h1`, problems.length === 0, problems.slice(0, 4).join(" | "));
  check(`${lang} ${width}px: no page errors`, page.errors.length === 0, page.errors.slice(0, 2).join(" | "));
  await context.close();
}

/* No app footer (removed after ETHALA 1.0): Help/Policies live in Compte. */
{
  const { page, context } = await open({ state });
  await page.goto(`${BASE}/owner/pets`);
  check("390px: no app footer", (await page.locator(".workspace-shell footer").count()) === 0);
  await page.goto(`${BASE}/account`);
  check("390px: contact and Help in the profile, legal information in Settings",
    await page.locator('main a[href="/contact"]').first().isVisible() &&
    await page.locator('main a[href="/help"]').first().isVisible() &&
    !(await page.locator('main a[href="/legal"],main a[href="/policies"]').count()));
  await page.locator('main a[href="/settings"]').first().click();
  await page.locator('main a[href="/settings/legal"]').click();
  await page.locator('main a[href="/legal"]').waitFor();
  check("390px: legal information and terms reachable through settings",await page.locator('main a[href="/terms"]').isVisible());
  await page.goto(`${BASE}/account`);
  /* Focus follows navigation to the new screen's heading. */
  await page.locator('nav.md\\:hidden a[aria-label^="Requests"]').click();
  await page.waitForURL(/\/owner\/requests$/);
  const focused = await page
    .waitForFunction(() => document.activeElement?.tagName === "H1", null, { timeout: 5000 })
    .then(() => true, () => false);
  check("after a tab, focus is on the new screen's heading", focused);
  /* Retired since the Onlook pass: the request no longer carries the « nothing
     was sent » notice (the local notices left the journeys). What stays: a
     waiting request is never shown as answered. */
  await page.goto(`${BASE}/owner/requests/req-1`);
  const text = clean(await page.locator("main").innerText());
  check("request detail: waiting, never presented as accepted", /Waiting/.test(text) && !/Accepted/.test(text));
  await context.close();
}

/* Updated: the app footer is gone on desktop too, and a short screen has no
   page scroll of its own (the shell is exactly the viewport). */
{
  const { page, context } = await open({ viewport: { width: 1280, height: 900 }, state });
  await page.goto(`${BASE}/account`);
  check("desktop: no app footer", (await page.locator(".workspace-shell footer").count()) === 0);
  await context.close();
}

/* Identity of 1.4 (design system amendments 0.1-A/B): the mist ground, Readex
   Pro for both scripts, no Playfair. Reduced motion honoured. */
{
  const { page, context } = await open({ state, reducedMotion: "reduce" });
  await page.goto(`${BASE}/`);
  const look = await page.evaluate(() => ({ bg: getComputedStyle(document.body).backgroundColor, font: getComputedStyle(document.body).fontFamily }));
  /* Retired in ETHALA 1.0: « mist application ground » (#EDF2F0). The ground
     follows the active space now — the owner's is #F5E7D6. */
  check("owner space ground (ETHALA 1.0: #F5E7D6)", look.bg === "rgb(245, 231, 214)", look.bg);
  check("Readex Pro first, no Playfair", /^"?Readex Pro/.test(look.font) && !/Playfair/i.test(look.font), look.font);
  const dur = await page.evaluate(() => {
    const el = document.createElement("div");
    el.className = "animate-fade-in";
    document.body.appendChild(el);
    return getComputedStyle(el).animationDuration;
  });
  check("prefers-reduced-motion shortens animations", dur === "1e-05s" || dur === "0.00001s" || parseFloat(dur) < 0.001, dur);
  await context.close();
}

await done();
