// Measure Chromium animation-frame intervals during actual Playwright mouse drags.
// This includes browser scheduling and host load, and excludes physical display latency.
const {chromium}=require('../sdk/node_modules/playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
async function run(){
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
 try{
  const page=await browser.newPage({viewport:{width:720,height:540},offline:true});
  const results=[];
  for(const study of ['case-07','altitude','case-47']){
   const records=[[],[]];
   for(let round=0;round<4;round++){
    for(const arm of round%2?[1,0]:[0,1]){
     const file=path.resolve(process.argv[2+arm],'drawings/light/'+study+'-interactive.svg');
     await page.goto(pathToFileURL(file).href);
     const target=study==='case-47'?'[data-plane]':'[data-control]';
     const handle=page.locator(target).first();
     const [x,y]=await handle.evaluate(e=>{
      const b=e.getBoundingClientRect();
      if(!e.hasAttribute('data-plane'))return [b.x+b.width/2,b.y+b.height/2];
      for(let x=b.left;x<b.right;x+=5)for(let y=b.top;y<b.bottom;y+=5)
       if(document.elementFromPoint(x,y)?.hasAttribute('data-plane'))return [x,y];
     });
     const state=()=>handle.evaluate(e=>['cx','cy','points','transform'].map(k=>e.getAttribute(k)));
     const before=await state();
     await page.mouse.move(x,y);
     await page.mouse.down();
     await page.evaluate(()=>{
      window.times=[];
      function measure(time){window.times.push(time);window.measure=requestAnimationFrame(measure)}
      window.measure=requestAnimationFrame(measure);
     });
     for(let i=1;i<=70;i++){
      const delta=Math.sin(i/70*2*Math.PI);
      await page.mouse.move(x+delta*60,y+delta*85);
      if(i===17)assert.notDeepEqual(await state(),before,study);
     }
     await page.mouse.up();
     const times=await page.evaluate(()=>{cancelAnimationFrame(window.measure);return window.times});
     assert(times.length>20);
     records[arm].push(...times.slice(4).map((t,i)=>t-times[i+3]));
    }
   }
   const [reference,release]=records.map(times=>{
    times.sort((a,b)=>a-b);
    const q=f=>+times[Math.ceil(f*times.length)-1].toFixed(2);
    return {n:times.length,median:q(.5),p95:q(.95),max:q(1)};
   });
   results.push({study,reference,release});
  }
  console.log(JSON.stringify(results,null,2));
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
