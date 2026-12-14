const assert=require('node:assert/strict');
const {chromium}=require('../sdk/node_modules/playwright');
const {pathToFileURL}=require('node:url');
const scores=require(process.argv.includes('--retest')?'../output/100/retest/scores.json':'../output/100/trial/scores.json');
(async()=>{
 const browser=await chromium.launch();
 try{
  const page=await browser.newPage({offline:true});
  const center=async sel=>{
   const b=await page.locator(sel).first().boundingBox();return [b.x+b.width/2,b.y+b.height/2];
  };
  const drag=async([x,y],X,Y)=>{
   await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(X,Y,{steps:6});await page.mouse.up();
   await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  };
  const obs=()=>page.evaluate(()=>document.documentElement.mathDiagram.snapshot().observations);
  for(const row of scores.filter(s=>s.verified&&[2,3,4,6].includes(s.id))){
   for(const width of [365,720]){
    await page.setViewportSize({width,height:Math.round(width*.65)});
    await page.goto(pathToFileURL(row.file).href);
    if(row.id===2){
     const handle='.halo[data-link="P"]',p=await center(handle);
     await drag(p,width/2,width*.28);assert.equal((await obs()).points.T,null);
     await drag(await center(handle),p[0],p[1]);assert.ok((await obs()).points.T);
    }else if(row.id===3){
     const p=await center('[data-lab] circle[r="4.5"]'),a=await obs();
     await drag(p,p[0]-width*.08,p[1]);const b=await obs();
     assert.ok(Math.abs(a.thetaIncident-b.thetaIncident)>.05);
     assert.equal(b.thetaIncident,b.thetaReflected);assert.equal(b.thetaTransmitted,null);
    }else if(row.id===4){
     const frame=async t=>{
      await page.evaluate(t=>{document.documentElement.pauseAnimations();document.documentElement.setCurrentTime(t)},t);
      return page.screenshot();
     };
     const a=await frame(0),b=await frame(4.8);assert.ok(!a.equals(b));assert.ok(b.equals(await frame(4.8)));
    }else{
     const pane=()=>page.locator('[data-linked]').innerHTML();
     const mesh=()=>page.locator('[data-body]').innerHTML();
     const initial=await pane(),m=await mesh();
     await drag([width*.055,width*.36],width*.24,width*.08);
     assert.notEqual(await mesh(),m);assert.ok(await pane()===initial);
     await page.keyboard.press('Home');await page.waitForTimeout(100);
     const box=()=>page.locator('svg:root').getAttribute('viewBox');
     const viewport=await box();
     const plane=await center('polygon[data-plane]');
     await page.mouse.move(...plane);await page.mouse.wheel(0,-95);
     await page.waitForFunction(v=>document.documentElement.getAttribute('viewBox')!==v,viewport,{timeout:2000});
     const zoomed=await box();
     assert.ok(await pane()===initial&&await mesh()===m);
     const p=await center('polygon[data-plane]');
     await drag(p,p[0]+width*.02,p[1]+width*.08);assert.ok(await pane()!==initial);
     assert.equal(await box(),zoomed);
     await page.keyboard.press('Home');await page.waitForTimeout(100);
     assert.ok(await pane()===initial&&await mesh()===m);
     assert.equal(await box(),viewport);
    }
    console.log(row.key,width,'passed');
   }
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack.slice(0,320));process.exitCode=1});
