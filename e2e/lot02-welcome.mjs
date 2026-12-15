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
    /* Updated in ETHALA 1.5 (D02): /start is the fallback built from the
       /welcome chapters — stacked on a phone, the sitter's below the owner's.
       Kept: the first chapter's title and arrow in view on arrival, nothing
       masking a title or an arrow, one control per chapter, 44 px arrows, no
       sideways scroll. Retired in ETHALA 1.5: « both arrows visible without
       scrolling » on a phone — the second chapter is reached by scrolling, as
       on /welcome (Gate B). */
    const { page, context } = await open({ lang: c.lang, viewport: c.viewport, state: SIGNED_IN });
    await page.goto(`${BASE}/start`);
    const findTitle = page.getByRole("heading", { name: c.find, exact: true });
    const becomeTitle = page.getByRole("heading", { name: c.become, exact: true });
    const find = page.getByRole("link", { name: c.find, exact: true });
    const become = page.getByRole("link", { name: c.become, exact: true });
    check(`${tag} first choice: "${c.find}" visible without scrolling`, await inViewport(page, findTitle));
    check(`${tag} first choice: no horizontal scroll`, await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
    check(`${tag} first choice: no overlay above the owner's title or arrow`, (await unmasked(findTitle)) && (await find.scrollIntoViewIfNeeded(), await unmasked(find)));
    await become.scrollIntoViewIfNeeded();
    check(`${tag} first choice: the sitter's title and arrow are reached, unmasked`, (await unmasked(becomeTitle)) && (await unmasked(become)));
    const links = async (who) => page.locator(`li.entry-chapter--${who} a, li.entry-chapter--${who} button`).count();
    check(`${tag} first choice: each chapter has exactly one control, its arrow`, (await links("owner")) === 1 && (await links("sitter")) === 1);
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
  /* Updated in ETHALA 1.5: the chapter is a list item of the shared chapters. */
  await page.locator("li.entry-chapter--sitter").scrollIntoViewIfNeeded();
  const section = await page.locator("li.entry-chapter--sitter").boundingBox();
  await page.mouse.click(section.x + section.width - 12, section.y + section.height - 12);
  await page.waitForTimeout(300);
  check("a tap on the sitter picture does not navigate", page.url().endsWith("/start"), page.url());
  await page.getByRole("link", { name: "Become a pet-sitter", exact: true }).click();
  await page.waitForURL(/\/sitter\/start/);
  check("sitter arrow → sitter introduction", true);
  check("no page errors", page.errors.length === 0, page.errors.join(" | "));
  await context.close();
}

/* ETHALA 1.5 (Gate B Q3, D01, D03): the role is chosen on /welcome, before
   any account. Each chapter's arrow opens the account door with its journey
   in `next` — sign-up on a fresh device, sign-in once an account exists on it
   — and the choice survives the sign-up steps. Choosing creates nothing. */
const thread = (page) => page.locator("svg.entry-thread-layer");
{
  const { page, context } = await open({ lang: "en" });
  await page.goto(`${BASE}/welcome`);
  const arrow = page.getByRole("link", { name: "Get my pet looked after", exact: true });
  await arrow.scrollIntoViewIfNeeded();
  check("welcome chapters: the owner's arrow is reached, unmasked", await unmasked(arrow));
  const box = await arrow.boundingBox();
  check("welcome chapters: arrows are at least 44 px", box && box.width >= 44 && box.height >= 44);
  const one = async (who) => page.locator(`li.entry-chapter--${who} a, li.entry-chapter--${who} button`).count();
  check("welcome chapters: each chapter has exactly one control, its arrow", (await one("owner")) === 1 && (await one("sitter")) === 1);
  check("the thread is decorative (aria-hidden, not focusable)", (await thread(page).getAttribute("aria-hidden")) === "true" && (await thread(page).getAttribute("focusable")) === "false");
  check("the thread is drawn from the pictures (a path exists)", ((await thread(page).locator("path").getAttribute("d")) ?? "").length > 20);
  /* The thread passes behind the words, never over one: at the centre of
     every line of text on the page, the text is what is drawn. */
  const covered = await page.evaluate(async () => {
    /* The layer ignores the pointer; let it be hit for the measure, so the
       topmost of text and thread is what answers. */
    const layer = document.querySelector("svg.entry-thread-layer");
    layer.style.pointerEvents = "auto";
    const hits = [];
    const H = document.documentElement.scrollHeight;
    for (let y = 0; y < H; y += Math.round(window.innerHeight * 0.8)) {
      window.scrollTo(0, y);
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      const walker = document.createTreeWalker(document.querySelector("main"), NodeFilter.SHOW_TEXT);
      for (let n = walker.nextNode(); n; n = walker.nextNode()) {
        if (!n.data.trim() || n.parentElement.closest(".sr-only")) continue;
        const range = document.createRange();
        range.selectNodeContents(n);
        for (const r of range.getClientRects()) {
          const x = r.left + r.width / 2;
          const yy = r.top + r.height / 2;
          if (yy < 0 || yy > window.innerHeight) continue;
          const top = document.elementFromPoint(x, yy);
          if (top && top.closest("svg.entry-thread-layer")) hits.push(n.data.trim().slice(0, 30));
        }
      }
    }
    layer.style.pointerEvents = "";
    window.scrollTo(0, 0);
    return hits;
  });
  check("the thread never sits above a word", covered.length === 0, covered.join(" | "));
  await arrow.click();
  await page.waitForURL(/\/register\?/);
  check("owner arrow on a fresh device → sign-up carrying the journey", new URL(page.url()).searchParams.get("next") === "/owner/need/pet", page.url());
  check("choosing created nothing", await page.evaluate(() => !JSON.parse(localStorage.getItem("nidz.demo") ?? "{}").account));
  await page.getByRole("button", { name: "Continue with a phone number" }).click();
  await page.waitForURL(/\/register\/phone/);
  check("the journey is carried into the sign-up steps", new URL(page.url()).searchParams.get("next") === "/owner/need/pet", page.url());
  check("no page errors", page.errors.length === 0, page.errors.join(" | "));
  await context.close();
}
{
  const { page, context } = await open({ lang: "fr", state: seedState({ account: ACCOUNT, signedIn: false }) });
  await page.goto(`${BASE}/welcome`);
  const arrow = page.getByRole("link", { name: "Devenir pet-sitter", exact: true });
  await arrow.scrollIntoViewIfNeeded();
  await arrow.click();
  await page.waitForURL(/\/login\?/);
  check("sitter arrow with an account on the device → sign-in carrying the journey", new URL(page.url()).searchParams.get("next") === "/sitter/start", page.url());
  await context.close();
}
/* Under reduced motion the thread is drawn at rest and every picture is
   shown: nothing waits for a scroll. */
{
  const { page, context } = await open({ lang: "ar", reducedMotion: "reduce" });
  await page.goto(`${BASE}/welcome`);
  await page.waitForTimeout(400);
  const still = await page.evaluate(() => {
    const p = document.querySelector("svg.entry-thread-layer path");
    const s = p && getComputedStyle(p);
    return {
      dash: s?.strokeDasharray,
      offset: s?.strokeDashoffset,
      running: p ? p.getAnimations().length : -1,
      waiting: document.querySelectorAll("[data-waiting]").length,
    };
  });
  check("reduced motion: the thread is whole and still", still.dash === "none" && parseFloat(still.offset) === 0 && still.running === 0, JSON.stringify(still));
  check("reduced motion: no picture waits for a scroll", still.waiting === 0, JSON.stringify(still));
  check("Arabic: the page reads right to left", (await page.getAttribute("html", "dir")) === "rtl");
  await context.close();
}
/* ETHALA's own « reduce motion » (Paramètres › Préférences) stills the
   thread too, although the device asks for motion: WAAPI is beyond the CSS
   rule that stills the rest of the app. */
{
  const { page, context } = await open({ lang: "fr", reducedMotion: "no-preference", state: { version: 5, entered: true, preferences: { reduceMotion: true } } });
  await page.goto(`${BASE}/welcome`);
  await page.waitForTimeout(400);
  const still = await page.evaluate(() => {
    const p = document.querySelector("svg.entry-thread-layer path");
    return { dash: getComputedStyle(p).strokeDasharray, running: p.getAnimations().length, waiting: document.querySelectorAll("[data-waiting]").length };
  });
  check("in-app reduce motion: the thread is whole and still", still.dash === "none" && still.running === 0 && still.waiting === 0, JSON.stringify(still));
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
