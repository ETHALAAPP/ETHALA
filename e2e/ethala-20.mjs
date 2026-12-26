/* ETHALA 2.0 — the global interaction rules, in the real app: live field
   errors, hold to confirm, swipe to action, magnetic buttons, fluid text,
   one language at a time, reduced motion and the light tier. */
import { ACCOUNT, BASE, check, done, isoIn, open, publishedSitter, seedState } from "./lib.mjs";

const only = process.env.E2E_ONLY ? new RegExp(process.env.E2E_ONLY) : /./;
const part = async (name, run) => { if (only.test(name)) await run(); };

const rex = { id: "pet-rex", name: "Rex", age: "3 ans", sex: "male", notes: "", species: "dog", details: { size: "medium" }, care: {} };
const shared = { id: "pet-rex", name: "Rex", age: "3 ans", sex: "male", species: "dog", notes: "", details: { size: "medium" } };
const need = { species: "dog", petId: "pet-rex", wilayaCode: "alger", communeCode: null, careType: "boarding", dates: null, maxPrice: null };
const request = (id, status, from, to) => ({
  id, status, sitterId: "amina-b", ownerName: "Lina K.", pet: shared, careType: "boarding", communeCode: "hydra",
  createdAt: "2026-01-02T10:00:00.000Z", respondedAt: status === "pending" ? null : "2026-01-03T10:00:00.000Z",
  dates: { start: isoIn(from), end: isoIn(to) }, displayedRate: { amount: 900, careType: "boarding" },
});
const talk = (id, sitterId, text) => ({
  id, sitterId, ownerName: "Lina K.", createdAt: "2026-01-02T10:00:00.000Z", context: { pet: shared, careType: "boarding", dates: null, communeCode: null },
  messages: [{ id: `${id}-1`, author: "owner", text, createdAt: "2026-01-02T10:00:00.000Z" }], seen: { owner: "2026-01-02T10:00:00.000Z", sitter: null },
});
const owner = (extra = {}) => seedState({ account: ACCOUNT, capabilities: { owner: true, sitter: false }, activeWorkspace: "owner", pets: [rex], need, ...extra });
const stored = (page) => page.evaluate(() => JSON.parse(localStorage.getItem("nidz.demo")));

/** A finger, through the browser's own input: pointer events of type touch. */
async function finger(page) {
  const cdp = await page.context().newCDPSession(page);
  const send = (type, x, y) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y }] });
  return {
    drag: async (box, dx, { up = true, steps = 12 } = {}) => {
      const x = box.x + box.width / 2, y = box.y + box.height / 2;
      await send("touchStart", x, y);
      for (let i = 1; i <= steps; i += 1) { await send("touchMove", x + (dx * i) / steps, y); await page.waitForTimeout(12); }
      await page.waitForTimeout(120);
      if (up) await send("touchEnd");
    },
    lift: () => send("touchEnd"),
  };
}

await part("hold", async () => {
  const { page, context } = await open({ state: owner({ requests: [request("req-1", "pending", 5, 7)] }) });
  await page.goto(`${BASE}/owner/requests/req-1`);
  const ask = page.getByRole("button", { name: /^Withdraw/ }).first();
  await ask.click();
  const hold = page.getByRole("alertdialog").locator(".hold-button");
  await hold.waitFor();
  await hold.click();
  check("a short press does not withdraw", (await stored(page)).requests[0].status === "pending" && await hold.isVisible());
  const box = await hold.boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.waitForTimeout(450);
  const half = await hold.locator(".hold-fill").evaluate((el) => getComputedStyle(el).clipPath);
  check("the fill follows the hold", /inset\(0(px)? [2-7]\d/.test(half), half);
  await page.mouse.up();
  await page.waitForTimeout(700);
  check("letting go early cancels", (await stored(page)).requests[0].status === "pending" && await hold.isVisible());
  await hold.focus();
  await page.keyboard.down("Space");
  await page.waitForTimeout(1100);
  await page.keyboard.up("Space");
  await page.waitForTimeout(300);
  check("a full hold, on the keyboard too, withdraws", (await stored(page)).requests[0].status === "withdrawn", (await stored(page)).requests[0].status);
  await context.close();
});

await part("hold-touch", async () => {
  const { page, context } = await open({ lang: "ar", state: owner({ requests: [request("req-1", "pending", 5, 7)] }) });
  await page.goto(`${BASE}/owner/requests/req-1`);
  await page.locator("html[dir=rtl]").waitFor();
  await page.getByRole("button", { name: /سحب|إلغاء/ }).first().click();
  const hold = page.getByRole("alertdialog").locator(".hold-button");
  await hold.waitFor();
  const f = await finger(page);
  await page.waitForTimeout(400);
  await f.drag(await hold.boundingBox(), 0, { up: false, steps: 1 });
  await page.waitForTimeout(300);
  const clip = await hold.locator(".hold-fill").evaluate((el) => getComputedStyle(el).clipPath);
  check("right to left, the fill starts on the right", /inset\(0(px)? 0(px|%)? 0(px)? [1-9]/.test(clip), clip);
  await page.waitForTimeout(800);
  await f.lift();
  await page.waitForTimeout(300);
  check("a finger can hold", (await stored(page)).requests[0].status === "withdrawn");
  await context.close();
});

for (const lang of ["en", "ar"]) {
  await part(`swipe-messages-${lang}`, async () => {
    const { page, context } = await open({ lang, state: owner({ conversations: [talk("c-1", "amina-b", "Hello"), talk("c-2", "karim-b", "Bonjour")] }) });
    await page.goto(`${BASE}/messages`);
    const row = page.locator(".swipe-row").first();
    await row.waitFor();
    const count = await page.locator(".swipe-row").count();
    const f = await finger(page);
    const away = lang === "ar" ? 1 : -1;
    await f.drag(await row.boundingBox(), away * 90);
    await page.waitForTimeout(400);
    check(`${lang}: a half swipe rests open`, await row.evaluate((el) => el.hasAttribute("data-uncovered")));
    check(`${lang}: nothing is pinned yet`, await page.locator(".pinned-face").count() === 0);
    await f.drag(await row.boundingBox(), away * -120);
    await page.waitForTimeout(400);
    check(`${lang}: swiped back, it closes`, !(await row.evaluate((el) => el.hasAttribute("data-uncovered"))) && !page.url().includes("/messages/"));
    await f.drag(await row.boundingBox(), away * 290);
    await page.waitForTimeout(500);
    check(`${lang}: a full swipe pins`, await page.locator(".pinned-face").count() === 1, `${await page.locator(".pinned-face").count()} of ${count}`);
    await context.close();
  });
}

await part("swipe-history", async () => {
  const { page, context } = await open({ state: owner({ requests: [request("req-1", "declined", 5, 7)] }) });
  await page.goto(`${BASE}/owner/requests?tab=sent`);
  const history = page.getByRole("button", { name: /^History/ });
  if (await history.getAttribute("aria-expanded") !== "true") await history.click();
  const row = page.locator(".swipe-row").first();
  await row.waitFor();
  await page.waitForTimeout(500);
  const f = await finger(page);
  await row.scrollIntoViewIfNeeded();
  await f.drag(await row.boundingBox(), -300);
  await page.getByRole("alertdialog").waitFor();
  check("swiping a history card away asks first", (await stored(page)).requests.length === 1);
  await context.close();
});

await part("live-errors", async () => {
  const { page, context } = await open({ state: owner() });
  await page.goto(`${BASE}/owner/account`);
  const first = page.getByRole("textbox", { name: /^First name/ });
  await first.fill("");
  await page.keyboard.press("Tab");
  check("an empty field left behind is not scolded", await page.getByRole("alert").count() === 0);
  const phone = page.locator("input[type=tel]");
  await phone.fill("550");
  check("nothing is said while typing", await page.getByRole("alert").count() === 0);
  await page.keyboard.press("Tab");
  await page.getByRole("alert").first().waitFor();
  check("a half-typed number is said on leaving it", await phone.getAttribute("aria-invalid") === "true");
  await phone.press("End");
  await phone.pressSequentially("123456");
  await page.waitForTimeout(350);
  check("and goes with the keystroke that completes it", await phone.getAttribute("aria-invalid") === null && await page.getByRole("alert").count() === 0,
    `${await phone.inputValue()} ${await page.getByRole("alert").count()}`);
  await context.close();
});

await part("magnetic", async () => {
  const { page, context } = await open({ viewport: { width: 1440, height: 900 }, state: owner() });
  await page.goto(`${BASE}/sitters/amina-b`);
  const cta = page.getByRole("link", { name: /Request care|Ask for care|Request/ }).first();
  await cta.waitFor();
  await page.waitForTimeout(900);
  const box = await cta.boundingBox();
  await page.mouse.move(box.x + box.width - 8, box.y + box.height - 4, { steps: 4 });
  await page.waitForTimeout(500);
  const [x, y] = (await cta.evaluate((el) => el.style.translate)).split(" ").map(parseFloat);
  check("the main action leans towards the cursor, by no more than 6 px", x > 0 && x <= 6 && (y ?? 0) >= 0 && (y ?? 0) <= 6, `${x} ${y}`);
  await page.mouse.move(20, 880);
  await page.waitForTimeout(700);
  check("and settles back", (await cta.evaluate((el) => el.style.translate)) === "");
  await context.close();
  const calm = await open({ viewport: { width: 1440, height: 900 }, state: owner(), reducedMotion: "reduce" });
  await calm.page.goto(`${BASE}/sitters/amina-b`);
  const still = calm.page.getByRole("link", { name: /Request care|Ask for care|Request/ }).first();
  await still.waitFor();
  const at = await still.boundingBox();
  await calm.page.mouse.move(at.x + at.width - 8, at.y + 8, { steps: 4 });
  await calm.page.waitForTimeout(400);
  check("with reduced motion it stays still", (await still.evaluate((el) => el.style.translate)) === "");
  await calm.context.close();
});

await part("fluid", async () => {
  const { page, context } = await open({ viewport: { width: 1440, height: 900 }, state: owner({ requests: [request("req-1", "pending", 5, 7)] }) });
  await page.goto(`${BASE}/owner/requests?tab=sent`);
  const label = page.locator(".fluid-text").first();
  await label.waitFor();
  const before = await label.innerText();
  const next = page.getByRole("button", { name: /^Next month/ });
  await next.click();
  const during = await label.locator("[data-leaving]").count();
  await next.click();
  await next.click();
  await page.waitForTimeout(500);
  check("the month changes through a transition, and quick presses end on the right one",
    during === 1 && await label.locator("[data-leaving]").count() === 0 && (await label.innerText()) !== before, `${during} ${await label.innerText()}`);
  await context.close();
});

await part("languages", async () => {
  const { page, context } = await open({ lang: "fr", state: null });
  const files = [];
  page.on("response", (r) => { const m = r.url().match(/\/(en|fr|ar)(-[\w-]+)?\.js(on)?/); if (m) files.push(m[1]); });
  await page.goto(`${BASE}/welcome`);
  await page.locator("h1").first().waitFor();
  check("a visit in French fetches French alone", files.length > 0 && files.every((l) => l === "fr"), files.join());
  check("no raw key on screen", !/\b(entry|start|common)\.[a-zA-Z]+/.test(await page.locator("body").innerText()));
  await context.close();
});

await part("light-tier", async () => {
  const { page, context } = await open({ state: owner() });
  await page.goto(`${BASE}/?view=explore`);
  await page.locator("h1").first().waitFor({ state: "attached" });
  await page.evaluate(() => { document.documentElement.dataset.performance = "low"; });
  const blurred = await page.evaluate(() => [...document.querySelectorAll("*")].filter((el) => getComputedStyle(el).backdropFilter !== "none").length);
  check("the light tier has no backdrop blur left", blurred === 0, String(blurred));
  await context.close();
});

await part("notifications", async () => {
  const sides = [["owner", "/"], ["sitter", "/sitter/feed"]];
  for (const [side, home] of sides) {
    const state = seedState({ account: ACCOUNT, activeWorkspace: side, capabilities: { owner: true, sitter: true }, pets: [rex], need, sitter: publishedSitter() });
    const { page, context } = await open({ state, viewport: { width: 1280, height: 800 } });
    for (const from of ["/notifications", "/messages?tab=notifications"]) {
      await page.goto(BASE + from);
      const panel = page.getByRole("dialog", { name: "Notifications" });
      await panel.waitFor();
      check(`large screen, ${side}: ${from} opens the bell over the home, not a page`, new URL(page.url()).pathname === home);
      await page.keyboard.press("Escape");
      await panel.waitFor({ state: "detached" });
    }
    await context.close();
  }
  const { page, context } = await open({ state: owner(), viewport: { width: 390, height: 844 } });
  await page.goto(`${BASE}/notifications`);
  await page.locator('main a[href="/settings/notifications"]').waitFor();
  check("phone: Notifications stays a tab of its own", new URL(page.url()).pathname === "/notifications" && !(await page.getByRole("dialog").count()));
  await context.close();
});

await part("steps", async () => {
  const { page, context } = await open({ state: null, viewport: { width: 1440, height: 900 } });
  await page.goto(`${BASE}/register`);
  await page.getByRole("button", { name: /Google/ }).click();
  const box = async (name) => (await page.locator(name).first().boundingBox());
  await page.locator('[autocomplete="given-name"]').waitFor();
  await page.waitForTimeout(500);
  const action = await box(".action-bar"), title = await box("h1");
  check("large screen: a short step keeps its action beside its answer, above the middle",
    action.y - title.y < 460 && action.y < 720 && title.y > 120, `${Math.round(title.y)} ${Math.round(action.y)}`);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(300);
  const low = await box(".action-bar");
  check("phone: the action stands at the bottom edge", Math.abs(low.y + low.height - 844) <= 2, `${low.y + low.height}`);
  await context.close();
});

await done();
