import { open, BASE, ACCOUNT, publishedSitter, seedState, check, done } from "./lib.mjs";

for (const sitter of [false, true]) {
  const {page,context} = await open({lang:"fr", viewport:{width:1366,height:960}, state:seedState({
    account: ACCOUNT, capabilities:{owner:true,sitter}, activeWorkspace:sitter?"sitter":"owner",
    sitter:sitter?publishedSitter():null,
  })});
  // The owner's grid is the Accueil's « Ajouter un animal » panel (the
  // « Votre animal » page was removed).
  await page.goto(BASE + (sitter?"/sitter/profile/animals":"/"));
  if (!sitter) await page.getByRole("link", { name: "Ajouter un animal" }).click();
  const cards=page.locator("button[data-cell]");
  await cards.first().waitFor();
  const role=sitter?"aria-checked":"aria-pressed";
  const cat=cards.nth(1), bird=cards.nth(2);
  // From the first card: the panel's own arrival changes what offsets count from.
  const dims=()=>cards.evaluateAll(els=>els.map(el=>[el.offsetWidth,el.offsetHeight,el.offsetLeft-els[0].offsetLeft,el.offsetTop-els[0].offsetTop]));
  const before=await dims();
  await cat.click();
  await page.waitForTimeout(360);
  check(role+" check only",await cat.evaluate(e=>!!e.querySelector("[data-chosen] svg") && !e.querySelector("[data-chosen]").textContent));
  /* Updated in ETHALA 2.0: the choice is said by its own ring and check; the
     others stay sharp, they can still be chosen. */
  check(role+" other choices stay readable",await bird.evaluate(e=>getComputedStyle(e.firstElementChild).filter==="none" && getComputedStyle(e.firstElementChild).opacity==="1"));
  await bird.hover({position:{x:10,y:14}});
  await page.waitForTimeout(350);
  check(role+" hover restores clarity and tilts",await bird.evaluate(e=>{
    const s=getComputedStyle(e.firstElementChild);
    return s.opacity==="1" && s.transform!=="none" && s.filter==="none";
  }));
  await bird.click();
  check(role+" selection rules",await bird.getAttribute(role)==="true" && (await cat.getAttribute(role))===String(sitter));
  await bird.click();
  check(role+" deselection",await bird.getAttribute(role)==="false");
  const after=await dims();
  check(role+" grid unchanged",JSON.stringify(before)===JSON.stringify(after),JSON.stringify([before.slice(0,3),after.slice(0,3)]));
  await context.close();
}
await done();
