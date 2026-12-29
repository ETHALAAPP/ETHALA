import { ACCOUNT, BASE, check, done, open, seedState } from "./lib.mjs";
for (const lang of ["en", "ar", "fr"]) {
  const { page, context } = await open({ lang, reducedMotion: "reduce" });
  for (const path of ["help", "about", "contact", "services", "how-it-works", "terms", "privacy", "legal"]) {
    await page.goto(BASE + "/" + path);
    const body = await page.locator(".reading-page").innerText();
    check(
      lang + " public " + path,
      new URL(page.url()).pathname === "/" + path && !/support\.|species\.|\{\{/.test(body),
      body.slice(0, 110),
    );
    if (path === "help") {
      const entries = page.locator(".reading-page button[aria-expanded]");
      check("FAQ has 39 questions", (await entries.count()) === 39);
      await entries.first().click();
      const word = (await page.locator(".reading-page section p").first().textContent()).split(" ").sort((a, b) => b.length - a.length)[0];
      const field = page.locator(".reading-page input");
      await field.fill(word);
      check("search includes answers", (await entries.count()) > 0 && (await entries.count()) < 39);
      await field.fill("zzz000000");
      check(
        "empty FAQ still leads to contact",
        !(await entries.count()) && (await page.locator('.reading-page a[href="/contact"]').isVisible()),
      );
    }
    if (path === "terms" || path === "privacy") {
      const count = path === "terms" ? 18 : 15;
      await page.locator(".reading-page select").selectOption(String(count));
      check(
        path + " jump opens the requested article",
        (await page
          .locator("#" + path + count + " button")
          .first()
          .getAttribute("aria-expanded")) === "true",
      );
      await page.getByRole("button", { name: /Expand all|Tout développer|توسيع الكل/ }).click();
      check(path + " expand", (await page.locator(".reading-page button[aria-expanded=true]").count()) === count);
      await page.getByRole("button", { name: /Collapse all|Tout réduire|طي الكل/ }).click();
      check(path + " collapse", (await page.locator(".reading-page button[aria-expanded=true]").count()) === 0);
      await page.locator(".reading-page input").fill("zzz000000");
      check(path + " search", !(await page.locator(".reading-page section").count()));
    }
    if (path === "legal") {
      await page.locator(".reading-page button[aria-expanded]").click();
      const licence = page.locator(".reading-page details").first();
      await licence.locator("summary").click();
      await licence.locator("pre[aria-busy=false]").waitFor();
      check("React licence loads on demand", (await licence.innerText()).includes("Permission is hereby granted"));
    }
    if (path === "contact") {
      await page.locator('.reading-page a[href^="/auth"]').click();
      await page.waitForURL(/\/auth\?next=/);
      check("office destination retained", !!new URL(page.url()).searchParams.get("next"));
      await page.goBack();
      check("other channels remain accessible", await page.locator('a[href^="mailto:"]').isVisible());
    }
  }
  if (lang === "fr") {
    for (const [from, to] of Object.entries({
      "settings/help": "help",
      "help#faq": "help",
      "help#contact": "contact",
      "help#how": "how-it-works",
      "help#about": "about",
      policies: "legal",
      "policies#privacy": "privacy",
      "policies#terms": "terms",
    })) {
      await page.goto(BASE + "/" + from);
      check(from + " resolves", new URL(page.url()).pathname === "/" + to);
    }
  }
  check("no page errors", !page.errors.length, page.errors.join(" ").slice(0, 200));
  await context.close();
}
{
  const { page, context } = await open({ state: seedState({ account: ACCOUNT, signedIn: false }) });
  await page.goto(BASE + "/contact");
  await page.locator('.reading-page a[href^="/auth"]').click();
  await page.locator('a[href^="/login?next="]').first().click();
  await page.getByRole("button", { name: /Continue as Lina/ }).click();
  await page.waitForURL("**/messages/administration");
  await page.getByText("ETHALA Administration").first().waitFor();
  check("signing in resumes the administration conversation", await page.getByText("ETHALA Administration").first().isVisible());
  await page.goto(BASE + "/settings#reset");
  check("legacy reset opens the account section", page.url().endsWith("/settings/account#reset"));
  check("no sign-in or settings errors", !page.errors.length, page.errors.join(" ").slice(0, 200));
  await context.close();
}
{
  const { page, context } = await open({ lang: "fr", viewport: { width: 1280, height: 720 }, reducedMotion: "reduce" });
  await page.goto(BASE + "/welcome");
  const footer = page.locator(".welcome-footer-body");
  await page.locator(".welcome-choices").evaluate((el) => window.scrollTo({ top: el.getBoundingClientRect().top + scrollY, behavior: "instant" }));
  check("choices have a full screen before the footer", (await footer.boundingBox()).y >= 719);
  const buttons = footer.getByRole("button");
  check("six short topics and four public pages", (await buttons.count()) === 6 && (await footer.locator('a[href^="/"]').count()) === 4);
  for (const button of await buttons.all()) {
    const label = await button.innerText();
    await button.click();
    const dialog = page.getByRole("dialog");
    await dialog.waitFor();
    check(label + " opens in place", page.url().endsWith("/welcome") && (await dialog.innerText()).length > 45);
    await page.keyboard.press("Escape");
    await dialog.waitFor({ state: "hidden" });
  }
  check("no footer errors", !page.errors.length, page.errors.join(" ").slice(0, 200));
  await context.close();
}
await done();
