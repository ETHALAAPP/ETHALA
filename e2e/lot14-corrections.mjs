/* ---------------------------------------------------------------------------
   Nidz 1.4 corrections — profile sections, one back button, no overlapping
   prices.

   1. (ETHALA 1.0) The sitter profile's sections are open, in order, and the
      restrictions are readable without a tap.
   2. The back control is one shape — white, round, an ink arrow — in the same
      place on a browsable screen and on a flow step, and stays in view while
      the page scrolls.
   3. In the profile's "Services et tarifs", a price never collides with its
      service: at 320px it drops under it, in all three languages.
   ------------------------------------------------------------------------ */
import { ACCOUNT, BASE, check, done, open, publishedSitter, seedState } from "./lib.mjs";

const owner = seedState({ account: ACCOUNT, capabilities: { owner: true, sitter: false }, activeWorkspace: "owner" });

/* 1. Sections ---------------------------------------------------------- */
/* Retired in ETHALA 1.0: « the three sections are folds, closed by default »
   and every fold check under it (summary, count, chevron, Space, reduced
   motion). The 1.0 brief opens the profile: OPEN sections separated by
   hairlines, in a fixed order, with the restrictions readable without a tap.
   The guarantees the folds existed for — a decisive restriction is never
   hidden, and the outline keeps its headings — are checked on the new page. */
{
  const { context, page } = await open({ lang: "fr", state: owner });
  await page.goto(`${BASE}/sitters/amina-b`);
  /* Updated in ETHALA 1.5: scoped to the profile sheet — from 1024 px the
     « Votre demande » panel (an h2 of its own) sits beside it, outside the
     profile's section order. */
  const headings = (await page.locator("main article h2").allInnerTexts()).map((h) => h.trim());
  const order = ["Services et tarifs", "Accueil & compatibilité", "Disponibilités", "Expérience & présentation", "Avis & expériences"];
  const at = order.map((title) => headings.findIndex((h) => h.replace(/[’]/g, "'") === title));
  check("profile: open sections, in the 2.0 order", at.every((i, n) => i >= 0 && (n === 0 || i > at[n - 1])), headings.join(" | "));
  check("…and the reviews last", /Avis/.test(headings.at(-1) ?? ""), headings.at(-1));
  check("prices and calendar available without expanding details", await page.locator("#profile-services").isVisible() && await page.locator("[data-iso]").first().isVisible());
  check("restrictions: every limit readable without a tap", (await page.getByText("Je ne peux pas accueillir de chat", { exact: false }).isVisible()) && (await page.getByText("Je ne garde pas de chien non sociable").isVisible()));
  /* Updated in ETHALA 2.0: terracotta is gone; the tile is Soft Teal. */
  check("restrictions: one pictogram per limit", await page.locator("section[aria-labelledby='profile-restrictions'] li").evaluateAll((items) => items.length > 2 && items.every((li) => li.querySelectorAll(".bg-primary-soft").length === 1)));
  /* Pre-beta: what the sitter refuses and requires is in the same section. */
  check("restrictions: the health requirements are read in the same place", await page.getByText("Exige que les autres vaccinations soient à jour").first().isVisible());
  /* The hosting details are one tap away and the grid says what was not stated. */
  const details = page.getByRole("button", { name: "Voir le détail de l'accueil" });
  check("hosting: details closed, one tap away", (await details.getAttribute("aria-expanded")) === "false");
  await details.click();
  check("hosting: the details open", (await page.getByRole("button", { name: "Masquer le détail" }).getAttribute("aria-expanded")) === "true");
  await context.close();
}

/* 2. Back ---------------------------------------------------------------- */
{
  const { context, page } = await open({ lang: "fr", state: owner, viewport: { width: 360, height: 740 } });
  await page.goto(`${BASE}/sitters/amina-b`);
  const back = page.getByRole("button", { name: "Retour" });
  check("profile: exactly one Back control", (await back.count()) === 1);
  /* Updated: the bar is fixed (the page passes under it), sticky before. */
  check("…inside the top bar that stays in view", await back.evaluate((el) => ["sticky", "fixed"].includes(getComputedStyle(el.closest("header") ?? el).position)));
  const look = await back.evaluate((el) => {
    const s = getComputedStyle(el);
    const svg = getComputedStyle(el.querySelector("svg"));
    return { bg: s.backgroundColor, radius: s.borderRadius, w: el.offsetWidth, h: el.offsetHeight, ink: svg.color };
  });
  /* ETHALA 1.0: the control sits on the space's surface (#FFF9F2 on the owner
     side) rather than pure white; still opaque, round and 44px. */
  const light = (() => { const [r, g, b] = look.bg.match(/\d+/g).map(Number); return r > 240 && g > 235 && b > 225 && !look.bg.startsWith("rgba"); })();
  check("…light surface, round, 44px", light && look.w === 44 && look.h === 44 && parseFloat(look.radius) >= 22, JSON.stringify(look));
  const [r, g, b] = look.ink.match(/\d+/g).map(Number);
  check("…with an ink (near-black) arrow", r < 40 && g < 45 && b < 45, look.ink);
  const before = await back.boundingBox();
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await page.waitForTimeout(150);
  const after = await back.boundingBox();
  check("…still in view, same place, after scrolling to the end", after && after.y === before.y && after.x === before.x, `${JSON.stringify(before)} → ${JSON.stringify(after)}`);
  /* Nothing of the page is drawn under the button: the bar is opaque. */
  const barBg = await back.evaluate((el) => getComputedStyle(el.closest("header")).backgroundColor);
  check("…on an opaque bar", !barBg.includes("rgba") || barBg.endsWith(", 1)"), barBg);

  /* Same place on a flow step. */
  await page.goto(`${BASE}/sitter/start`);
  const flowBack = await page.getByRole("button", { name: "Retour" }).boundingBox();
  check("flow step: Back in the same place and size as on the profile", flowBack && flowBack.x === before.x && flowBack.y === before.y && flowBack.width === before.width, `${JSON.stringify(flowBack)} vs ${JSON.stringify(before)}`);

  /* And on a browsable page with little content. */
  await page.goto(`${BASE}/help`);
  const helpBack = await page.getByRole("button", { name: "Retour" }).boundingBox();
  check("Help: Back in the same place", helpBack && helpBack.x === before.x && helpBack.y === before.y);
  await context.close();
}
{
  const { context, page } = await open({ lang: "ar", state: owner, viewport: { width: 360, height: 740 } });
  await page.goto(`${BASE}/sitters/amina-b`);
  const box = await page.locator("header button").first().boundingBox();
  check("Arabic: Back at the inline start (top right)", box && box.x + box.width > 300, JSON.stringify(box));
  await context.close();
}

/* 3. Prices ---------------------------------------------------------------- */
const sitter = publishedSitter({ services: ["boarding", "atOwner", "walk"], rates: { boarding: 12500, atOwner: 11200, walk: 600 } });
const sitterState = seedState({ account: ACCOUNT, capabilities: { owner: true, sitter: true }, activeWorkspace: "sitter", sitter });
for (const lang of ["fr", "en", "ar"]) {
  const { context, page } = await open({ lang, state: sitterState, viewport: { width: 320, height: 740 } });
  await page.goto(`${BASE}/sitter/preview`);
  const collisions = await page.evaluate(() => {
    /* ETHALA 1.0: « Services et tarifs » is its own open section, one row per
       service: the name, then the amount over its unit. */
    const rows = [...document.querySelectorAll('section[aria-labelledby="profile-services"] li')];
    const textRect = (el) => {
      const r = document.createRange();
      r.selectNodeContents(el);
      return r.getBoundingClientRect();
    };
    let bad = 0;
    for (const row of rows) {
      const name = row.querySelector(":scope > span:nth-of-type(2)");
      const amount = row.querySelector(":scope > span:last-child > span:first-child");
      if (!name || !amount) continue;
      const a = textRect(name);
      const b = textRect(amount);
      const overlap = Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1;
      if (overlap) bad += 1;
    }
    return { rows: rows.length, bad };
  });
  check(`preview ${lang} @320: ${collisions.rows} services, no price over its service`, collisions.rows === 3 && collisions.bad === 0, JSON.stringify(collisions));
  check(`preview ${lang} @320: no sideways scroll`, await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth));
  await context.close();
}

await done();
