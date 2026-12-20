import { BASE, check, done, open } from "./lib.mjs";

for (const [lang, width, next] of [["fr", 1440, "/owner/need/pet"], ["ar", 1280, "/sitter/start"], ["fr", 390, "/sitter/start"]]) {
  const { page, context } = await open({ viewport: { width, height: 844 }, lang });
  await page.goto(BASE + "/register?next=" + encodeURIComponent(next));
  await page.getByRole("button", { name: /Google/ }).click();
  const first = page.locator('[autocomplete="given-name"]');
  const last = page.locator('[autocomplete="family-name"]');
  const submit = page.locator('button[form="register-step"]');
  const track = page.getByRole("progressbar");
  await first.evaluate(el => Promise.all(el.closest(".page-in").getAnimations().map(a => a.finished)));
  const box = await first.boundingBox();
  const bar = await track.boundingBox();
  const action = await submit.boundingBox();
  check(lang + width + " track matches fields", Math.abs(bar.x-box.x)<1 && Math.abs(bar.width-box.width)<1 && bar.height===6);
  check("190px action stays on screen", action.width===190 && action.x>=0 && action.x+190<=width &&
    (width<1000 || (lang==="ar" ? action.x+190<=box.x : action.x>=box.x+box.width)));
  const idle = () => submit.evaluate(el => getComputedStyle(el).backgroundColor === getComputedStyle(el.closest(".has-pinned-action")).backgroundColor);
  check("Incomplete action matches background", await idle());
  if (lang==="fr") check("Identity question", await page.getByText("Comment souhaitez-vous être identifié sur ETHALA ?").isVisible());
  await first.focus();
  await last.focus();
  check("Required feedback on blur", await first.getAttribute("aria-invalid")==="true");
  await first.fill("Lina");
  await last.fill("Kaci");
  await page.waitForTimeout(260);
  check("Only the public form is shown", (await page.locator("main").innerText()).includes("Lina K.") &&
    !(await page.locator("main").innerText()).includes("Kaci") && !(await idle()));
  await submit.click();
  await page.locator('input[type=tel]').waitFor();
  const motion = () => page.evaluate(() => {
    const fill = document.querySelector('[role=progressbar] > div');
    return [new DOMMatrix(getComputedStyle(document.querySelector(".page-in")).transform).m41,
      fill.getBoundingClientRect().width / fill.parentElement.getBoundingClientRect().width];
  });
  const sign = lang==="ar" ? -1 : 1;
  const [forward, halfway] = await motion();
  check("Forward motion and partial fill", forward*sign>0 && halfway>=.25 && halfway<.5);
  await page.locator(".has-pinned-action button").first().click();
  await first.waitFor();
  const [reverse] = await motion();
  check("Immediate reverse with draft intact", reverse*sign<0 && await first.inputValue()==="Lina");
  await page.waitForTimeout(450);
  check("Progress returns to first step", Math.abs((await motion())[1]-.25)<.01);
  await context.close();
}
await done();
