/* « Filtres » opens as the bell's panel does, and the map leaves its blur
   without a jump. What is checked is what the eye follows: the same values at
   the same time, places that do not snap, and a picture that does not change
   when the map changes layer. */
import { ACCOUNT, BASE, check, done, launch, open, publishedSitter, seedState } from "./lib.mjs";

/* Real scrollbars: a pane reaching past the page would make one appear. */
await launch({ channel: "chromium", ignoreDefaultArgs: ["--hide-scrollbars"], args: ["--enable-gpu", "--ignore-gpu-blocklist", ...(process.platform === "win32" ? ["--use-angle=d3d11"] : [])] });

const state = seedState({ account: ACCOUNT, capabilities: { owner: true, sitter: true }, activeWorkspace: "owner", pets: [], sitter: publishedSitter() });
const start = async (width, options = {}) => {
  const opened = await open({ lang: "fr", viewport: { width, height: 800 }, state, ...options });
  await opened.page.goto(BASE + "/?view=explore");
  await opened.page.locator("[data-filters-trigger]:visible").first().waitFor();
  await opened.page.waitForTimeout(1500);
  return opened;
};
/** Follows, at each frame, what `read` returns, from the next press on. */
const follow = (page, read) => page.evaluate((source) => {
  const read = new Function("return (" + source + ")()");
  window.__rows = [];
  window.__run = (window.__run ?? 0) + 1;
  const run = window.__run;
  let from = 0;
  addEventListener("click", () => { from = performance.now(); }, { capture: true, once: true });
  const look = (now) => {
    if (run !== window.__run) return;
    if (from) window.__rows.push([now - from, ...read()]);
    requestAnimationFrame(look);
  };
  requestAnimationFrame(look);
}, read.toString());
const rows = (page) => page.evaluate(() => window.__rows);

/* 1. The two panels, side by side */
{
  const { page, context } = await start(1440);
  const read = () => {
    const [scrim, frame, panel] = [".notif-scrim", ".notif-frame", ".notif-panel"].map((part) => document.querySelector(part));
    if (!panel) return [0, 0, 0];
    return [+getComputedStyle(scrim).opacity, new DOMMatrixReadOnly(getComputedStyle(frame).transform).a, +getComputedStyle(panel).opacity];
  };
  const seen = {};
  for (const [name, button] of [["bell", ".notif-bell"], ["filters", "[data-filters-trigger]"], ["bell", ".notif-bell"], ["filters", "[data-filters-trigger]"]]) {
    await follow(page, read);
    await page.locator(button).first().click();
    await page.waitForTimeout(700);
    seen[name] = await rows(page);
    if (name === "filters") seen.hole = await page.locator(".notif-scrim").evaluate((el) => getComputedStyle(el).clipPath);
    await page.keyboard.press("Escape");
    await page.waitForTimeout(700);
  }
  const starts = (list) => list.findIndex(([, blur]) => blur > 0);
  const [bell, filters] = [seen.bell, seen.filters];
  check("both panels move from the second frame on", starts(bell) <= 2 && starts(filters) <= 2 && starts(bell) >= 0 && starts(filters) >= 0, `bell ${starts(bell)}, filters ${starts(filters)}`);
  /* Read against the time since each began, between two frames. */
  const at = (list, time) => {
    const begun = list[starts(list) - 1]?.[0] ?? 0;
    const after = list.findIndex(([t]) => t - begun >= time);
    const [a, b] = [list[after - 1], list[after]];
    const part = (time + begun - a[0]) / (b[0] - a[0]);
    return a.slice(1).map((v, i) => v + (b[i + 1] - v) * part);
  };
  const apart = [60, 120, 180, 240, 320].map((time) => Math.max(...at(bell, time).map((v, i) => Math.abs(v - at(filters, time)[i]))));
  check("the blur, the size and the opacity are the bell's, all the way", Math.max(...apart) < 0.13, apart.map((v) => v.toFixed(2)).join(" "));
  check("the blur is whole: nothing is cut out of it", seen.hole === "none", seen.hole);
  await context.close();
}

/* 1 bis. A screen that arrives takes the focus to its heading, never from a panel opened meanwhile */
{
  const { page, context } = await start(1440);
  const focused = () => page.evaluate(() => [document.activeElement?.tagName, !!document.activeElement?.closest('[role="dialog"]')].join());
  /* Pressed as soon as the bar says the page has changed: before the heading takes the focus. */
  await page.evaluate(() => {
    const link = [...document.querySelectorAll(".app-header nav a")].find((el) => /Demandes/.test(el.textContent));
    new MutationObserver((_, seen) => {
      if (link.getAttribute("aria-current") !== "page") return;
      seen.disconnect();
      document.querySelector(".notif-bell").click();
    }).observe(link, { attributes: true });
    link.click();
  });
  await page.waitForTimeout(1200);
  check("the bell pressed as the page changes: its panel stays, and keeps the focus", (await page.locator('.notif-panel[data-state="open"]').count()) === 1 && (await focused()).endsWith("true"), await focused());
  await page.keyboard.press("Escape");
  await page.waitForTimeout(600);
  await page.locator('.app-header a[href^="/messages"]').first().click();
  await page.waitForTimeout(1200);
  check("with no panel open, the focus goes to the new screen's heading", (await focused()) === "H1,false", await focused());
  await context.close();
}

/* 2. « Filtres » itself stays where it is, pressed or not */
for (const lang of ["fr", "ar"]) {
  const { page, context } = await start(1440, { lang });
  const button = page.locator("[data-filters-trigger]:visible").first();
  const rest = await button.boundingBox();
  await page.mouse.move(rest.x + rest.width / 2, rest.y + rest.height / 2);
  await page.mouse.down();
  await page.waitForTimeout(220);
  await page.mouse.up();
  await page.waitForTimeout(700);
  const copy = await page.locator(".notif-scrim ~ * [data-view-action]").last().evaluate((el) => { const box = el.getBoundingClientRect(); return { x: box.x, y: box.y, width: box.width, height: box.height, text: el.textContent }; });
  const off = Math.max(...["x", "y", "width", "height"].map((side) => Math.abs(copy[side] - rest[side])));
  check(`${lang} · held for a while, the button is drawn over the blur at its exact place and size`, off < 0.2, `${off.toFixed(2)} px off`);
  check(`${lang} · it is not drawn twice`, (await button.evaluate((el) => getComputedStyle(el).opacity)) === "0");
  await page.keyboard.press("Escape");
  await page.waitForTimeout(600);
  check(`${lang} · closed, it is itself again, with the focus`, await button.evaluate((el) => getComputedStyle(el).opacity === "1" && !el.hasAttribute("data-lifted") && document.activeElement === el));
  await context.close();
}

/* 2 bis. A filter put to work: the panel closes and the button gains its count, together */
{
  const { page, context } = await start(1440);
  await page.locator("[data-filters-trigger]:visible").first().click();
  await page.waitForTimeout(700);
  await page.locator('.notif-panel button:has-text("Animal")').first().click();
  await page.waitForTimeout(500);
  await page.locator(".notif-panel [role=radio]:visible, .notif-panel [role=checkbox]:visible").nth(1).click();
  await page.waitForTimeout(400);
  await follow(page, () => {
    const button = document.querySelector("[data-filters-trigger]");
    const copy = document.querySelector(".sharp-anchor > *");
    const drawn = copy ?? button;
    return [button.textContent, drawn.textContent, drawn.offsetWidth - button.offsetWidth, copy ? "copy" : getComputedStyle(button).opacity];
  });
  await page.locator(".notif-panel button").last().click();
  await page.waitForTimeout(700);
  const list = await rows(page);
  const counted = list.filter(([, real]) => /1/.test(real));
  check("the count appears on the button seen, at once and at its size", counted.some((row) => row[4] === "copy") && counted.every(([, real, drawn, wider]) => real === drawn && Math.abs(wider) <= 1), JSON.stringify(counted.find(([, real, drawn]) => real !== drawn) ?? counted[0]));
  check("the button is never missing as the panel goes", list.every((row) => row[4] === "copy" || row[4] === "1"));
  await context.close();
}

/* 3. The map changes layer unseen, then the blur leaves it */
const picture = async (page) => (await page.screenshot({ animations: "allow" })).toString("base64");
/** The largest change in any 4 × 4 px of the page between two pictures. */
const change = (page, a, b, box) => page.evaluate(async ([a, b, box]) => {
  const pixels = async (data) => {
    const image = new Image();
    image.src = "data:image/png;base64," + data;
    await image.decode();
    const canvas = new OffscreenCanvas(box.width / 4, box.height / 4).getContext("2d");
    canvas.imageSmoothingQuality = "high";
    canvas.drawImage(image, box.x, box.y, box.width, box.height, 0, 0, box.width / 4, box.height / 4);
    return canvas.getImageData(0, 0, box.width / 4, box.height / 4).data;
  };
  const [one, two] = [await pixels(a), await pixels(b)];
  let most = 0;
  for (let i = 0; i < one.length; i++) if (i % 4 !== 3) most = Math.max(most, Math.abs(one[i] - two[i]));
  return most;
}, [a, b, box]);
for (const theme of ["light", "dark"]) {
  const { page, context } = await start(1440);
  await page.evaluate((theme) => { document.documentElement.dataset.theme = theme; }, theme);
  await page.locator("[data-filters-trigger]:visible").first().click();
  await page.waitForTimeout(1000);
  const map = await page.locator(".map-frame").boundingBox();
  const around = { x: Math.floor(map.x) - 24, y: Math.floor(map.y) - 24, width: Math.floor(map.width / 4) * 4 + 48, height: Math.floor(map.height / 4) * 4 + 40 };
  const under = await picture(page);
  await page.evaluate(() => { document.querySelector(".explore-map-column").dataset.lift = "held"; });
  await page.waitForTimeout(400);
  const above = await picture(page);
  await page.evaluate(() => { delete document.querySelector(".explore-map-column").dataset.lift; });
  await page.waitForTimeout(200);
  const again = await picture(page);
  const [noise, seen] = [await change(page, under, again, around), await change(page, under, above, around)];
  check(`${theme} · raised above the blur, the map and what surrounds it look the same`, seen <= noise + 14, `${seen} of 255 at most, ${noise} for the same page twice`);

  if (theme === "light") {
    const read = () => {
      const column = document.querySelector(".explore-map-column");
      const sections = [...document.querySelector("[data-panel-scroll] > div").children].map((el) => el.getBoundingClientRect());
      return [column.dataset.lift ?? "", +getComputedStyle(column, "::after").opacity, document.querySelector('[aria-controls="place-map"]').getAttribute("aria-expanded"),
        Math.max(0, ...sections.slice(1).map((box, i) => sections[i].bottom - box.top)), document.querySelector(".map-frame").clientHeight, document.documentElement.clientWidth];
    };
    const option = page.locator('[aria-controls="place-map"]');
    await follow(page, read);
    await option.click();
    await page.waitForTimeout(700);
    let list = await rows(page);
    check("the option and the map answer in the same frame", list.every(([, lift, , open]) => (lift === "on") === (open === "true")), JSON.stringify(list.find(([, lift, , open]) => (lift === "on") !== (open === "true"))));
    check("the blur leaves without going back or stopping half way", list.slice(1).every((row, i) => row[2] <= list[i][2] + 0.001) && list.at(-1)[2] === 0);
    check("nothing in the panel is drawn over something else as it unfolds", list.every((row) => row[4] < 1), `${Math.max(...list.map((row) => row[4])).toFixed(1)} px at most`);
    check("the map keeps its size", new Set(list.map((row) => row[5])).size === 1);
    check("no scrollbar comes or goes", new Set(list.map((row) => row[6])).size === 1, [...new Set(list.map((row) => row[6]))].join(" then "));
    check("the credit is under the same pane as the map", await page.evaluate(() => Number(getComputedStyle(document.querySelector(".explore-map-column"), "::after").zIndex) > Number(getComputedStyle(document.querySelector(".map-frame .maplibregl-ctrl-bottom-right")).zIndex)));

    /* Taken back half way, twice. */
    await follow(page, read);
    for (let i = 0; i < 4; i++) {
      await option.click();
      await page.waitForTimeout(110);
    }
    await page.waitForTimeout(700);
    list = await rows(page);
    const steps = list.slice(1).map((row, i) => Math.abs(row[2] - list[i][2]) / Math.max(1, (row[0] - list[i][0]) / 16.7));
    check("taken back half way, the blur turns round where it is", Math.max(...steps) < 0.3, `${Math.max(...steps).toFixed(2)} in one frame at most`);
    check("… and ends as asked", list.at(-1)[1] === "on" && list.at(-1)[2] === 0, JSON.stringify(list.at(-1)));

    /* Folded back: the blur is whole again before the map goes down. */
    await follow(page, read);
    await option.click();
    await page.waitForTimeout(700);
    list = await rows(page);
    const down = list.findIndex(([, lift]) => lift === "");
    check("folded back, the map goes down once the blur is whole", down > 0 && list[down - 1][2] > 0.98, JSON.stringify(list[down - 1]));

    /* The panel closed meanwhile: the map waits for the blur to have left. */
    await option.click();
    await page.waitForTimeout(700);
    await follow(page, () => [document.querySelector(".explore-map-column").dataset.lift ?? "", +(document.querySelector(".notif-scrim") ? getComputedStyle(document.querySelector(".notif-scrim")).opacity : 0)]);
    await page.locator("[data-filters-trigger]").first().evaluate((el) => el.click());
    await page.waitForTimeout(800);
    list = await rows(page);
    const lowered = list.findIndex(([, lift]) => lift === "");
    check("the panel closed, the map stays clear until the blur has left", lowered > 0 && list[lowered][2] < 0.02 && list.slice(0, lowered).every(([, lift]) => lift === "on"), JSON.stringify(list[lowered]));
  }
  check(`${theme} · no browser error`, !page.errors.length, page.errors.join(" | "));
  await context.close();
}

/* 4. A narrower window, on « Carte »: the panel stands over the map, and stays over it */
{
  const { page, context } = await start(900);
  await page.getByRole("tab", { name: "Carte" }).or(page.getByRole("button", { name: "Carte" })).first().click();
  await page.locator(".map-frame").waitFor();
  await page.waitForTimeout(700);
  await page.locator("[data-filters-trigger]:visible").first().click();
  await page.waitForTimeout(700);
  await page.locator('[aria-controls="place-map"]').click();
  await page.waitForTimeout(800);
  const covered = await page.evaluate(() => [...document.querySelectorAll(".notif-panel button")].filter((el) => {
    const box = el.getBoundingClientRect();
    const view = el.closest("[data-panel-scroll]")?.getBoundingClientRect();
    const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
    if (el.disabled || !box.width || (view && (y < view.top || y > view.bottom))) return false;
    return !el.contains(document.elementFromPoint(x, y)) && !el.closest("[inert]");
  }).map((el) => el.textContent));
  check("900 px · the raised map covers nothing of the panel", covered.length === 0, covered.join(" | "));
  await context.close();
}

/* 5. Reduced motion: the same states, at once */
{
  const { page, context } = await start(1440, { reducedMotion: "reduce" });
  await page.locator("[data-filters-trigger]:visible").first().click();
  await page.waitForTimeout(300);
  await page.locator('[aria-controls="place-map"]').click();
  await page.waitForTimeout(120);
  const lift = () => page.evaluate(() => { const el = document.querySelector(".explore-map-column"); return [el.dataset.lift ?? "", getComputedStyle(el, "::after").opacity].join(); });
  check("reduced motion · the map is clear at once", (await lift()) === "on,0", await lift());
  await page.locator('[aria-controls="place-map"]').click();
  await page.waitForTimeout(120);
  check("reduced motion · and blurred again at once", (await lift()).startsWith(","), await lift());
  await context.close();
}
await done();
