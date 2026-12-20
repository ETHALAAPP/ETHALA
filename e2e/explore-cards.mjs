import { open, BASE, check, done, ACCOUNT, seedState } from "./lib.mjs";
for (const [width,lang,care] of [[1440,"fr",""],[390,"fr","walk"],[320,"ar","atOwner"]]) {
  const {page,context} = await open({lang,viewport:{width,height:900},state:seedState({account:ACCOUNT,capabilities:{owner:true,sitter:false}})});
  await page.goto(BASE+"/?view=explore&care="+care);
  const rows = page.locator("[data-row-id]");
  await rows.first().waitFor();
  await page.waitForTimeout(350);
  check("One highlighted service "+width,await rows.evaluateAll((els,care)=>els.every(el=>{
    const primary=el.querySelectorAll("[data-primary]");
    return primary.length===1 && primary[0].dataset.service===(care || (el.querySelector('[data-service=boarding]')?"boarding":primary[0].dataset.service));
  }),care));
  check("Profile lines up with rates and is centered beside food and reviews "+width,await rows.evaluateAll(els=>els.every(el=>{
    const food=el.querySelector("[data-food]").getBoundingClientRect();
    const rating=el.querySelector(".lucide-star").parentElement.getBoundingClientRect();
    const profile=el.querySelector("a").getBoundingClientRect();
    const rate=el.querySelector("[data-service]").getBoundingClientRect();
    const rtl=getComputedStyle(el).direction==="rtl";
    return Math.abs((rtl?profile.left-rate.left:profile.right-rate.right))<1 &&
      Math.abs(profile.top+profile.bottom-food.top-rating.bottom)<2 &&
      (rtl ? profile.right<=food.left : profile.left>=food.right);
  })));
  check("Cards fit "+width,await rows.evaluateAll(els=>document.body.scrollWidth <= innerWidth && els.every(el=>{
    const card = el.querySelector("article");
    return card && card.scrollWidth <= card.clientWidth + 2;
  })));
  check("Available rates grouped without empty slots "+width, await rows.evaluateAll(els=>els.every(el=>{
    const prices=el.querySelector(".sitter-prices");
    const scale=el.getBoundingClientRect().height / el.offsetHeight;
    const rates=[...prices.children];
    return rates.length>0 && rates.every((rate,i)=>
      Math.abs(rate.getBoundingClientRect().top - (i ? rates[i-1].getBoundingClientRect().bottom + parseFloat(getComputedStyle(prices).rowGap)*scale : prices.getBoundingClientRect().top)) < 1
    );
  })));
  if(width===1440){
    check("Large portrait and profile below details", await rows.evaluateAll(els=>els.every(el=>{
      const face=el.querySelector(".sitter-portrait")?.getBoundingClientRect();
      const link=el.querySelector("a").getBoundingClientRect();
      return el.querySelector(".sitter-portrait").offsetWidth===168 && face.left < el.querySelector("h2").getBoundingClientRect().left && face.bottom < link.top;
    })));
    check("Walk duration instead of service name", /45\s*min/.test(await page.locator('[data-row-id="amina-b"] [data-service="walk"]').innerText()));
    await rows.first().hover({position:{x:12,y:20}});
    await page.waitForTimeout(220);
    check("Mouse tilt",await rows.first().evaluate(el=>!!el.firstElementChild && getComputedStyle(el.firstElementChild).transform!=="none"));
  }
  await context.close();
}
await done();
