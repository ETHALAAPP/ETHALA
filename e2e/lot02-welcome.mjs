/* Audit 1.3 LOT 02 — both entries on the first screen, no masked clicks.
   Nidz 1.7: the welcome screen and the first choice. */
import { ACCOUNT, BASE, check, done, open, seedState } from "./lib.mjs";

const inViewport = (page, locator) =>
  locator.evaluate((el) => {
    const r = el.getBoundingClientRect();
    return r.top >= 0 && r.bottom <= window.innerHeight && r.left >= 0 && r.right <= window.innerWidth;
  });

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
    check(tag + " no generic registration", (await create.count()) === 0);
    const bar = await page.locator("header").boundingBox();
    check(tag + " compact header", bar.height >= 64 && bar.height <= 72);
    check(`${tag} welcome: "${c.signIn}" visible without scrolling`, await inViewport(page, signIn));
    check(`${tag} welcome: no horizontal scroll`, await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
    /* Nothing covers the page: the element at the centre of each action IS the action. */
    check(`${tag} welcome: no overlay above the actions`, (await unmasked(signIn)));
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
  await page.getByRole("link", { name: "Become a pet-sitter" }).click();
  await page.waitForURL(/\/register/);
  check("Sitter card carries the journey", new URL(page.url()).searchParams.get("next") === "/sitter/start");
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
  /* Updated: the journey starts at the owner's Accueil. */
  await page.waitForURL((url) => url.pathname === "/");
  check("owner arrow → the owner's Accueil, without a timed wait", Date.now() - t0 < 2000);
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

/* A whole card selects a journey without creating an account. */
{
  const { page, context } = await open({ lang: "en" });
  await page.goto(`${BASE}/welcome`);
  const arrow = page.getByRole("link", { name: "Get my pet looked after", exact: true });
  await arrow.scrollIntoViewIfNeeded();
  check("Owner card is unmasked", await unmasked(arrow));
  check("Two full cards, no arrows or thread", await page.locator("#journeys a:has(img)").count() === 2 &&
    await page.locator("#journeys button, #journeys svg, .entry-thread-layer").count() === 0);
  await arrow.click();
  await page.waitForURL(/\/register\?/);
  check("owner card on a fresh device → sign-up carrying the journey", new URL(page.url()).searchParams.get("next") === "/", page.url());
  check("choosing created nothing", await page.evaluate(() => !JSON.parse(localStorage.getItem("nidz.demo") ?? "{}").account));
  /* Updated in ETHALA 2.0: one way to sign up, which starts with the name. */
  await page.getByRole("button", { name: "Continue with Google" }).click();
  await page.waitForURL(/\/register\/name/);
  check("the journey is carried into the sign-up steps", new URL(page.url()).searchParams.get("next") === "/", page.url());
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
  check("sitter card with an account on the device → sign-in carrying the journey", new URL(page.url()).searchParams.get("next") === "/sitter/start", page.url());
  await context.close();
}
/* The scroll cue moves inside a stationary ring and leads to the two choices. */
{
  const { page, context } = await open({ lang: "fr", viewport: { width: 1532, height: 931 } });
  await page.goto(BASE + "/welcome");
  const cue = page.locator('.entry-hero button[aria-controls="journeys"]');
  const present = await cue.count() === 1;
  check("One scroll cue in the hero", present);
  if (present) {
    check("Bare 44px amber Lucide chevron", await cue.evaluate(button => {
      const box = button.getBoundingClientRect();
      const icon = button.querySelector("svg.lucide-chevron-down");
      const style = getComputedStyle(button);
      return box.width === 48 && box.height === 48 && Math.abs(box.left + 24 - document.body.getBoundingClientRect().width / 2) < 1 &&
        style.backgroundColor === "rgba(0, 0, 0, 0)" && style.boxShadow === "none" &&
        parseFloat(style.borderWidth) === 0 && !!icon && icon.clientWidth === 44 &&
        /* Updated in ETHALA 2.0: the highlighted word is Dark Amber, which
           reads on ivory; the chevron keeps Golden Amber. */
        getComputedStyle(icon).stroke === "rgb(242, 166, 36)";
    }));
    check("Chevron fades downward 12–16px, resets invisibly and repeats", await cue.evaluate(button => {
      const icon = button.querySelector("svg");
      const [motion] = icon.getAnimations();
      if (!motion || motion.effect.getTiming().iterations !== Infinity || button.getAnimations().length) return false;
      motion.pause();
      const duration = motion.effect.getComputedTiming().duration;
      // At exactly 100% an infinite animation is already on its next cycle.
      const samples = Array.from({ length: 102 }, (_, i) => {
        motion.currentTime = i === 100 ? duration - .1 : duration * Math.min(i, 100) / 100;
        const style = getComputedStyle(icon);
        const matrix = new DOMMatrix(style.transform);
        return { y: matrix.m42, alpha: Number(style.opacity), straight: matrix.m11 === 1 && matrix.m22 === 1 && matrix.m41 === 0 };
      });
      motion.play();
      const bottom = Math.max(...samples.map(s => s.y));
      return duration === 1400 && Math.abs(bottom - Math.min(...samples.map(s => s.y)) - 14) < .01 &&
        samples[0].alpha < .000001 && samples.at(-1).alpha < .000001 && samples.some(s => s.alpha > .95) &&
        samples.some(s => s.y > 2 && s.alpha > .2 && s.alpha < .8) &&
        samples.every((s, i) => s.straight && (i === 0 || s.y >= samples[i - 1].y || s.alpha < .000001));
    }));
    await cue.click();
    await page.waitForFunction(() => scrollY > 0);
    check("Scroll passes through the hero before arriving", await page.evaluate(() => scrollY < innerHeight - 1));
    await page.waitForFunction(() => Math.abs(document.querySelector("#journeys").getBoundingClientRect().top) < 1);
    check("Profile selection receives focus", await page.locator("#journeys").evaluate(el => el === document.activeElement));
    /* A reload comes back to where the page was: start from the top again. */
    await page.evaluate(() => scrollTo(0, 0));
    await page.setViewportSize({ width: 390, height: 844 });
    await page.reload();
    check("The hidden heading never covers the mobile cue", await unmasked(cue));
    await page.setViewportSize({ width: 820, height: 1180 });
    await page.reload();
    /* Updated in ETHALA 2.0: the footer made the page taller, and on a
       portrait tablet the choices already show under the picture: what can be
       seen is readable, and the cue brings them to the top. */
    check("On portrait tablets the introduction is readable where it shows", await page.locator("#journeys h2").evaluate(el =>
      el.getBoundingClientRect().top > innerHeight || Number(getComputedStyle(el).opacity) > .95));
    await cue.click();
    await page.waitForFunction(() => Math.abs(document.querySelector("#journeys").getBoundingClientRect().top) < 1);
    check("Both tablet choices settle once there", await page.locator("#journeys li").evaluateAll(items =>
      items.every(el => getComputedStyle(el).opacity === "1")));
    await page.setViewportSize({ width: 320, height: 568 });
    await page.reload();
    await cue.click();
    await page.waitForFunction(() => Math.abs(document.querySelector("#journeys").getBoundingClientRect().top) < 1);
    check("Small screens show both choices without an extra swipe", await page.locator("#journeys li").evaluateAll(items =>
      items.length === 2 && items.every(el => getComputedStyle(el).opacity === "1" && el.getBoundingClientRect().top < innerHeight)));
  }
  await context.close();
}
for (const appPreference of [true, false]) {
  const { page, context } = await open({
    lang: "ar", viewport: { width: 1280, height: 900 },
    reducedMotion: appPreference ? "no-preference" : "reduce",
    state: appPreference ? seedState({ preferences: { reduceMotion: true } }) : null,
  });
  await page.goto(BASE + "/welcome");
  check("Reduced motion keeps the chevron still and jumps directly to the choices", await page.evaluate(() => {
    const cue = document.querySelector('.entry-hero button[aria-controls="journeys"]');
    if (!cue || cue.getAnimations({ subtree: true }).length) return false;
    cue.click();
    return Math.abs(document.querySelector("#journeys").getBoundingClientRect().top) < 1;
  }));
  const card = page.locator("#journeys a").first();
  await card.hover({ position: { x: 30, y: 30 } });
  check("Reduced motion keeps cards still", await card.evaluate(el => getComputedStyle(el).transform === "none" && getComputedStyle(el.firstElementChild).transform === "none"));
  check("Reduced motion shows all content without scroll animations", await page.evaluate(() =>
    document.querySelector("main").getAnimations({ subtree: true }).every(a => !(a.timeline instanceof ScrollTimeline)) &&
    getComputedStyle(document.querySelector("#journeys li")).opacity === "1"));
  check("Arabic: right to left", (await page.getAttribute("html", "dir")) === "rtl");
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
  await page.locator("header button").last().focus();
  await page.keyboard.press("Tab");
  check("Tab reaches the labelled scroll cue", await page.evaluate(() => document.activeElement.matches('.entry-hero button[aria-label]')));
  await page.keyboard.press("Enter");
  check("Keyboard activation focuses the choices", await page.evaluate(() => document.activeElement.id === "journeys"));
  for (const role of ["owner", "sitter"]) {
    await page.keyboard.press("Tab");
    check(`Tab reveals the entire ${role} card on mobile`, await page.evaluate(expected => {
      const link = document.activeElement;
      return link.getAttribute("aria-labelledby") === `journey-${expected}` &&
        link.matches(":focus-visible") && getComputedStyle(link.closest("li")).opacity === "1";
    }, role));
  }
  await context.close();
}

for (const [lang, width, height] of [["fr", 1440, 960], ["fr", 390, 844], ["ar", 390, 844]]) {
  const { page, context } = await open({ lang, viewport: { width, height } });
  await page.goto(BASE + "/welcome");
  /* Updated in ETHALA 2.0: the choices arrive drawn up from below (a mask and
     a transform), not faded behind a clipped line. What is guarded is the same:
     nothing before its turn, the title first, then its line, then the cards,
     everything settled once there, and the way back is the same way. */
  const stages = await page.evaluate(async () => {
    const parts = [...document.querySelectorAll("#journeys > h2, #journeys > p, #journeys li")];
    const arrival = (el) => el.getAnimations().find((a) => /^(gravity|card)-in$/.test(a.animationName))?.effect.getComputedTiming().progress ?? 0;
    const top = document.querySelector("#journeys").offsetTop;
    const samples = [];
    for (const share of [0, .1, .2, .3, .4, .5, .6, .7, .8, .9, 1, .5]) {
      scrollTo(0, share * top);
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      samples.push(parts.map(arrival));
    }
    return samples;
  });
  const way = stages.slice(0, 11);
  const at = `${lang} ${width}`;
  check(`${at}: nothing has arrived before the visitor scrolls`, way[0].every((v) => v < .5), way[0].map((v) => v.toFixed(2)).join(" "));
  check(`${at}: the title leads, its line follows, then the cards`, way.every(([title, line, first, second]) => title >= line - .01 && line >= first - .01 && first >= second - .01)
    && way.some(([title, , first]) => title > .9 && first < .5), JSON.stringify(way.map((s) => s.map((v) => +v.toFixed(2)))));
  check(`${at}: everything has settled once there`, way[10].every((v) => v > .99), way[10].join(" "));
  check(`${at}: the way back is the same way`, stages[11].every((v, i) => Math.abs(v - way[5][i]) < .02));
  await context.close();
}

{
  const { page, context } = await open({ lang: "fr", viewport: { width: 1440, height: 960 } });
  await page.goto(BASE + "/welcome");
  await page.evaluate(() => document.fonts.ready);
  const cards = page.locator("#journeys a");
  const first = cards.first();
  const panel = first.locator(".journey-panel");
  const scene = await page.evaluate(() => ({
    top: document.querySelector("#journeys").getBoundingClientRect().top,
    row: document.querySelector("#journeys ul").getBoundingClientRect().toJSON(),
    height: innerHeight,
  }));
  check("First viewport is dedicated to the hero", Math.abs(scene.top - scene.height) <= 1);
  const sample = (y) => page.evaluate(async position => {
    scrollTo(0, position);
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    const style = selector => getComputedStyle(document.querySelector(selector));
    const transform = style(".entry-hero-art").transform;
    /* Updated in ETHALA 2.0: leaving and arriving are a mask and a transform. */
    const gone = (el, name) => el.getAnimations().find((a) => a.animationName === name)?.effect.getComputedTiming().progress ?? 0;
    return {
      hero: 1 - gone(document.querySelector(".entry-hero > div"), "gravity-out-hero"),
      parallax: transform === "none" ? 0 : new DOMMatrix(transform).m42,
      cards: [...document.querySelectorAll("#journeys li")].map(el => gone(el, "card-in")),
      art: Number(style(".journey-panel img").opacity),
    };
  }, y);
  const start = await sample(0);
  const middle = await sample(scene.height * .4);
  const rowStart = scene.row.top - scene.height;
  const partialY = rowStart + scene.row.height + (scene.height - scene.row.height) * .35;
  const partial = await sample(partialY);
  await first.hover({ position: { x: 55, y: 40 } });
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  check("Hover waits for the card entrance", await panel.evaluate(el =>
    el.matches(":hover") && getComputedStyle(el).transform === "none" && getComputedStyle(el.querySelector(".tilt-glow")).opacity === "0"));
  await page.mouse.move(0, 0);
  const end = await sample(scene.height);
  check("Only transforms and opacity run while scrolling", await page.evaluate(() =>
    document.querySelector("main").getAnimations({ subtree: true }).filter(a => a.timeline instanceof ScrollTimeline)
      .every(a => a.effect.getKeyframes().every(frame => Object.keys(frame).every(key =>
        ["offset", "computedOffset", "easing", "composite", "opacity", "transform"].includes(key))))));
  check("Hero fades and artwork scrolls slower", start.hero === 1 && middle.hero > 0 && middle.hero < 1 && middle.parallax > 0);
  check("Cards rise one just after the other, their artwork last", start.cards[0] === 0 && partial.cards[0] > 0 && partial.cards[0] < 1 &&
    partial.cards[0] >= partial.cards[1] && partial.art < partial.cards[0], JSON.stringify([start, partial]));
  check("Both cards finish together", end.cards.every(v => v === 1) && end.art === 1);
  const a = await first.boundingBox();
  const b = await cards.last().boundingBox();
  check("Equal cards in one row", a.width === b.width && a.height === b.height && a.y === b.y);
  check("Compact cards with aligned titles and descriptions", a.height >= 190 && a.height <= 200 &&
    await cards.evaluateAll(links => ["h3", "p"].every(selector =>
      links[0].querySelector(selector).getBoundingClientRect().top === links[1].querySelector(selector).getBoundingClientRect().top)));
  check("Welcome owner description", await first.locator("p").textContent() === "Trouvez une garde adaptée à votre compagnon.");
  const reverse = await sample(partialY);
  check("Scrolling back restores the same progress", Math.abs(reverse.cards[0] - partial.cards[0]) < .01);
  const restored = await sample(0);
  check("Top restores the original hero", restored.hero === 1 && restored.parallax === 0 && restored.cards[0] === 0);
  // Updated in ETHALA 2.0: the full stop wears the same yellow (the owner's choice).
  check("Only confiance and its full stop are highlighted", (await page.locator("h1 mark").textContent()) === "confiance.");
  await page.locator("header button").last().focus();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  check("Tab reaches a visible card outline", await first.evaluate(el => el.matches(":focus-visible") && getComputedStyle(el).outlineStyle === "solid"));
  await sample(scene.height);
  await first.hover({ position: { x: 12, y: 12 } });
  const reads = await first.evaluate(async el => {
    let count = 0;
    const bounds = el.getBoundingClientRect.bind(el);
    const { x, y } = bounds();
    el.getBoundingClientRect = () => { count++; return bounds(); };
    try {
      for (let i = 0; i < 12; i++) {
        el.dispatchEvent(new PointerEvent("pointermove", { bubbles: true, pointerType: "mouse", clientX: x + i, clientY: y + 12 }));
      }
      await new Promise(requestAnimationFrame);
      return count;
    } finally {
      delete el.getBoundingClientRect;
    }
  });
  check("A burst of pointer events measures the link at most once per frame", reads <= 1, String(reads));
  const edge = () => panel.locator(".tilt-spot").evaluate(async el => {
    await new Promise(requestAnimationFrame);
    await Promise.all(el.getAnimations().map(animation => animation.finished));
    return new DOMMatrix(getComputedStyle(el).transform).m41;
  });
  const left = await edge();
  const tilt = await panel.evaluate(async el => {
    await Promise.all(el.getAnimations().map(animation => animation.finished));
    const matrix = new DOMMatrix(getComputedStyle(el).transform);
    return Math.acos(matrix.m33) * 180 / Math.PI;
  });
  check("Corner tilt stays within ten degrees", tilt > 0 && tilt <= 10.001, String(tilt));
  await first.hover({ position: { x: a.width - 20, y: 32 } });
  check("Border light follows the mouse", left > 0 && left < 20 && await edge() > a.width - 25 &&
    await panel.locator(".tilt-glow").evaluate(el => getComputedStyle(el).opacity === "1"));
  check("Desktop hover rotates the panel", await panel.evaluate(el => getComputedStyle(el).transform !== "none"));
  await page.mouse.move(0, 0);
  await page.waitForFunction(() => getComputedStyle(document.querySelector(".journey-panel")).transform === "none");
  check("Card settles on leave", true);
  await page.getByRole("button", { name: "FAQ" }).click();
  check("FAQ opens without signing in", await page.getByRole("dialog").isVisible());
  await page.keyboard.press("Escape");
  await page.getByRole("dialog").waitFor({ state: "hidden" });
  check("No welcome errors", page.errors.length === 0, page.errors.join(" | "));
  await context.close();
}

await done();
