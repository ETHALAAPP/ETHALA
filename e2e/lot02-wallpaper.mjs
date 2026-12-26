import { BASE, check, done, launch } from "./lib.mjs";

const browser = await launch();
for (const touch of [true, false]) {
  const page = await browser.newPage({
    viewport: { width: touch ? 390 : 1440, height: 900 }, hasTouch: touch, isMobile: touch,
  });
  await page.addInitScript(() => localStorage.setItem("nidz.lang", "fr"));
  await page.goto(BASE + "/welcome");
  await page.locator("#journeys").waitFor();
  await page.evaluate(() => document.fonts.ready);
  const label = touch ? "Touch" : "Mouse";
  const tap = (x, y) => touch ? page.touchscreen.tap(x, y) : page.mouse.click(x, y);
  // Sample the animated grid independently of the static base.
  const cells = (threshold = 48) => page.evaluate(min => {
    const canvas = document.querySelector(".welcome-paws-reveal");
    const { width, height } = canvas;
    const pixels = canvas.getContext("2d").getImageData(0, 0, width, height).data;
    const alpha = (x, y) => pixels[(y * width + x) * 4 + 3];
    const lit = [];
    for (let y = 0; y + 10 < height; y += 12) {
      for (let x = 0; x + 10 < width; x += 12) {
        if (alpha(x, y) > min && alpha(x + 9, y + 9) > 10 && alpha(x + 10, y) < 5 &&
            alpha(x + 9, y) > 10 && alpha(x, y + 9) > 10 && alpha(x + 5, y + 5) > 10)
          lit.push([x + 5, y + 5]);
      }
    }
    return lit;
  }, threshold);
  const x = touch ? 8 : 42;
  const y = 140;
  for (const selector of ["h1", ".entry-hero-art"]) {
    const box = await page.locator(selector).boundingBox();
    const cx = box.x + box.width / 2;
    const cy = box.y + box.height / 2;
    if (!touch) {
      await page.mouse.move(cx, cy);
      await page.waitForTimeout(1500);
    }
    await tap(cx, cy);
    await page.waitForTimeout(330);
    const wave = await cells();
    check(label + " ripples over " + selector, wave.length > 30 &&
      (touch || wave.some(([x, y]) => Math.hypot(x - cx, y - cy) > 75)));
    await page.waitForTimeout(1700);
  }
  if (!touch) {
    await page.mouse.move(245, y);
    await page.waitForTimeout(1700);
    const lit = await cells(8);
    check("Hover stays inside a 75px radius", lit.length > 30 &&
      lit.every(([cx, cy]) => Math.hypot(cx - 245, cy - y) <= 75));
  }
  // Chromium may target the adjacent heading for a touch in this clear gap.
  const startX = touch ? 194 : x;
  const startY = touch ? 80 : y;
  await tap(startX, startY);
  await page.waitForTimeout(190);
  const first = await cells();
  check(label + " lights 10px squares around the input", first.length > 12 &&
    first.some(([, cy]) => cy < startY - 12) && first.some(([, cy]) => cy > startY + 12) &&
    first.some(([cx]) => cx < startX - 12) && first.some(([cx]) => cx > startX + 12));
  await tap(x, 420);
  await page.waitForTimeout(180);
  const both = await cells();
  check(label + " supports overlapping waves", both.some(([, cy]) => cy < y) && both.some(([, cy]) => cy > 420));
  await page.waitForTimeout(1930);
  check(label + " fades back to rest", (await cells()).every(([cx,cy]) => !touch && Math.hypot(cx-x,cy-420) <= 75));
  if (touch) {
    const session = await page.context().newCDPSession(page);
    for (const [type, y] of [["touchStart", 420], ["touchMove", 300], ["touchEnd", null]]) {
      await session.send("Input.dispatchTouchEvent", { type, touchPoints: y ? [{ x, y }] : [] });
    }
    await page.waitForTimeout(160);
    check("Swiping scrolls without a ripple", await page.evaluate(() => scrollY > 0) && !(await cells()).length);
  }
  await page.emulateMedia({ reducedMotion: "reduce" });
  await tap(x, y);
  await page.waitForTimeout(150);
  if (!touch) await page.mouse.move(-1, -1);
  await page.waitForTimeout(80);
  check(label + " respects reduced motion", !(await cells()).length);
  check("French profile introduction", await page.locator("#journeys > p").textContent() ===
    "Un compte, deux espaces : trouvez une garde ou proposez vos services.");
  /* Updated in ETHALA 2.0: on a phone and a tablet the link is in the bar at
     the bottom (its sheet holds the rest); beside the text on a computer. */
  const social = page.locator('a[href*="instagram"]').filter({ visible: true }).and(page.locator(":not([inert] *)"));
  check("Only the Instagram profile opens in a new tab", await social.count() === 1 &&
    ["ethala.dz", ""].includes(await social.innerText()) && await social.getAttribute("aria-label") === "Instagram ETHALA" &&
    await social.getAttribute("href") === "https://www.instagram.com/ethala.dz/" &&
    await social.getAttribute("target") === "_blank" && await social.locator(".lucide-instagram").count() === 1);
  if (await social.count() === 1) {
    await page.keyboard.press("Tab");
    await social.focus();
    check("Instagram has a visible focus outline", await social.evaluate(el =>
      el.matches(":focus-visible") && getComputedStyle(el).outlineStyle === "solid"));
    await page.context().route("https://www.instagram.com/**", route => route.fulfill({ body: "" }));
    const [popup] = await Promise.all([page.waitForEvent("popup"), page.keyboard.press("Enter")]);
    check("Instagram keeps welcome open", popup.url() === "https://www.instagram.com/ethala.dz/" && page.url().endsWith("/welcome"));
    await popup.close();
  }
  await page.close();
}
await done();
