import { open, BASE, check, done, ACCOUNT, seedState } from "./lib.mjs";

for (const [width, lang, reducedMotion] of [[1440,"fr","no-preference"],[390,"ar","no-preference"],[390,"fr","reduce"]]) {
  const { page, context } = await open({ lang, reducedMotion, viewport: { width, height: 850 },
    state: seedState({ account: ACCOUNT, capabilities: {owner:true,sitter:false} }) });
  await page.goto(BASE + "/?view=explore");
  await page.locator(".sitter-list").focus();
  for (let i = 0; i < 3; i++) await page.keyboard.press("ArrowDown");
  await page.waitForSelector(".sitter-list:not([data-moving]) [data-current]");
  /* Updated 2026-12-28: the card come to, by its name. Only the cards near the
     front exist, so « the fourth in the document » is not the same one later. */
  const id = await page.locator(".sitter-list > [data-current]").getAttribute("data-row-id");
  const row = page.locator(`[data-row-id="${id}"]`);
  const sizes = el => [".sitter-portrait", ".sitter-rate"].map(selector => {
    const item = el.querySelector(selector);
    return [item.offsetWidth, item.offsetHeight];
  });
  const before = await row.evaluate(sizes);
  const y = await page.evaluate(()=>scrollY);
  /* Updated 2026-12-28: the pictures of a movement, and not what ended in the page kept under the profile. */
  const motion = () => page.evaluate(()=>document.getAnimations().map(a=>a.effect?.pseudoElement).filter(p=>p?.startsWith("::view-transition")));
  const settled = () => page.waitForFunction(()=>!document.querySelector("html[data-profile-motion]"));
  await row.locator("a[href^='/sitters/']:not([data-service])").click();
  await page.locator("main article h1").waitFor();
  if (reducedMotion !== "reduce") await page.waitForFunction(()=>document.getAnimations().some(a=>
    a.effect?.pseudoElement==="::view-transition-group(sitter-sheet)" && a.currentTime>95));
  /* Updated in ETHALA 2.0 (larger portraits): the portrait is the profile's
     first thing and grows with the sheet; the rates do not move. */
  const after = await page.locator("article[data-profile-id]").evaluate(sizes);
  check("The portrait grows, the rates keep their size " + width,
    after[0][0] >= before[0][0] && after[0][0] === after[0][1] && JSON.stringify(before[1]) === JSON.stringify(after[1]), JSON.stringify([before, after]));
  const groups = await motion();
  const shared = ["sheet","portrait","name","headline"].every(k=>groups.includes("::view-transition-group(sitter-"+k+")"));
  check("Profile and shared elements "+width+" "+lang,page.url().includes("/sitters/"+id) &&
    (reducedMotion==="reduce" ? groups.length===0 : shared));
  if(width===1440) {
    await page.evaluate(()=>{
      window.reversed = new Promise(resolve=>{
        const anim = document.getAnimations().find(a=>a.effect?.pseudoElement==="::view-transition-group(sitter-sheet)");
        anim.finished.then(()=>resolve(anim.playbackRate<0),()=>resolve(false));
      });
    });
    /* Updated in ETHALA 2.0: pressed from inside the page. Playwright's own
       click waits for the screen to be still, longer than the 360 ms opening. */
    await page.evaluate(()=>document.querySelector("header button").click());
    check("Back immediately reverses the same timeline",await page.evaluate(()=>window.reversed));
  } else {
    await settled();
    await page.evaluate(()=>window.scrollTo(0,1200));
    await page.goBack();
  }
  await row.waitFor();
  if(width!==1440 && reducedMotion!=="reduce"){
    await page.waitForFunction(()=>document.getAnimations().some(a=>a.effect?.pseudoElement==="::view-transition-group(sitter-sheet)"));
    check("Collapse starts at the visible profile",await page.evaluate(()=>{
      const a=document.getAnimations().find(a=>a.effect?.pseudoElement==="::view-transition-group(sitter-sheet)");
      return new DOMMatrix(a.effect.getKeyframes()[0].transform).m42>=0;
    }));
  }
  await settled();
  /* The focus follows the screen's code (`focusOpener`): a moment after it. */
  await page.waitForFunction((id)=>document.activeElement?.closest("[data-row-id]")?.dataset.rowId===id, id, {timeout:2000}).catch(()=>{});
  check("Same card, scroll and focus "+width+" "+lang,
    Math.abs(await page.evaluate(()=>scrollY)-y)<2 && await row.locator("a[href^='/sitters/']:not([data-service])").evaluate(el=>el===document.activeElement));
  if (width===1440) {
    await page.goForward();
    await page.locator("main article h1").waitFor();
    await settled();
    await page.goBack();
    await page.waitForFunction(()=>document.getAnimations().some(a=>
      a.effect?.pseudoElement==="::view-transition-group(sitter-sheet)" && a.currentTime>100));
    await page.goForward();
    await page.locator("main article h1").waitFor();
    await settled();
    await page.goBack();
    await row.waitFor();
    await settled();
    check("Forward during collapse preserves the original list position",Math.abs(await page.evaluate(()=>scrollY)-y)<2);
    await page.locator(".maplibregl-map").waitFor();
  }
  await context.close();
}
await done();
