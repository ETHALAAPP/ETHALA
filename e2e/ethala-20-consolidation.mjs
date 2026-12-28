/* What the app does while nobody asks it anything (docs/ETHALA-2.0-DESIGN-
   SYSTEM.md, « Fluidity »). Nothing here shows on the screen: these are the
   things that cost a phone its smoothness and that no picture would tell.

   - a stack, or a page, that the browser is moving asks nothing of the page;
   - what is saved is shown where it is shown, and nowhere is drawn again;
   - a mouse passing over a card lights it and its pin, and nothing else;
   - a map keeps its picture for as long as its box keeps its size, is never
     shown empty, and draws nothing when nobody sees it;
   - a sheet that opens has the browser work out its own style, never that of
     the page under it;
   - a screen that is left gives the focus up before it goes;
   - a page kept under a screen is left alone: nothing of it is measured, or
     worked out again, until it is back. */
import { record } from "./bench/trace.mjs";
import { ACCOUNT, BASE, check, done, fingerOn, open, publishedSitter, seedState } from "./lib.mjs";

const only = process.env.E2E_ONLY ? new RegExp(process.env.E2E_ONLY) : /./;
const rex = { id: "pet-rex", name: "Rex", age: "3 ans", sex: "male", notes: "", species: "dog", details: { size: "medium" } };
const both = { account: ACCOUNT, capabilities: { owner: true, sitter: true }, sitter: publishedSitter(), activeWorkspace: "owner" };
const owner = seedState({ ...both, pets: [rex] });
const zoo = seedState({ ...both, pets: Array.from({ length: 24 }, (_, i) => ({ ...rex, id: `pet-${i}`, name: `Rex ${i}` })) });

const HERE = ".deck-pane:not([data-beside])";
const PHONE = { lang: "fr", viewport: { width: 390, height: 844 }, touch: true };
const WIDE = { lang: "fr", viewport: { width: 1440, height: 900 } };

/** The frames the app asks for, against the frames there were. */
const countFrames = () => {
  const real = window.requestAnimationFrame.bind(window);
  window.asked = 0;
  window.requestAnimationFrame = (run) => { window.asked += 1; return real(run); };
  let shown = 0;
  const each = () => { shown += 1; real(each); };
  real(each);
  window.framesOf = async (over) => {
    const from = { asked: window.asked, shown };
    while (!over()) await new Promise((next) => setTimeout(next, 5));
    return { asked: window.asked - from.asked, shown: shown - from.shown };
  };
};

/** What every map allocates and draws: its buffer is thrown away each time its
    canvas is given a size, the same one included. */
const watchMaps = () => {
  const said = (window.maps = { buffers: 0, empty: 0, parked: 0 });
  window.mapsSince = () => { const now = { ...said }; said.buffers = said.empty = said.parked = 0; return now; };
  const width = Object.getOwnPropertyDescriptor(HTMLCanvasElement.prototype, "width");
  let emptied = null, drawn = true;
  Object.defineProperty(HTMLCanvasElement.prototype, "width", {
    ...width,
    set(value) {
      if (this.classList.contains("maplibregl-canvas")) { said.buffers += 1; emptied = this; drawn = false; }
      width.set.call(this, value);
    },
  });
  for (const name of ["drawElements", "drawArrays"]) {
    const real = WebGL2RenderingContext.prototype[name];
    WebGL2RenderingContext.prototype[name] = function (...args) {
      if (!this.canvas.isConnected) said.parked += 1;
      if (this.canvas === emptied) drawn = true;
      return real.apply(this, args);
    };
  }
  /* A message sent from a frame is heard once that frame has been painted. */
  const { port1, port2 } = new MessageChannel();
  port1.onmessage = () => { if (emptied && !drawn) said.empty += 1; emptied = null; };
  const each = () => { port2.postMessage(0); requestAnimationFrame(each); };
  requestAnimationFrame(each);
};
const mapsSince = (page) => page.evaluate(() => window.mapsSince());

const parts = {
  "asleep": async () => {
    const { page, context } = await open({ ...PHONE, state: zoo });
    await page.addInitScript(countFrames);
    await page.goto(BASE + "/?view=explore");
    await page.locator(`${HERE} .sitter-list > [data-current]`).waitFor();
    await page.locator(".deck-pane[data-beside]").first().waitFor({ state: "attached" });
    await page.waitForTimeout(1500);
    const finger = await fingerOn(page);

    await finger.down(195, 560);
    await finger.glide(195, { y: 480, steps: 5 });
    await finger.lift();
    const card = await page.evaluate(() => {
      const list = document.querySelector(".deck-pane:not([data-beside]) .sitter-list");
      return window.framesOf(() => !("moving" in list.dataset));
    });
    check("A card on its way is left to the browser", card.shown > 12 && card.asked < card.shown * 0.6, `${card.asked} frames asked for, ${card.shown} shown`);

    await finger.down(330, 260);
    await finger.glide(180, { steps: 6 });
    await finger.lift();
    const pages = await page.evaluate(() => window.framesOf(() => !("moving" in document.querySelector(".deck").dataset)));
    check("So is a page", pages.shown > 12 && pages.asked < pages.shown * 0.6, `${pages.asked} frames asked for, ${pages.shown} shown`);

    /* Asleep is not deaf: thrown far, then caught, it stops where it is. */
    await page.goto(BASE + "/");
    await page.locator(`${HERE} .sitter-list > [data-current]`).waitFor();
    await page.waitForTimeout(1200);
    /* Where every card in sight stands, as the finger touches: before the app
       has heard of it, and once it has answered. */
    await page.evaluate(() => {
      const places = () => [...document.querySelectorAll(".deck-pane:not([data-beside]) .sitter-list > li")]
        .filter((el) => getComputedStyle(el).opacity !== "0") // Updated 2026-12-28: was « visibility » (see explore-loop.mjs)
        .map((el) => [el.dataset.rowId, new DOMMatrixReadOnly(getComputedStyle(el).transform).m42]);
      window.caught = [];
      window.places = places;
      /* `late`: how long ago the page last drew. The screen has gone on since
         then, and the page no longer knows where the cards are on it. */
      addEventListener("pointerdown", () => {
        window.caught.push([places()]);
        window.late = performance.now() - document.timeline.currentTime;
      }, { capture: true });
      addEventListener("pointerdown", () => window.caught.at(-1).push(places()));
    });
    const caught = [];
    const waits = [70, 260, 600];
    let tries = 0;
    while (waits.length) {
      const wait = waits.shift();
      await finger.down(195, 640);
      await finger.glide(195, { y: 360, steps: 5 });
      await finger.lift();
      await page.waitForTimeout(wait);
      await finger.down(195, 500);
      /* Added 2026-12-28: a page kept busy by another test is not measured. */
      if (await page.evaluate(() => window.late) > 30 && tries++ < 4) {
        waits.unshift(wait);
        await finger.lift();
        await page.waitForTimeout(700);
        continue;
      }
      const [before, after] = await page.evaluate(() => window.caught.at(-1));
      await page.waitForTimeout(200);
      const later = new Map(await page.evaluate(() => window.places()));
      const jump = Math.max(...after.map(([id, y]) => Math.abs(y - (new Map(before).get(id) ?? Infinity))));
      const drift = Math.max(...after.map(([id, y]) => Math.abs(y - (later.get(id) ?? Infinity))));
      caught.push({ wait, cards: after.length, jump: +jump.toFixed(2), drift: +drift.toFixed(2) });
      if (wait !== 600) await finger.lift();
      if (wait !== 600) await page.waitForTimeout(700);
    }
    check("A throw is caught where it is, and held there", caught.every((one) => one.cards > 2 && one.jump < 1 && one.drift < 1), JSON.stringify(caught));
    await finger.lift();
    await page.waitForTimeout(900);
    check("And lets go of nothing", await page.evaluate(() => {
      const list = document.querySelector(".deck-pane:not([data-beside]) .sitter-list");
      return !("moving" in list.dataset) && !list.querySelector("[data-current]").inert && !list.getAnimations({ subtree: true }).length;
    }));
    check("No error while asleep", page.errors.length === 0, page.errors.join(" | "));
    await context.close();
  },

  "saved": async () => {
    const { page, context } = await open({ ...PHONE, state: owner });
    await page.goto(BASE + "/?view=explore");
    const front = page.locator(`${HERE} .sitter-list > [data-current]`);
    await front.waitFor();
    await page.waitForTimeout(1500);
    /* The stack is set up again: every card is written on. */
    await page.evaluate(() => {
      window.touched = 0;
      new MutationObserver((all) => { window.touched += all.length; }).observe(document.querySelector(".deck-pane:not([data-beside]) .sitter-list"), { subtree: true, attributes: true, attributeFilter: ["style", "inert"], childList: true });
    });
    const heart = front.locator(".favorite-button");
    await heart.click();
    await page.waitForFunction(() => JSON.parse(localStorage.getItem("nidz.demo")).favoriteSitters?.length === 1);
    await page.waitForTimeout(600);
    const others = await page.evaluate(() => window.touched);
    check("A heart leaves the stack as it is", others < 6, `${others} writes`);
    check("And is on its card", (await heart.getAttribute("aria-pressed")) === "true");

    /* Kept to the favourites, the list does follow the hearts. */
    await page.goto(BASE + "/?view=explore&saved=1");
    await front.waitFor();
    const before = await page.locator(`${HERE} [data-row-id]`).count();
    check("The favourites are the ones chosen", before === 1, String(before));
    await context.close();
  },

  "hover": async () => {
    const { page, context } = await open({ ...WIDE, state: owner });
    await page.goto(BASE + "/?view=explore");
    const front = page.locator(".sitter-list > [data-current]");
    await front.waitFor();
    await page.locator(".map-pin").first().waitFor({ state: "attached" });
    await page.waitForTimeout(1500);
    await page.evaluate(() => {
      window.changed = [];
      new MutationObserver((all) => all.forEach((one) => window.changed.push(one.attributeName ?? one.type))).observe(document.querySelector(".map-frame"), { subtree: true, attributes: true, childList: true });
    });
    const lit = () => page.evaluate(() => ({ cards: [...document.querySelectorAll(".sitter-result[data-hot]")].map((el) => el.dataset.rowId), pins: document.querySelectorAll(".map-pin[data-hot]").length }));
    const id = await front.getAttribute("data-row-id");
    await front.hover();
    await page.waitForTimeout(300);
    const on = await lit();
    check("A card and its pin light up together", on.cards.join() === id && on.pins === 1, JSON.stringify(on));
    await page.mouse.move(720, 20);
    await page.waitForTimeout(300);
    const off = await lit();
    check("And go out together", off.cards.length + off.pins === 0, JSON.stringify(off));
    const changed = await page.evaluate(() => window.changed);
    check("Nothing else of the map was touched", changed.length === 2 && changed.every((name) => name === "data-hot"), changed.join(" "));
    await context.close();
  },

  /* (Added 2026-12-28.) The browser says how many elements each pass worked
     out. Opening needs the sheet's own, once; leaving, once at most, since it
     stops answering the finger. The page under it, never. */
  "sheets": async () => {
    for (const [name, path, opener] of [
      ["The filters", "/?view=explore", "[data-filters-trigger]"],
      ["An animal's sheet", "/", ".sitter-list > [data-current] .sitter-actions button"],
    ]) {
      const { page, context } = await open({ ...PHONE, state: owner });
      await page.goto(BASE + path);
      const button = page.locator(`${HERE} ${opener}`).filter({ visible: true }).first();
      await button.waitFor();
      await page.waitForTimeout(1500);
      const root = await context.browser().newBrowserCDPSession();
      const passes = async (run) => {
        const events = await record(root, page, async () => { await run(); await page.waitForTimeout(900); });
        return events.filter((e) => e.name === "UpdateLayoutTree" && e.ph === "X").map((e) => e.args.elementCount);
      };
      const opening = await passes(() => button.click());
      /* What the browser counts in the sheet: a value it all inherits says it. */
      const sheet = Math.max(...await passes(() => page.evaluate(() => document.querySelector("[data-sheet]").style.setProperty("--counted", "1"))));
      const all = await page.evaluate(() => document.querySelectorAll("*").length);
      /* The veil, the locks and the pictures a sheet names come with it. */
      const whole = (found) => found.filter((count) => count > sheet * 0.8), most = sheet + 150;
      check(`${name}: opens without the page's style`, sheet > 0 && Math.max(...opening) < most, `${Math.max(...opening)} at once, ${sheet} in the sheet, ${all} in the page`);
      check(`${name}: its own is worked out once`, whole(opening).length === 1, opening.filter((count) => count > 30).join(", "));
      const closing = await passes(() => page.keyboard.press("Escape"));
      check(`${name}: closes without the page's style`, await page.locator("[data-sheet]").count() === 0 && Math.max(...closing) < most && whole(closing).length <= 1, closing.filter((count) => count > 30).join(", "));
      await context.close();
    }
  },

  /* (Added 2026-12-28.) As a card starts to move and comes to rest, its face
     becomes a layer and stops being one: the face's business alone. A light in
     it that took its corners from the face had all it holds worked out again. */
  "faces": async () => {
    for (const [name, path] of [["A pet-sitter's card", "/?view=explore"], ["An animal's card", "/"]]) {
      const { page, context } = await open({ ...PHONE, state: owner });
      await page.goto(BASE + path);
      const face = page.locator(`${HERE} .sitter-list > [data-current] > .sitter-sheet`);
      await face.waitFor();
      await page.waitForTimeout(1500);
      const root = await context.browser().newBrowserCDPSession();
      const cost = async (value) => {
        const events = await record(root, page, async () => { await face.evaluate((el, to) => { el.style.willChange = to; }, value); await page.waitForTimeout(150); });
        return Math.max(0, ...events.filter((e) => e.name === "UpdateLayoutTree" && e.ph === "X").map((e) => e.args.elementCount));
      };
      const [on, off] = [await cost("opacity"), await cost("")];
      check(`${name}: its face becomes a layer alone`, on > 0 && on <= 4 && off <= 4, `${on}, then ${off} elements`);
      const corners = await face.evaluate((el) => [el, ...el.querySelectorAll(":scope > .card-shine, :scope > .card-shine > span")].map((x) => getComputedStyle(x).borderRadius));
      check(`${name}: the light follows its corners`, corners.length === 3 && new Set(corners).size === 1, corners.join(" / "));
      await context.close();
    }
  },

  /* (Added 2026-12-28.) As a finger lets go, the first picture of the movement
     waits for what is worked out with it: the layers that move. Which card
     answers from then on is every element of two of them, and is told after. */
  "letting go": async () => {
    for (const [name, path] of [["The pet-sitters", "/?view=explore"], ["The animals", "/"]]) {
      const { page, context } = await open({ ...PHONE, state: zoo });
      await page.goto(BASE + path);
      const list = page.locator(`${HERE} .sitter-list`);
      await list.locator("> [data-current]").waitFor();
      await page.waitForTimeout(1800);
      const finger = await fingerOn(page);
      const card = await list.evaluate((el) => el.querySelectorAll("[data-current] *").length);
      const answering = () => list.evaluate((el) => [...el.children].filter((li) => !li.inert).map((li) => li.dataset.rowId + (li.hasAttribute("data-current") ? "" : " (not the front one)")));
      const [first] = await answering();
      const root = await context.browser().newBrowserCDPSession();
      let soon, late;
      const events = await record(root, page, async () => {
        await finger.down(195, 560);
        await finger.glide(195, { y: 470 });
        await finger.lift();
        await page.waitForTimeout(250);
        soon = await answering();
        await page.waitForTimeout(900);
        late = await answering();
      });
      const up = events.find((e) => e.name === "EventDispatch" && e.args?.data?.type === "pointerup");
      const passes = events.filter((e) => e.name === "UpdateLayoutTree" && e.ph === "X" && e.ts > up.ts && e.args.elementCount > 30).sort((a, b) => a.ts - b.ts).map((e) => e.args.elementCount);
      check(`${name}: letting go works out what moves, not the cards`, passes.length > 0 && passes[0] < card * 2.5, `${passes[0]} elements, ${card} in a card; then ${passes.slice(1).join(", ")}`);
      check(`${name}: the card that comes answers, alone, while it still moves`, soon.length === 1 && soon[0] !== first && !soon[0].includes(" ") && late.join() === soon.join(), JSON.stringify([first, soon, late]));
      await context.close();
    }
  },

  /* (Added 2026-12-28.) The browser's own Back leaves the focus in the profile.
     Taken away with the focus in it, a screen has the whole page worked out
     once more, in the middle of the closing; the button never did that. */
  "leaving": async () => {
    const { page, context } = await open({ ...PHONE, state: owner });
    await page.goto(BASE + "/?view=explore");
    const card = page.locator(`${HERE} .sitter-list > [data-current] .sitter-actions a`).first();
    await card.waitFor();
    await page.waitForTimeout(1500);
    const root = await context.browser().newBrowserCDPSession();
    const closing = async (leave) => {
      await card.tap();
      await page.waitForURL(/\/sitters\//);
      await page.waitForTimeout(1500);
      const inside = await page.evaluate(() => Boolean(document.activeElement.closest("[data-profile-id]")));
      const events = await record(root, page, async () => { await leave(); await page.waitForTimeout(1500); });
      const passes = events.filter((e) => e.name === "UpdateLayoutTree" && e.ph === "X").map((e) => e.args.elementCount);
      return { inside, most: Math.max(...passes), focus: await card.evaluate((el) => el === document.activeElement) };
    };
    const button = await closing(() => page.locator("header [data-icon-phone]").filter({ visible: true }).first().tap());
    const back = await closing(() => page.evaluate(() => history.back()));
    check("The browser's Back works out no more than the button", back.inside && back.most <= button.most + 20, `${back.most} elements, ${button.most} by the button`);
    check("And the card has the focus again", back.focus, JSON.stringify(back));
    await context.close();
  },

  /* (Added 2026-12-28.) The page under a profile. Its map listened to the
     pointer wherever it went, and measured itself at every move: each time, the
     hidden page was laid out again. */
  "covered": async () => {
    for (const [name, how] of [["on a computer", WIDE], ["on a phone", PHONE]]) {
      const { page, context } = await open({ ...how, state: owner });
      await page.goto(BASE + "/?view=explore");
      const list = page.locator(".sitter-list:not([data-beside] *)");
      await list.locator("> [data-current] .sitter-actions a").first().waitFor();
      if (how === PHONE) {
        await page.locator("[role=group] > button", { hasText: "Carte" }).filter({ visible: true }).click();
        await page.locator(".map-pin").first().waitFor({ state: "attached" });
        await page.waitForTimeout(900);
        await page.locator("[role=group] > button", { hasText: "Liste" }).filter({ visible: true }).click();
      } else await page.locator(".map-pin").first().waitFor({ state: "attached" });
      await page.waitForTimeout(1500);
      await page.evaluate(() => {
        window.under = document.querySelector(".sitter-list:not([data-beside] *)").closest(".page-in");
        window.measured = [];
        for (const what of ["getBoundingClientRect", "getClientRects"]) {
          const real = Element.prototype[what];
          Element.prototype[what] = function () { if (window.under.contains(this) && window.under.closest("[data-beside]")) window.measured.push(`${what} ${this.className}`); return real.call(this); };
        }
      });
      const root = await context.browser().newBrowserCDPSession();
      /* What a movement says of itself, as it starts and as it ends. */
      const said = await record(root, page, async () => { await page.evaluate(() => { document.documentElement.dataset.profileMotion = "none"; }); await page.waitForTimeout(150); });
      await page.evaluate(() => { delete document.documentElement.dataset.profileMotion; });
      const told = Math.max(0, ...said.filter((e) => e.name === "UpdateLayoutTree" && e.ph === "X").map((e) => e.args.elementCount));
      const links = await page.evaluate(() => document.querySelectorAll("a").length);
      check(`A movement ${name} is said to what moves, not to every link`, told > 0 && told < links, `${told} elements, ${links} links`);
      await page.evaluate(() => document.querySelector(".sitter-list:not([data-beside] *) > [data-current] a[href^='/sitters/']:not([data-service])").click());
      await page.waitForURL(/\/sitters\//);
      await page.waitForTimeout(1800);
      const opened = await page.evaluate(() => window.measured.splice(0));
      check(`Opening a profile ${name} measures nothing of the page it covers`, opened.length === 0, `${opened.length}: ${[...new Set(opened)].slice(0, 3).join(" | ").slice(0, 200)}`);
      const held = await page.evaluate(() => window.under.isConnected && window.under.querySelectorAll("*").length);
      if (how === PHONE) for (const y of [420, 470]) await page.touchscreen.tap(20, y);
      else for (let i = 0; i < 12; i++) await page.mouse.move(400 + 20 * i, 300 + 9 * i);
      await page.waitForTimeout(300);
      const measured = await page.evaluate(() => window.measured);
      check(`Under a profile ${name}, nothing of the page is measured`, held > 300 && measured.length === 0, `${measured.length} of ${held}: ${[...new Set(measured)].slice(0, 3).join(" | ")}`);
      /* Closed by its own button, which has the focus and goes with it; then,
         opened once more, by the browser's Back. */
      const button = await page.locator("header .expanding-button[data-icon-phone]").first().boundingBox(), at = [button.x + button.width / 2, button.y + button.height / 2];
      for (const [way, close] of [["its button", () => (how === PHONE ? page.touchscreen.tap(...at) : page.mouse.click(...at))], ["Back", () => page.evaluate(() => history.back())]]) {
        if (way === "Back") {
          await page.evaluate(() => document.querySelector(".sitter-list:not([data-beside] *) > [data-current] a[href^='/sitters/']:not([data-service])").click());
          await page.waitForURL(/\/sitters\//);
          await page.waitForTimeout(1800);
        }
        const events = await record(root, page, async () => { await close(); await page.waitForTimeout(1500); });
        const most = Math.max(...events.filter((e) => e.name === "UpdateLayoutTree" && e.ph === "X").map((e) => e.args.elementCount));
        const kept = await page.evaluate(() => window.under.isConnected && window.under.closest("[data-beside]") === null);
        check(`Closed by ${way}, it comes back ${name} without being worked out again`, kept && most < held / 2, `${most} elements at most in a pass, of the ${held} it holds`);
      }
      /* Its map answers as before. */
      if (how !== PHONE) {
        const canvas = await page.locator(".maplibregl-canvas").boundingBox(), pin = page.locator(".map-pin [data-pin]:not([aria-hidden])").first();
        const from = await pin.boundingBox();
        await page.mouse.move(canvas.x + 200, canvas.y + 300);
        await page.mouse.down();
        await page.mouse.move(canvas.x + 260, canvas.y + 300, { steps: 6 });
        await page.waitForTimeout(200);
        const to = await pin.boundingBox();
        await page.mouse.up();
        check("The map can be dragged again", Math.abs(to.x - from.x - 60) < 8, `${Math.round(to.x - from.x)} px for 60`);
      }
      await context.close();
    }
  },

  "maps": async () => {
    const { page, context } = await open({ ...WIDE, state: owner });
    await page.addInitScript(watchMaps);
    await page.goto(BASE + "/?view=explore");
    await page.locator(".map-pin").first().waitFor({ state: "attached" });
    await page.waitForTimeout(1500);
    await mapsSince(page);

    await page.locator("header a", { hasText: "Demandes" }).first().click();
    await page.waitForURL(/\/owner\/requests/);
    await page.waitForTimeout(900);
    await page.evaluate(() => { document.documentElement.dataset.was = document.documentElement.dataset.theme; });
    await page.locator("header [data-theme-toggle]").first().click();
    await page.waitForFunction(() => document.documentElement.dataset.theme !== document.documentElement.dataset.was);
    await page.waitForTimeout(700);
    const away = await mapsSince(page);
    check("A map put away draws nothing, not even another light", away.parked === 0 && away.buffers === 0, JSON.stringify(away));

    await page.goBack();
    await page.locator(".map-pin").first().waitFor({ state: "attached" });
    await page.waitForTimeout(900);
    const back = await mapsSince(page);
    check("Back, it is the same picture, and never an empty one", back.buffers === 0 && back.empty === 0, JSON.stringify(back));
    const box = await page.locator(".maplibregl-canvas").boundingBox();
    /* The land of the map, away from its pins. */
    const shot = (await page.screenshot({ clip: { x: box.x + box.width / 2, y: box.y + 30, width: 40, height: 40 } })).toString("base64");
    const light = await page.evaluate(async (src) => {
      const img = new Image();
      img.src = "data:image/png;base64," + src;
      await img.decode();
      const at = Object.assign(document.createElement("canvas"), { width: 1, height: 1 }).getContext("2d");
      at.drawImage(img, 0, 0, 1, 1);
      return Math.max(...at.getImageData(0, 0, 1, 1).data.slice(0, 3));
    }, shot);
    const dark = await page.evaluate(() => document.documentElement.dataset.theme === "dark");
    check("In the light the page has now", dark ? light < 128 : light > 128, `${dark ? "dark" : "light"}, ${light}`);

    await page.setViewportSize({ width: 1300, height: 800 });
    await page.waitForTimeout(700);
    const sized = await mapsSince(page);
    check("Given another size, it is drawn before it is shown", sized.buffers > 0 && sized.empty === 0, JSON.stringify(sized));
    const [canvas, frame] = await page.evaluate(() => [".maplibregl-canvas", ".map-frame"].map((sel) => { const r = document.querySelector(sel).getBoundingClientRect(); return `${Math.round(r.width)}x${Math.round(r.height)}`; }));
    check("And fills its box", canvas === frame, `${canvas} in ${frame}`);
    check("No error from the maps", page.errors.length === 0, page.errors.join(" | "));
    await context.close();

    const phone = await open({ ...PHONE, state: owner });
    await phone.page.addInitScript(watchMaps);
    await phone.page.goto(BASE + "/?view=explore");
    const view = (name) => phone.page.locator(HERE).getByRole("button", { name, exact: true }).or(phone.page.locator(HERE).getByRole("radio", { name, exact: true })).first().click();
    await phone.page.locator(`${HERE} .sitter-list > [data-current]`).waitFor();
    await view("Carte");
    await phone.page.locator(".map-pin").first().waitFor({ state: "attached" });
    await phone.page.waitForTimeout(1200);
    await mapsSince(phone.page);
    await view("Liste");
    await phone.page.waitForTimeout(500);
    await view("Carte");
    await phone.page.waitForTimeout(700);
    const again = await mapsSince(phone.page);
    check("On a phone, the map behind the list is there at once", again.buffers === 0 && again.empty === 0, JSON.stringify(again));
    await phone.context.close();
  },
};

/* One after another: they count frames. */
for (const [name, run] of Object.entries(parts)) if (only.test(name)) await run();
await done();
