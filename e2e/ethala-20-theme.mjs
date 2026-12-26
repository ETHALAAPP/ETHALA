/* ETHALA 2.0 — light and dark, the two kinds of field, the size of portraits.

   The theme is one attribute on <html>. What is checked here is what a person
   would notice: the circle starts under the finger, nothing typed or scrolled
   is lost, a reload never flashes the other theme, and every place that
   offers the choice says the same thing. */
import { ACCOUNT, BASE, check, done, open, publishedSitter, seedState } from "./lib.mjs";

const WIDE = { width: 1440, height: 900 };
const PHONE = { width: 390, height: 844 };
const REX = { id: "pet-rex", species: "dog", name: "Rex", breed: "", age: "3 years", size: "medium", notes: "", photoUrl: null };
const base = { account: ACCOUNT, capabilities: { owner: true, sitter: true }, activeWorkspace: "owner", pets: [REX] };
const state = seedState({ ...base, sitter: publishedSitter() });

const theme = (page) => page.evaluate(() => document.documentElement.dataset.theme);
const kept = (page) => page.evaluate(() => localStorage.getItem("ethala.theme"));
const still = (page) => page.waitForFunction(() => !document.documentElement.dataset.themeMotion);
const css = (locator, name) => locator.evaluate((el, prop) => getComputedStyle(el)[prop], name);
/** Records every reveal: its circle, its length, and whether the page moved. */
const spy = (page) => page.evaluate(() => {
  window.__reveals = [];
  const original = Element.prototype.animate;
  Element.prototype.animate = function (frames, options) {
    if (options?.pseudoElement === "::view-transition-new(root)") window.__reveals.push({ from: frames.clipPath?.[0], to: frames.clipPath?.[1], duration: options.duration });
    return original.call(this, frames, options);
  };
});
const reveals = (page) => page.evaluate(() => window.__reveals);
/** Another tab of the same visit: opened from the page, so it keeps its data. */
const tab = async (page, url) => {
  const [next] = await Promise.all([page.context().waitForEvent("page"), page.evaluate((to) => { window.open(to); }, url)]);
  await next.locator("header").getByRole("switch", { name: "Dark mode" }).waitFor();
  return next;
};
const circle = (text) => (text ?? "").match(/circle\(([\d.]+)px at ([\d.]+)px ([\d.]+)px\)/)?.slice(1).map(Number) ?? [];

/* 1. Wide: the header's control */
{
  const { page } = await open({ viewport: WIDE, state });
  await page.goto(`${BASE}/account`);
  check("header · the theme starts as the device's (light)", (await theme(page)) === "light" && (await kept(page)) === null);
  await spy(page);
  const toggle = page.locator("header").getByRole("switch", { name: "Dark mode" });
  const box = await toggle.boundingBox();
  const at = { x: Math.round(box.x + 9), y: Math.round(box.y + 31) };
  const before = await page.locator("main").boundingBox();
  await page.mouse.click(at.x, at.y);
  check("header · one tap turns the dark theme on", (await page.waitForFunction(() => document.documentElement.dataset.theme === "dark").then(() => true)) && (await toggle.getAttribute("aria-checked")) === "true");
  await page.waitForFunction(() => window.__reveals.length === 1);
  const [reveal] = await reveals(page);
  const [r0, x0, y0] = circle(reveal.from);
  const [r1] = circle(reveal.to);
  check("reveal · the circle starts at the exact point clicked", r0 === 0 && Math.abs(x0 - at.x) <= 1 && Math.abs(y0 - at.y) <= 1, `${x0},${y0} for ${at.x},${at.y}`);
  const far = Math.hypot(Math.max(at.x, WIDE.width - at.x), Math.max(at.y, WIDE.height - at.y));
  check("reveal · it ends past the farthest corner", r1 >= far && r1 <= far + 4, `${r1} for ${Math.round(far)}`);
  await still(page);
  const after = await page.locator("main").boundingBox();
  check("reveal · the layout does not move", JSON.stringify(before) === JSON.stringify(after));
  check("the choice is kept on this device", (await kept(page)) === "dark");

  await page.getByRole("link", { name: "Requests" }).first().click();
  await page.waitForURL(/\/owner\/requests/);
  check("navigation · still dark on another screen", (await theme(page)) === "dark");
  await page.reload();
  check("reload · still dark", (await theme(page)) === "dark");

  /* Two quick taps: the last one wins, and nothing is left half drawn. */
  const again = page.locator("header").getByRole("switch", { name: "Dark mode" });
  await again.click();
  await again.click({ force: true });
  await still(page);
  check("two quick taps · back where it was, no motion left", (await theme(page)) === "dark" && (await kept(page)) === "dark");

  await again.focus();
  await page.keyboard.press("Enter");
  await page.waitForFunction(() => document.documentElement.dataset.theme === "light");
  check("keyboard · the same control works", (await kept(page)) === "light");
  await still(page);
  check("no error", page.errors.length === 0, page.errors.join(" | "));
}

/* 2. First paint: never the other theme, and the browser's bar matches */
{
  const { context, page } = await open({ viewport: PHONE, state });
  await context.addInitScript(() => {
    if (!sessionStorage.getItem("__dark")) { sessionStorage.setItem("__dark", "1"); localStorage.setItem("ethala.theme", "dark"); }
    window.__themes = [];
    new MutationObserver(() => {
      const now = document.documentElement?.dataset.theme;
      if (now && window.__themes.at(-1) !== now) window.__themes.push(now);
    }).observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ["data-theme"] });
  });
  await page.goto(`${BASE}/account`);
  check("first paint · dark is the only theme ever shown", (await page.evaluate(() => window.__themes.join())) === "dark");
  check("first paint · the browser's bar is not light", (await page.evaluate(() => document.querySelector('meta[name="theme-color"]').content)) !== "#F2F2F2");
  const luminance = await page.evaluate(() => {
    const [r, g, b] = getComputedStyle(document.body).backgroundColor.match(/[\d.]+/g).map(Number);
    return (r + g + b) / 3;
  });
  check("the ground is dark", luminance < 50, String(luminance));
  check("no error", page.errors.length === 0, page.errors.join(" | "));
}

/* 3. Phone: Compte's row, and nothing typed is lost */
{
  const { page } = await open({ viewport: PHONE, state });
  await page.goto(`${BASE}/account`);
  await spy(page);
  const row = page.locator("main").getByRole("switch", { name: "Dark mode" });
  await row.scrollIntoViewIfNeeded();
  const scroll = await page.evaluate(() => scrollY);
  await row.click();
  await page.waitForFunction(() => document.documentElement.dataset.theme === "dark");
  await still(page);
  check("Compte · the row turns it on where it stands", (await row.getAttribute("aria-checked")) === "true" && (await page.evaluate(() => scrollY)) === scroll);
  check("Compte · one reveal", (await reveals(page)).length === 1);
  await page.goto(`${BASE}/settings/preferences`);
  const choices = page.getByRole("radiogroup", { name: "Appearance" });
  check("Paramètres · says the same thing", (await choices.getByRole("radio", { name: "Dark", exact: true }).getAttribute("aria-checked")) === "true");
  await choices.getByRole("radio", { name: "Same as the device" }).click();
  await page.waitForFunction(() => document.documentElement.dataset.theme === "light");
  check("Paramètres · « same as the device » forgets the choice", (await kept(page)) === null);
  await page.emulateMedia({ colorScheme: "dark" });
  await page.waitForFunction(() => document.documentElement.dataset.theme === "dark");
  check("… and then follows the device", true);
  await choices.getByRole("radio", { name: "Light", exact: true }).click();
  await page.waitForFunction(() => document.documentElement.dataset.theme === "light");
  await still(page);
  check("… until a theme is chosen again", (await kept(page)) === "light");
}

/* 4. A form being filled in, a conversation being written */
{
  const { page } = await open({ viewport: WIDE, state });
  await page.goto(`${BASE}/owner/account`);
  const name = page.getByLabel("First name");
  await name.fill("Yasmina");
  await page.evaluate(() => { window.__node = document.querySelector('[autocomplete="given-name"]'); });
  /* A form has no control of its own: the choice is made in another tab. */
  const second = await tab(page, `${BASE}/account`);
  await second.locator("header").getByRole("switch", { name: "Dark mode" }).click();
  await page.waitForFunction(() => document.documentElement.dataset.theme === "dark");
  check("a form · what is typed stays, in the same field", (await name.inputValue()) === "Yasmina" && (await page.evaluate(() => window.__node?.isConnected && window.__node === document.querySelector('[autocomplete="given-name"]'))));

  await still(second);
  await second.locator("header").getByRole("switch", { name: "Dark mode" }).click();
  await page.waitForFunction(() => document.documentElement.dataset.theme === "light");
  check("two tabs · the other one follows", true);
}

/* 5. Reduced motion: a plain fade, no circle */
{
  const { page } = await open({ viewport: WIDE, state, reducedMotion: "reduce" });
  await page.goto(`${BASE}/account`);
  await spy(page);
  await page.locator("header").getByRole("switch", { name: "Dark mode" }).click();
  await page.waitForFunction(() => document.documentElement.dataset.theme === "dark");
  await still(page);
  check("reduced motion · the theme changes without the circle", (await reveals(page)).length === 0);
}

/* 6. The welcome page offers it before any account */
{
  const { page } = await open({ viewport: PHONE });
  await page.goto(`${BASE}/welcome`);
  await page.locator("[data-theme-toggle]").first().click();
  await page.waitForFunction(() => document.documentElement.dataset.theme === "dark");
  check("welcome · offered without an account", (await kept(page)) === "dark");
  const bar = page.locator(".welcome-footer-bar");
  const ground = await css(bar, "backgroundColor");
  check("welcome · the folded footer keeps the brand's deep teal", ground === "rgb(11, 75, 70)", ground);
  check("no error", page.errors.length === 0, page.errors.join(" | "));
}

/* 7. Fields: outlined to fill in, filled to look for or to say */
const kinds = (page, scope = "main") => page.locator(scope).first().evaluate((root) => [...root.querySelectorAll(".field")]
  .filter((el) => el.checkVisibility())
  .map((el) => ({ soft: el.classList.contains("field-soft"), edge: getComputedStyle(el).borderTopColor, fill: getComputedStyle(el).backgroundColor })));
for (const colorScheme of ["light", "dark"]) {
  const { page } = await open({ viewport: WIDE, state });
  await page.emulateMedia({ colorScheme });
  await page.goto(`${BASE}/owner/account`);
  await page.getByLabel("First name").waitFor();
  const form = await kinds(page);
  check(`fields · ${colorScheme} · a form is outlined, whole`, form.length >= 2 && form.every((f) => !f.soft && f.edge !== "rgba(0, 0, 0, 0)"), JSON.stringify(form[0]));
  await page.goto(`${BASE}/sitter/profile/about`);
  const sitterForm = page.locator("[data-side-panel]");
  await sitterForm.locator("textarea, input").first().waitFor();
  const about = await kinds(page, "[data-side-panel]");
  check(`fields · ${colorScheme} · the sitter's form too`, about.length >= 1 && about.every((f) => !f.soft), String(about.length));
  check("no error", page.errors.length === 0, page.errors.join(" | "));
}
{
  const talk = {
    id: "c-1", sitterId: "amina-b", ownerName: "Lina K.", createdAt: "2026-01-02T10:00:00.000Z",
    context: { pet: { id: "pet-rex", name: "Rex", species: "dog", breed: "", age: "3 years", size: "medium" }, careType: "boarding", dates: null, communeCode: null },
    messages: [{ id: "c-1-1", author: "owner", text: "Hello", createdAt: "2026-01-02T10:00:00.000Z" }], seen: { owner: "2026-01-02T10:00:00.000Z", sitter: null },
  };
  const { page } = await open({ viewport: WIDE, state: seedState({ ...base, sitter: publishedSitter(), conversations: [talk] }) });
  await page.goto(`${BASE}/messages`);
  await page.locator(".messenger-list").waitFor();
  const search = await kinds(page, ".messenger-list");
  check("fields · a search is filled, without an outline", search.length === 1 && search[0].soft && search[0].edge === "rgba(0, 0, 0, 0)", JSON.stringify(search));
  check("Messages · with nothing open, the pane shows the cat and the dog", await page.locator(".messenger-thread .empty-state-art").isVisible());
}

/* 8. Portraits: one scale, larger on a computer */
{
  const { page } = await open({ viewport: WIDE, state });
  await page.goto(`${BASE}/account`);
  const size = () => page.evaluate(() => {
    const probe = document.createElement("i");
    probe.style.cssText = "position:absolute;width:var(--portrait-card);height:var(--portrait-head)";
    document.body.append(probe);
    const { width, height } = probe.getBoundingClientRect();
    probe.remove();
    return [width, height];
  });
  const wide = await size();
  await page.setViewportSize(PHONE);
  const phone = await size();
  check("portraits · larger on a computer than on a phone", wide[0] > phone[0] && wide[1] > phone[1], `${wide} / ${phone}`);
}

await done();
