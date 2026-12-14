const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const engines=require('../sdk/node_modules/playwright');
const {readStudy}=require('../sdk/studies.cjs');
const source=readStudy('cycle-plane-line-circle');
const {generateDiagram}=require('../sdk');
async function run(){
 for(const engine of [engines.webkit,engines.chromium,engines.firefox]){
  const browser=await engine.launch({executablePath:engine===engines.chromium?process.env.CHROMIUM_PATH:undefined});
  try{
   const page=await browser.newPage({viewport:{width:640,height:500}});
   const errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   await page.route(/^https?:/,r=>r.abort());
   await page.goto(pathToFileURL(path.resolve('sdk/output/studio/index.html')).href);
   const visible=page.locator('#library button:visible');
   assert.equal(await visible.count(),20);
   assert.equal(await page.locator('#library button[data-key^="cycle-graph"]:visible,#library button[data-key^="cycle-data"]:visible').count(),0);
   await page.fill('#search','observatory');
   assert.equal(await visible.count(),1);
   await page.fill('#search','');
   await page.locator('#filters button').getByText('All',{exact:true}).click();
   assert.equal(await visible.count(),248);
   await page.setViewportSize({width:365,height:800});
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   await page.setViewportSize({width:640,height:500});
   for(const theme of ['light','dark']){
    const result=await page.evaluate(([s,t])=>dd.compile(s,'interactive-svg',t),[source,theme]);
    assert.equal(result.svg,generateDiagram(source,result.options).svg);
    await page.goto('data:image/svg+xml;base64,'+Buffer.from(result.svg).toString('base64'));
    await page.evaluate(()=>document.fonts.ready.then(()=>true));
    const handle=page.locator('#canvas [data-control="H"]').first();
    const box=await handle.boundingBox();
    const x=box.x+box.width/2,y=box.y+box.height/2;
    await page.mouse.move(x,y);
    await page.mouse.down();
    for(const dy of [0,35,67,92,0,-66,0]){
     await page.mouse.move(x,y+dy,{steps:5});
     await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
     if(dy===92)await page.waitForFunction(()=>!document.querySelector("#canvas [data-md-exiting]"),null,{timeout:1600});
     const labels=await page.evaluate(()=>Array.from(document.querySelectorAll('#canvas text')).filter(t=>/^[LR]$/.test(t.textContent)&&t.getBoundingClientRect().width>0&&getComputedStyle(t).visibility==="visible").map(t=>t.transform.baseVal.getItem(0).matrix.e));
     assert.equal(labels.length,dy===92?0:2,engine.name()+' at '+dy);
     if(labels.length)assert(Math.abs(labels[0]-labels[1])>18);
    }
    await page.mouse.up();
    await page.goto(pathToFileURL(path.resolve('sdk/output/studio/index.html')).href);
   }
   assert.deepEqual(errors,[]);
   console.log('PASS',engine.name(),'gallery, search, mobile width and both themes through disjoint secant and back');
  }finally{await browser.close()}
 }
}
run().catch(e=>{console.error(e);process.exitCode=1});
