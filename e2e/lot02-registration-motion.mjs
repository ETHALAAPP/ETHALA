import { BASE, check, done, open } from "./lib.mjs";

for (const [lang, width, next] of [["fr", 1440, "/"], ["ar", 1280, "/sitter/start"], ["fr", 390, "/sitter/start"]]) {
  const { page, context } = await open({ viewport: { width, height: 844 }, lang });
  await page.goto(BASE + "/register?next=" + encodeURIComponent(next));
  await page.getByRole("button", { name: /Google/ }).click();
  const first = page.locator('[autocomplete="given-name"]');
  const last = page.locator('[autocomplete="family-name"]');
  const submit = page.locator('button[form="register-step"]');
  const track = page.getByRole("progressbar");
  await first.evaluate(el => Promise.allSettled(el.closest(".page-in").getAnimations().map(a => a.finished)));
  /* Updated in ETHALA 2.0: one step row in every journey — Back, then the
     track up to the fields' far edge — and one action bar: full width on a
     phone, at the end of the fields' column on a larger screen. */
  const back = await page.getByRole("button", { name: /^(Retour|رجوع)$/ }).first().boundingBox();
  const box = await first.boundingBox();
  const bar = await track.boundingBox();
  const action = await submit.boundingBox();
  const near = (a, b) => Math.abs(a-b)<1.5;
  const end = r => lang==="ar" ? r.x : r.x+r.width;
  const start = r => lang==="ar" ? r.x+r.width : r.x;
  check(lang + width + " Back and the track span the fields", near(start(back), start(box)) && near(end(bar), end(box)) && bar.height===6);
  check("the action ends where the fields end, inside the screen", near(end(action), end(box)) && action.x>=0 && action.x+action.width<=width &&
    (width<640 ? near(action.width, box.width) : action.width<box.width/2));
  const idle = () => submit.evaluate(el => el.dataset.ready !== "true" && getComputedStyle(el).backgroundColor !== getComputedStyle(document.querySelector("[role=progressbar] > div")).backgroundColor);
  check("An incomplete action does not wear the action colour", await idle());
  if (lang==="fr") check("Identity question", await page.getByText("Comment souhaitez-vous être identifié sur ETHALA ?").isVisible());
  await first.focus();
  await last.focus();
  check("Required feedback on blur", await first.getAttribute("aria-invalid")==="true");
  await first.fill("Lina");
  await last.fill("Kaci");
  await page.waitForTimeout(260);
  check("Only the public form is shown", (await page.locator("main").innerText()).includes("Lina K.") &&
    !(await page.locator("main").innerText()).includes("Kaci") && !(await idle()));
  /* Updated: every change of screen now goes through the one shared push
     (`data-screen-motion`, and `--tab-dir`, told to the picture itself since
     2026-12-27), so that is what is read — from inside
     the page, because a round trip to the browser can outlast its 360 ms. */
  const fraction = () => page.evaluate(() => {
    const fill = document.querySelector('[role=progressbar] > div');
    return fill.getBoundingClientRect().width / fill.parentElement.getBoundingClientRect().width;
  });
  const press = (button, arrived) => button.evaluate((el, arrived) => new Promise(resolve => {
    const root = document.documentElement;
    const from = performance.now();
    el.click();
    const look = () => {
      const moving = root.dataset.screenMotion === "in" && document.querySelector(arrived);
      const fill = document.querySelector('[role=progressbar] > div');
      const at = fill ? fill.getBoundingClientRect().width / fill.parentElement.getBoundingClientRect().width : 0;
      if (moving && at !== .25 && at !== .5) return resolve([Number(getComputedStyle(root, "::view-transition").getPropertyValue("--tab-dir")), at]);
      if (performance.now() - from > 3000) return resolve([0, at]);
      requestAnimationFrame(look);
    };
    look();
  }), arrived);
  const sign = lang==="ar" ? -1 : 1;
  const [forward, halfway] = await press(submit, "input[type=tel]");
  check("Forward motion and partial fill", forward*sign>0 && halfway>=.25 && halfway<.5);
  const [reverse] = await press(page.locator(".has-pinned-action button").first(), "[autocomplete=given-name]");
  await first.waitFor();
  check("Immediate reverse with draft intact", reverse*sign<0 && await first.inputValue()==="Lina");
  await page.waitForTimeout(450);
  check("Progress returns to first step", Math.abs(await fraction()-.25)<.01);
  await context.close();
}
await done();
