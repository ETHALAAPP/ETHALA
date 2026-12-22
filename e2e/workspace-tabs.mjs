import assert from "node:assert/strict";
import { ACCOUNT, BASE, launch, open, seedState } from "./lib.mjs";

const browser = await launch();
try {
  for (const width of [1318, 390]) {
    const { page, context } = await open({
      viewport: { width, height: 650 }, lang: "fr",
      state: seedState({ account: ACCOUNT }), reducedMotion: "no-preference",
    });
    await page.goto(BASE);
    const pill = page.locator(".workspace-tabs > :first-child");
    await pill.waitFor({ timeout: 5000 });
    const initial = await pill.boundingBox();
    // A long footer exposes sticky bars constrained by a short list.
    await page.addStyleTag({ content: ".workspace-shell::after { content: ''; height: 120vh; flex: none }" });
    for (const path of ["/", "/messages", "/owner/requests", "/account", "/"]) {
      if (new URL(page.url()).pathname !== path) {
        // A tab leads back to its screen as it was left (`/?view=…`).
        await page.locator(path === "/" ? `nav a[href="/"]:visible, nav a[href^="/?"]:visible` : `nav a[href^="${path}"]:visible`).first().click({ timeout: 4000 });
        await page.waitForFunction(() => document.getAnimations().some(animation =>
          animation.effect?.pseudoElement === "::view-transition-new(tab-subnav)"
        ), null, { timeout: 3000 });
        assert.deepEqual(await pill.boundingBox(), initial, `${width} ${path} during fade`);
        await page.waitForFunction(p => location.pathname === p && !document.documentElement.hasAttribute("data-tab-motion"), path);
        await pill.waitFor();
      }
      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
      await page.waitForFunction(() => scrollY > 0);
      assert.deepEqual(await pill.boundingBox(), initial, `${width} ${path} after scroll`);
    }
    assert.deepEqual(page.errors, []);
    console.log("PASS fixed workspace tabs", width);
    await context.close();
  }
} finally {
  await browser.close();
}
