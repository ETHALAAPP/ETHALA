// P05 shared-spaces behaviour checks (Chromium only). From the repo root:
//   NODE_PATH=$(npm root -g) node docs/design-studio/prototypes/p05-composition/shared-spaces/checks.cjs
// Prints PASS / FAIL per check. Not a substitute for screen-reader, Safari, Firefox or touch testing.
const { chromium } = require("playwright");
const path = require("path");
const url = (page, q = "") => "file://" + path.join(__dirname, page + ".html") + q;
const results = [];
const ok = (name, pass, detail = "") => { results.push([pass ? "PASS" : "FAIL", name, detail]); };

(async () => {
  const browser = await chromium.launch();
  const open = async (page, q, width = 1440, opts = {}) => {
    const ctx = await browser.newContext({ viewport: { width, height: 900 }, reducedMotion: opts.reduced ? "reduce" : "no-preference" });
    const p = await ctx.newPage();
    const errors = [];
    p.on("pageerror", (e) => errors.push(String(e)));
    p.on("console", (m) => { if (m.type() === "error" || m.type() === "warning") errors.push(m.text()); });
    await p.goto(url(page, q));
    await p.evaluate(() => document.fonts.ready);
    return { p, ctx, errors };
  };

  // 1. 320 px: no horizontal scroll, list and detail views, fr and ar
  for (const [page, q, step] of [
    ["requests", "", null], ["requests", "?lang=ar", null], ["requests", "?tab=validated", "a.row"], ["requests", "?lang=ar&tab=validated", "a.row"], ["requests", "?tab=received", null],
    ["messages", "", null], ["messages", "?lang=ar", "a.row"], ["messages", "", "a.row"], ["messages", "?tab=notifications", null],
    ["settings", "", null], ["settings", "?section=security", null], ["settings", "?lang=ar&section=legal", null], ["settings", "?section=help", null], ["settings", "?section=account", null],
  ]) {
    const { p, ctx, errors } = await open(page, q, 320);
    if (step) await p.click(step);
    await p.waitForTimeout(250);
    const over = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    ok(`320px no horizontal scroll: ${page}${q}${step ? " › detail" : ""}`, over <= 0 && !errors.length, over > 0 ? `overflow ${over}px` : errors.join(" | "));
    await ctx.close();
  }

  // 2. Dialog: safe choice focused, Tab trapped, Escape closes and returns focus to the trigger
  {
    const { p, ctx } = await open("requests", "?tab=validated");
    await p.focus("#act-cancel"); await p.keyboard.press("Enter"); await p.waitForTimeout(250);
    const first = await p.evaluate(() => document.activeElement.getAttribute("data-act"));
    await p.keyboard.press("Tab"); await p.keyboard.press("Tab");
    const inside = await p.evaluate(() => !!document.activeElement.closest("dialog"));
    await p.keyboard.press("Escape"); await p.waitForTimeout(250);
    const back = await p.evaluate(() => [document.activeElement.id, !!document.querySelector("dialog[open]")]);
    ok("dialog: dismiss focused first", first === "no", first);
    ok("dialog: Tab stays inside", inside);
    ok("dialog: Escape closes, focus back on « Annuler la garde »", back[0] === "act-cancel" && !back[1], back.join(","));
    await ctx.close();
  }

  // 3. Save feedback in a polite live region: saving, then saved; failure keeps state and offers retry
  {
    const { p, ctx } = await open("requests", "?tab=validated");
    await p.click("#act-cancel"); await p.click('dialog [data-act="yes"]');
    const saving = await p.evaluate(() => { const l = document.getElementById("live"); return [l.getAttribute("role"), l.getAttribute("aria-live"), l.textContent]; });
    await p.waitForTimeout(1000);
    const saved = await p.evaluate(() => [document.getElementById("live").textContent, document.activeElement.id]);
    ok("live region role=status polite, « Enregistrement… » while saving", saving[0] === "status" && saving[1] === "polite" && /Enregistrement/.test(saving[2]), saving[2]);
    ok("saved announced, focus moved to the ending step", /Garde annulée/.test(saved[0]) && saved[1] === "d-ending", saved.join(" / "));
    await ctx.close();
  }
  {
    const { p, ctx } = await open("requests", "?tab=validated");
    await p.evaluate(() => { window.ES.failSaves = true; });
    await p.click("#act-cancel"); await p.click('dialog [data-act="yes"]'); await p.waitForTimeout(1000);
    const st = await p.evaluate(() => [document.activeElement.id, !!document.getElementById("act-cancel"), document.querySelector(".row[aria-current] .badge").textContent]);
    ok("failure: feedback focused, state kept (still Acceptée, action still there)", st[0] === "fb-cancel" && st[1] && /Accept/.test(st[2]), st.join(" / "));
    await p.evaluate(() => { window.ES.failSaves = false; });
    await p.click("[data-retry]"); await p.waitForTimeout(1000);
    const after = await p.evaluate(() => document.querySelector(".row[aria-current] .badge").textContent);
    ok("failure: Réessayer completes the cancellation", /Annul/.test(after), after);
    await ctx.close();
  }

  // 4. Tabs follow reading direction (the app's Segmented): ArrowRight in fr, ArrowLeft in ar
  for (const [q, key] of [["", "ArrowRight"], ["?lang=ar", "ArrowLeft"]]) {
    const { p, ctx } = await open("requests", q);
    await p.focus("#tab-sent"); await p.keyboard.press(key); await p.waitForTimeout(150);
    const r = await p.evaluate(() => [document.activeElement.id, document.querySelector('[role="tab"][aria-selected="true"]').id, location.search]);
    ok(`tabs: ${key} moves to Validées (${q || "fr"})`, r[0] === "tab-validated" && r[1] === "tab-validated" && /tab=validated/.test(r[2]), r.join(" "));
    await ctx.close();
  }

  // 5. Mobile master/detail: the detail is its own view, Back returns to the list and the row
  {
    const { p, ctx } = await open("messages", "", 390);
    await p.click('a.row[data-id="karim"]'); await p.waitForTimeout(300);
    const d = await p.evaluate(() => [document.getElementById("main").dataset.view, document.activeElement.id, location.search]);
    await p.goBack(); await p.waitForTimeout(300);
    const l = await p.evaluate(() => [document.getElementById("main").dataset.view, document.activeElement.getAttribute("data-focus")]);
    ok("mobile: conversation opens as its own view, title focused", d[0] === "detail" && d[1] === "d-title" && /c=karim/.test(d[2]), d.join(" "));
    ok("mobile: browser Back returns to the list, focus on the row", l[0] === "list" && l[1] === "row-karim", l.join(" "));
    await ctx.close();
  }

  // 6. Composer: required error, then a local message announced
  {
    const { p, ctx } = await open("messages", "");
    await p.click("#composer-add");
    const e = await p.evaluate(() => { const t = document.getElementById("composer-text"); return [t.getAttribute("aria-invalid"), t.getAttribute("aria-describedby"), document.activeElement.id]; });
    ok("composer: empty → aria-invalid + described error, focus in the field", e[0] === "true" && e[1] === "composer-err" && e[2] === "composer-text", e.join(" "));
    await p.fill("#composer-text", "Est-ce que Rex pourra sortir le soir ?"); await p.click("#composer-add"); await p.waitForTimeout(1000);
    const a = await p.evaluate(() => [document.querySelectorAll(".log > li").length, document.getElementById("live").textContent]);
    ok("composer: message added locally and announced", a[0] === 2 && /appareil uniquement/.test(a[1]), a.join(" / "));
    await ctx.close();
  }

  // 7. Settings: Arabic flips the page live; a notification preference filters Messages › Notifications
  {
    const { p, ctx } = await open("settings", "?section=preferences");
    await p.click('label[data-lang="ar"]'); await p.waitForTimeout(200);
    const r = await p.evaluate(() => [document.documentElement.dir, document.documentElement.lang, document.activeElement.value, document.getElementById("live-p-lang").textContent, location.search]);
    ok("settings: choosing العربية flips to RTL, focus kept on the choice, announced", r[0] === "rtl" && r[1] === "ar" && r[2] === "ar" && /العربية/.test(r[3]) && /lang=ar/.test(r[4]), r.join(" | "));
    await p.goto(url("settings", "?section=notifications"));
    await p.click('label[for="sw-reminders"]'); await p.waitForTimeout(1000);
    const live = await p.evaluate(() => document.getElementById("live-n-optional").textContent);
    await p.goto(url("messages", "?tab=notifications"));
    const n = await p.evaluate(() => [document.querySelectorAll(".nrow").length, (document.querySelector(".hidden-note") || {}).textContent || ""]);
    ok("settings: optional switch saved and announced", /Enregistré/.test(live), live);
    ok("messages: reminders hidden by the preference, said so", n[0] === 1 && /Rappels de garde/.test(n[1]), n.join(" / "));
    const essential = await (async () => { await p.goto(url("settings", "?section=notifications")); return p.evaluate(() => [...document.querySelectorAll('[data-topic="requests"],[data-topic="proposals"],[data-topic="updates"]')].every((i) => i.disabled && i.checked)); })();
    ok("settings: essential notifications always on (disabled, checked)", essential);
    await ctx.close();
  }

  // 8. Reduced motion: the dialog and the mobile pane fall back to a fade
  {
    const { p, ctx } = await open("requests", "?tab=validated", 1440, { reduced: true });
    await p.click("#act-cancel");
    const anim = await p.evaluate(() => getComputedStyle(document.querySelector("dialog")).animationName);
    ok("reduced motion: dialog uses fade-in", anim === "fade-in", anim);
    await ctx.close();
  }

  // 9. Targets: interactive controls at least 44 px tall (inline text links reported apart)
  for (const [page, q] of [["requests", "?tab=validated"], ["messages", ""], ["settings", "?section=notifications"], ["settings", "?section=help"], ["settings", "?section=account"]]) {
    for (const w of [1440, 390]) {
      const { p, ctx } = await open(page, q, w);
      const small = await p.evaluate(() => [...document.querySelectorAll("a, button, summary, label.opt, label.irow, [role=tab]")]
        .filter((el) => el.offsetParent && !el.closest("#states") && !el.closest("dialog") && !el.matches(".link"))
        .map((el) => [el, el.getBoundingClientRect()]).filter(([, r]) => r.height < 44 || r.width < 44)
        .map(([el, r]) => (el.id || el.className || el.tagName) + " " + Math.round(r.width) + "x" + Math.round(r.height)));
      ok(`targets ≥ 44 px: ${page}${q} @${w}`, small.length === 0, small.join(", "));
      await ctx.close();
    }
  }

  await browser.close();
  for (const r of results) console.log(r[0], "|", r[1], r[2] ? "| " + r[2] : "");
  console.log(results.filter((r) => r[0] === "PASS").length + "/" + results.length + " passed");
})();
