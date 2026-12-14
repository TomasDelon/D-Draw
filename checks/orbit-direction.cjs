const assert=require('node:assert/strict');
const path=require('node:path');
const {chromium}=require('../sdk/node_modules/playwright');
const sdk=require(path.resolve(process.argv[2]||'sdk'));
(async()=>{
 const browser=await chromium.launch();
 try{
  const page=await browser.newPage({offline:true,viewport:{width:720,height:360}});
  // The selected points have positive depth, hence they are on the near side.
  for(const [input,selector] of [
   ['cut(sphere(1),.3)','circle[r="1"]'],
   ['space();O=(0,0,0);P=(1,0,0);segment(O,P)','circle:last-of-type'],
   ['tangentPlane((x^2-y^2)/2,-2,2,-2,2,-1,1,45,2)','circle[r="7"]']
  ]){
   const {svg}=sdk.generateDiagram(input,{format:'interactive-svg'});
   await page.goto('data:image/svg+xml;base64,'+Buffer.from(svg).toString('base64'));
   const marker=()=>page.locator(selector).first().evaluate(c=>{
    // The first sphere meridian maps (1,0) to the near equatorial point.
    if(c.hasAttribute('transform')){
     const {a,b}=c.transform.baseVal.getItem(0).matrix;
     return [a,b];
    }
    return [c.cx.baseVal.value,c.cy.baseVal.value];
   });
   const [x,y]=await marker();
   for(const direction of [1,-1]){
    await page.mouse.move(110,80);await page.mouse.down();
    await page.mouse.move(110+direction*22,80);await page.mouse.up();
    const [next]=await marker();
    console.log(input,direction,x,next);
    assert.ok(direction*(next-x)>1,'near side must follow horizontal drag');
    await page.keyboard.press('Home');
   }
   await page.mouse.move(110,80);await page.mouse.down();await page.mouse.move(110,102);await page.mouse.up();
   assert.ok((await marker())[1]>y,'vertical drag still follows pointer');
   if(!input.startsWith('tangentPlane')){
    await page.keyboard.press('Home');await page.keyboard.press('ArrowRight');
    assert.ok((await marker())[0]>x);
   }
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
