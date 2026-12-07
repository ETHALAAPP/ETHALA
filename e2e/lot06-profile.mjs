/* Audit 1.3 LOT 06 — a profile readable in a few seconds, one component for
   the owner's page and the sitter's preview.
   Nidz 1.7: dog sizes are retired from the search (§9); the glance states
   the animals accepted and, where a sitter restricts them, the breeds.
   ETHALA 1.0 §5.2: open sections in the brief's order, and ONE pinned
   action bar (starting rate and unit, messages, « Demander une garde »)
   that hides no content. The price moved from an in-page glance line into
   that bar; the checks below follow it there, with the same intent. */
import { ACCOUNT, BASE, check, clean, done, open, publishedSitter, seedState } from "./lib.mjs";

const inFirstScreen = (locator) =>
  locator.evaluate((el) => {
    const r = el.getBoundingClientRect();
    return r.top >= 0 && r.bottom <= window.innerHeight;
  });

{
  const { page, context } = await open({ state: seedState() });
  await page.goto(`${BASE}/sitters/amina-b?species=dog&care=boarding&wilaya=alger`);
  await page.waitForSelector("h1");
  const main = page.locator("main");
  check("first screen: the name", await inFirstScreen(page.locator("h1")));
  check("first screen: the commune", await inFirstScreen(main.getByText("Hydra, Algiers").first()));
  /* 1.0: the category is « Dog »; on the first screen it is said as the fit
     (« Accepts dogs ») and the « Animals accepted » section starts there. */
  check("first screen: the animals accepted", (await inFirstScreen(main.getByText("Accepts dogs").first())) && (await inFirstScreen(main.getByRole("heading", { name: "Animals accepted" }))));
  /* 1.0: the service asked for is on the first screen, and its price with
     its unit rides in the pinned action bar beside « Request care ». */
  const bar = page.locator(".fixed").filter({ has: page.getByRole("link", { name: "Request care" }) });
  check("first screen: the service asked for", await inFirstScreen(main.getByText("Boarding at the sitter's home", { exact: true }).first()));
  check("first screen: its price and unit, in the pinned action bar", (await inFirstScreen(bar.getByText(/DZD\s?1,200/))) && /per night/.test(await bar.innerText()));
  check("the action bar also opens a message", (await bar.getByRole("link", { name: /Amina B\./ }).count()) === 1);
  const ctas = page.getByRole("link", { name: "Request care" });
  let visible = 0;
  for (let i = 0; i < (await ctas.count()); i++) if (await ctas.nth(i).isVisible()) visible += 1;
  check("exactly one visible 'Request care', on the first screen", visible === 1 && (await inFirstScreen(ctas.filter({ visible: true }).first())));
  const text = clean(await main.innerText());
  check("a concrete reason, stated as matching the search", text.includes("Accepts dogs") && !/(small|medium|large) dogs/i.test(text));
  /* Audit 1.3 put limits before « About »; the 1.0 brief fixes another
     order (§5.2: … À propos, Conditions d'accueil, Restrictions,
     Disponibilités, Avis). The intent kept: the limits are stated in full,
     in an open section, never folded away. */
  const headings = await main.locator("h2").allInnerTexts();
  const at = (h) => headings.indexOf(h);
  check(
    "sections in the brief's order",
    at("Animals accepted") < at("Services and rates") && at("Services and rates") < at("About") && at("About") < at("Hosting conditions") && at("Hosting conditions") < at("Restrictions") && at("Restrictions") < at("Availability") && at("Availability") < at("Reviews — examples") && at("Animals accepted") >= 0,
    headings.join(" / "),
  );
  /* The owner-facing words are « What this sitter says they cannot accept »
     (« What I cannot accept » is the sitter's own form label). */
  const intro = main.getByText("What this sitter says they cannot accept.");
  const limitItems = intro.locator("xpath=following::ul[1]/li");
  check(
    "the limits are stated, not folded away",
    (await intro.isVisible()) && (await limitItems.count()) > 0 && (await limitItems.first().isVisible()),
  );
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await page.waitForTimeout(200);
  const clear = await page.evaluate(() => {
    const bar = document.querySelector("main .fixed > div")?.getBoundingClientRect();
    const items = [...document.querySelectorAll("main article *")].filter((e) => e.getBoundingClientRect().height > 0);
    return bar ? Math.max(...items.map((e) => e.getBoundingClientRect().bottom)) <= bar.top : false;
  });
  check("the pinned bar hides no content, even at the end of the page", clear);
  check("example reviews say they are examples in the heading", text.includes("Reviews — examples"));
  check("the page says the person does not exist", text.includes("This person does not exist"));
  check("nothing claims verification", !/\bverified (identity|profile|sitter)\b/i.test(text));
  check("no page errors", page.errors.length === 0, page.errors.join(" | "));
  await context.close();
}

/* The sitter's preview is the same component: same glance block. */
{
  const draft = publishedSitter();
  draft.published = false;
  const { page, context } = await open({ state: seedState({ account: ACCOUNT, capabilities: { owner: true, sitter: true }, sitter: draft }) });
  await page.goto(`${BASE}/sitter/preview`);
  await page.waitForSelector("h1");
  const text = clean(await page.locator("main").innerText());
  check("preview shows the same 'at a glance' facts", text.includes("Animals accepted") && text.includes("Services and rates") && /DZD\s?900\s+per night/.test(text));
  check("own profile carries no example marker", !text.includes("This person does not exist"));
  await context.close();
}

/* Arabic, 390px. */
{
  const { page, context } = await open({ lang: "ar", state: seedState() });
  await page.goto(`${BASE}/sitters/youcef-h?species=dog`);
  await page.waitForSelector("h1");
  check("AR: no horizontal scroll", await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
  check("AR: no raw i18n key", !/\b(profile|reviews)\.[a-zA-Z]+/.test(await page.locator("main").innerText()));
  await context.close();
}

await done();
