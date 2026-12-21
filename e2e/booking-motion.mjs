import { ACCOUNT, BASE, check, done, isoIn, open, seedState } from "./lib.mjs";

for (const [width, lang, reducedMotion] of [[1308,"fr","no-preference"],[1024,"en","no-preference"],[1440,"ar","reduce"],[390,"fr","no-preference"]]) {
  const { page, context } = await open({ lang, viewport:{width,height:850}, reducedMotion,
    state:seedState({account:ACCOUNT, capabilities:{owner:true,sitter:false},
      pets:[{id:"pet-1",name:"Milo",species:"dog",details:{},care:{}}]}) });
  await page.goto(BASE + "/sitters/karim-b?booking=when&care=boarding&from="+isoIn(32)+"&to="+isoIn(34));
  const panel=page.locator("[data-booking]");
  const step=panel.locator("nav button").first();
  const next=panel.locator("[data-continue]");
  await step.waitFor();
  await page.waitForTimeout(380);
  const geometry=()=>page.evaluate(()=>["[data-profile-id]",".booking-knot",".booking-scroll"].map(sel=>{
    const {x,y,width,height}=document.querySelector(sel).getBoundingClientRect();
    return {x,y,width,height};
  }));
  if(width>=1024){
    const [profile,knot,request]=await geometry();
    const left=lang==="ar"?request:profile, right=lang==="ar"?profile:request;
    check(width+" balanced gutters",Math.abs((knot.x-left.x-left.width)-(right.x-knot.x-knot.width))<1 && knot.width===44);
    await step.hover();
    await page.waitForTimeout(280);
    const [a,,c]=await geometry();
    check(width+" hover overlays panel without shifting either column",JSON.stringify(profile)===JSON.stringify(a)&&JSON.stringify(request)===JSON.stringify(c)&&
      await step.evaluate(el=>{const r=el.getBoundingClientRect(),p=document.querySelector(".booking-scroll").getBoundingClientRect();
        const x=getComputedStyle(el).direction==="rtl"?p.right-8:p.left+8;
        return el.contains(document.elementFromPoint(x,r.top+20)) && el.scrollWidth<=el.clientWidth+1;}));
    await step.click();
    await page.mouse.move(2,2);
    await step.focus();
    await page.waitForTimeout(300);
    check(width+" focus after click stays circular",(await geometry())[1].width===44);
  }
  const getMotion=()=>page.evaluate(()=>({
    y:new DOMMatrix(getComputedStyle(document.querySelector("[data-step-motion]")).transform).m42,
    h:document.querySelector(".booking-scroll").getBoundingClientRect().height
  }));
  if (width === 1308) {
    const original = await getMotion();
    await panel.locator("[role=radio][value=walk]").evaluate(el=>el.click());
    await page.waitForTimeout(60);
    const changing = await getMotion();
    await page.waitForTimeout(320);
    const compact = await getMotion();
    check("Desktop panel stays steady when switching to walks",
      await panel.locator("[role=radio][value=walk]").isChecked() && original.h === changing.h && changing.h === compact.h);
    await panel.locator("[role=radio][value=boarding]").evaluate(el=>el.click());
    await page.waitForTimeout(350);
  }
  const before=await getMotion();
  await next.evaluate(el=>el.click());
  await page.waitForTimeout(65);
  const moving=await getMotion();
  await step.evaluate(el=>el.click());
  await page.waitForTimeout(65);
  const back=await getMotion();
  await page.waitForTimeout(400);
  const final=await getMotion();
  check(width+" next moves up, back moves down",reducedMotion==="reduce"?moving.y===0&&back.y===0:moving.y>0&&back.y<0&&final.y===0, JSON.stringify({before,moving,back,final}));
  if (width >= 1024) {
    check(width+" desktop panel stays steady through reversal",before.h === moving.h && moving.h === back.h && back.h === final.h);
  } else if (reducedMotion !== "reduce") {
    check(width+" interrupted height returns smoothly",moving.h < before.h && back.h > moving.h && back.h < final.h);
  }
  check(width+" restored values",await next.isEnabled() && Math.abs(final.h-before.h)<1);
  await context.close();
}
await done();
