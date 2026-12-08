/* Audit 1.3 LOT 02 — both entries on the first screen, no masked clicks.
   Nidz 1.7: the welcome screen and the first choice. */
import { ACCOUNT, BASE, check, done, open, seedState } from "./lib.mjs";

const inViewport = (page, locator) =>
  locator.evaluate((el) => {
    const r = el.getBoundingClientRect();
    return r.top >= 0 && r.bottom <= window.innerHeight && r.left >= 0 && r.right <= window.innerWidth;
  });

/* Nidz 1.7 (§2, §4): the welcome screen without a session carries « Open an
   account » and « Sign in »; the two doors of 1.3 (« Find care », « Become a
   pet-sitter ») moved to the first choice, `/start`, shown once an account
   exists. The same guarantees hold for both screens. */
/* ETHALA 1.0 (§3.2): the first choice is the « Immersive Organic Split » —
   each half ONE link, whole, with no button or arrow. Retired in ETHALA 1.0:
   « "Find care" is a button » (it is now the owner half's link, « Get my pet
   looked after »); the guarantees — visible without scrolling, not masked,
   going where it says — are checked on the halves' titles and links.
   Updated in ETHALA 1.2 (brief §1): the halves are no longer links. Each
   section carries ONE round arrow link, under its text, named by the
   section's title; the guarantees are checked on the titles and on those
   arrows. Retired in ETHALA 1.2: « each half is one link » and « a tap on
   the empty part of the half still goes » — the brief makes the arrow the
   only control, and a stray tap on the picture now does nothing. */
const SIGNED_IN = seedState({ account: ACCOUNT, capabilities: { owner: true, sitter: false } });
const CASES = [
  { lang: "en", viewport: { width: 390, height: 844 }, open: "Open an account", signIn: "Sign in", find: "Get my pet looked after", become: "Become a pet-sitter" },
  { lang: "fr", viewport: { width: 390, height: 844 }, open: "Ouvrir un compte", signIn: "Se connecter", find: "Faire garder mon animal", become: "Devenir pet-sitter" },
  { lang: "ar", viewport: { width: 390, height: 844 }, open: "فتح حساب", signIn: "تسجيل الدخول", find: "أريد رعاية لحيواني", become: "كن حاضناً" },
  { lang: "fr", viewport: { width: 320, height: 568 }, open: "Ouvrir un compte", signIn: "Se connecter", find: "Faire garder mon animal", become: "Devenir pet-sitter" },
  { lang: "ar", viewport: { width: 320, height: 568 }, open: "فتح حساب", signIn: "تسجيل الدخول", find: "أريد رعاية لحيواني", become: "كن حاضناً" },
];

const unmasked = (locator) =>
  locator.evaluate((el) => {
    const r = el.getBoundingClientRect();
    const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    return el === top || el.contains(top);
  });

for (const c of CASES) {
  const tag = `${c.lang} ${c.viewport.width}×${c.viewport.height}`;
  {
    const { page, context } = await open({ lang: c.lang, viewport: c.viewport });
    await page.goto(`${BASE}/`);
    await page.waitForURL(/\/welcome/);
    const create = page.getByRole("link", { name: c.open });
    const signIn = page.getByRole("link", { name: c.signIn, exact: true });
    check(`${tag} welcome: "${c.open}" visible without scrolling`, await inViewport(page, create));
    check(`${tag} welcome: "${c.signIn}" visible without scrolling`, await inViewport(page, signIn));
    check(`${tag} welcome: no horizontal scroll`, await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
    /* Nothing covers the page: the element at the centre of each action IS the action. */
    check(`${tag} welcome: no overlay above the actions`, (await unmasked(create)) && (await unmasked(signIn)));
    /* 1.4: an icon-only trigger whose accessible name carries the current
       language ("Langue : Français"), opening a menu. */
    check(`${tag} welcome: language selector reachable`, await page.getByRole("button", { name: /Language|Langue|اللغة/ }).isVisible());
    await context.close();
  }
  {
    const { page, context } = await open({ lang: c.lang, viewport: c.viewport, state: SIGNED_IN });
    await page.goto(`${BASE}/start`);
    const findTitle = page.getByRole("heading", { name: c.find, exact: true });
    const becomeTitle = page.getByRole("heading", { name: c.become, exact: true });
    const find = page.getByRole("link", { name: c.find, exact: true });
    const become = page.getByRole("link", { name: c.become, exact: true });
    check(`${tag} first choice: "${c.find}" visible without scrolling`, await inViewport(page, findTitle));
    check(`${tag} first choice: "${c.become}" visible without scrolling`, await inViewport(page, becomeTitle));
    check(`${tag} first choice: both arrows visible without scrolling`, (await inViewport(page, find)) && (await inViewport(page, become)));
    check(`${tag} first choice: no horizontal scroll`, await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
    check(`${tag} first choice: no overlay above the titles or the arrows`, (await unmasked(findTitle)) && (await unmasked(becomeTitle)) && (await unmasked(find)) && (await unmasked(become)));
    const links = async (id) => page.locator(`section[aria-labelledby="${id}"] a, section[aria-labelledby="${id}"] button`).count();
    check(`${tag} first choice: each section has exactly one control, its arrow`, (await links("start-owner")) === 1 && (await links("start-sitter")) === 1);
    const box = await find.boundingBox();
    check(`${tag} first choice: arrows are at least 44 px`, box && box.width >= 44 && box.height >= 44);
    await context.close();
  }
}

/* The doors lead where they say, immediately. */
{
  const { page, context } = await open({ lang: "en" });
  await page.goto(`${BASE}/welcome`);
  await page.getByRole("link", { name: "Open an account" }).click();
  await page.waitForURL(/\/register/);
  check("Open an account → sign-up", true);
  await page.goto(`${BASE}/welcome`);
  await page.getByRole("link", { name: "Sign in", exact: true }).click();
  await page.waitForURL(/\/login/);
  check("Sign in → sign-in", true);
  check("no page errors", page.errors.length === 0, page.errors.join(" | "));
  await context.close();
}
{
  const { page, context } = await open({ lang: "en", state: SIGNED_IN });
  await page.goto(`${BASE}/start`);
  const t0 = Date.now();
  await page.getByRole("link", { name: "Get my pet looked after", exact: true }).click();
  await page.waitForURL(/\/owner\/need\/pet/);
  check("owner arrow → need flow, without a timed wait", Date.now() - t0 < 2000);
  await page.goto(`${BASE}/start`);
  /* ETHALA 1.2: a tap on the section's picture does nothing; the arrow goes. */
  const section = await page.locator('section[aria-labelledby="start-sitter"]').boundingBox();
  await page.mouse.click(section.x + section.width - 12, section.y + section.height - 12);
  await page.waitForTimeout(300);
  check("a tap on the sitter picture does not navigate", page.url().endsWith("/start"), page.url());
  await page.getByRole("link", { name: "Become a pet-sitter", exact: true }).click();
  await page.waitForURL(/\/sitter\/start/);
  check("sitter arrow → sitter introduction", true);
  check("no page errors", page.errors.length === 0, page.errors.join(" | "));
  await context.close();
}

/* A keyboard user's first Tab lands on something visible. */
{
  const { page, context } = await open({ lang: "fr" });
  await page.goto(`${BASE}/welcome`);
  await page.keyboard.press("Tab");
  const visible = await page.evaluate(() => {
    const el = document.activeElement;
    if (!el || el === document.body) return false;
    const r = el.getBoundingClientRect();
    const s = getComputedStyle(el);
    return r.width > 0 && r.height > 0 && s.visibility !== "hidden" && Number(s.opacity) > 0;
  });
  check("first Tab focuses a visible control", visible);
  await context.close();
}

await done();
