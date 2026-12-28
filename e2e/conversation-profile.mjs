import { ACCOUNT, BASE, check, done, open, seedState } from "./lib.mjs";

for (const [width, lang, reducedMotion] of [[1318, "fr", "no-preference"], [390, "fr", "no-preference"], [1024, "ar", "no-preference"], [390, "fr", "reduce"]]) {
  const { page, context } = await open({ lang, reducedMotion, viewport: { width, height: 820 },
    state: seedState({ account: ACCOUNT, capabilities: { owner: true, sitter: false } }) });
  page.setDefaultTimeout(5000);
  await page.goto(BASE + "/messages/to/yasmine-t");
  const link = page.locator('a[href="/sitters/yasmine-t"]');
  /* Updated in ETHALA 2.0: the icon is the supplied pack's symbol. */
  /* Updated 2026-12-28: the conversation waits under the profile it opened, with
     a Back of its own that nobody can reach: the one meant is on screen. */
  const back = page.locator('header button:has([data-symbol="chevron.backward"]):not([data-beside] *)');
  const thread = page.locator("textarea").last();
  await link.waitFor();
  await thread.fill("Bonjour Yasmine");
  const testSlide = async (name, dir) => {
    const result = await page.evaluate(async () => {
      for (let i = 0; i < 45; i++) {
        const slides = document.getAnimations().filter(a => a.effect?.pseudoElement?.endsWith("(tab-page)"));
        if (slides.length || !document.documentElement.dataset.tabMotion) {
          return slides.map(a => [a.animationName, ...a.effect.getKeyframes().map(k => k.transform)]);
        }
        await new Promise(r => setTimeout(r, 12));
      }
      return [];
    });
    /* Updated 2026-12-28: `translate(32%)` is how the styles say it since ETHALA
       2.0, the same movement as `translateX(32%)`. */
    const matches = (key, offset) => result.some(([animation, ...frames]) =>
      animation === key && frames.some((at) => at.replace("translateX", "translate") === "translate(" + offset + "%)"));
    check(width + " " + name, reducedMotion === "reduce" ? result.length === 0 :
      matches("tab-slide-in", 32 * dir) && matches("tab-slide-out", -32 * dir), JSON.stringify(result));
    await page.waitForFunction(() => !document.documentElement.hasAttribute("data-tab-motion"));
  };
  const dir = lang === "ar" ? -1 : 1;
  await link.click();
  await testSlide("conversation to profile", dir);
  await back.waitFor();
  await back.click();
  await testSlide("profile to conversation", -dir);
  await link.waitFor();
  check(width + " back keeps the conversation and draft", page.url().includes("/messages/to/yasmine-t") &&
    await thread.inputValue() === "Bonjour Yasmine" && !page.errors.length);
  await context.close();
}
await done();
