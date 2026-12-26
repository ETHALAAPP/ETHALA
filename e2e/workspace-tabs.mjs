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
    const pill = page.locator(".workspace-tabs > :first-child").filter({ visible: true }).first();
    await pill.waitFor({ timeout: 5000 });
    /* Each row is as wide as its own labels: one line, one height, one centre. */
    const place = async () => {
      const { x, y, width: across, height } = await pill.boundingBox();
      return { centre: Math.round(x + across / 2), y, height };
    };
    const initial = await place();
    // A long page exposes sticky bars constrained by a short list.
    await page.addStyleTag({ content: ".workspace-shell::after { content: ''; height: 120vh; flex: none }" });
    /* Updated in ETHALA 2.0: only Accueil and Demandes have tabs of their own
       (Notifications is a tab of the bar), and on a phone the row stands in
       the top bar, so it is the same line everywhere. */
    for (const path of ["/", "/owner/requests", "/"]) {
      if (new URL(page.url()).pathname !== path) {
        // A tab leads back to its screen as it was left (`/?view=…`).
        await page.locator(path === "/" ? `nav a[href="/"]:visible, nav a[href^="/?"]:visible` : `nav a[href^="${path}"]:visible`).first().click({ timeout: 4000 });
        await page.waitForFunction(() => document.getAnimations().some(animation =>
          animation.effect?.pseudoElement === "::view-transition-new(tab-subnav)"
        ), null, { timeout: 3000 });
        assert.deepEqual(await place(), initial, `${width} ${path} during fade`);
        await page.waitForFunction(p => location.pathname === p && !document.documentElement.hasAttribute("data-tab-motion"), path);
        await pill.waitFor();
      }
      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
      await page.waitForFunction(() => scrollY > 0);
      assert.deepEqual(await place(), initial, `${width} ${path} after scroll`);
    }
    assert.deepEqual(page.errors, []);
    console.log("PASS fixed workspace tabs", width);
    await context.close();
  }
} finally {
  await browser.close();
}
