const assert=require('node:assert/strict');
const fs=require('node:fs');
const {chromium}=require('../sdk/node_modules/playwright');
(async()=>{
 const browser=await chromium.launch();
 try{
  const page=await browser.newPage({offline:true,viewport:{width:720,height:405}});
  for(const [name,id,x0,x1,y0,y1] of [['Tangents','P',-5,5,-3,3],['Euler','C',-3.6,3.6,2.4,6],['Incircle','C',-5,5,1,6],['medians','C',-5.5,5.5,.6,6],['similar','B',6,9,-1,1]]){
   const svg=name===name.toLowerCase()?Buffer.from(require(process.env.DDRAW_SDK||'../output/100/build/package').createRevision(fs.readFileSync('sdk/examples/verification/'+name+'.dd','utf8'),{format:'interactive-svg'}).artifact):fs.readFileSync('output/100/'+name+'-interactive.svg');
   await page.goto('data:image/svg+xml;base64,'+svg.toString('base64'));
   const vb=()=>page.evaluate(()=>1/document.documentElement.mathDiagram.snapshot().viewport.zoom);
   const initial=await vb();
   await page.mouse.move(360,202);await page.mouse.wheel(0,200);
   await page.waitForFunction(w=>1/document.documentElement.mathDiagram.snapshot().viewport.zoom>w,initial,{timeout:2000});
   for(const x of [x0,x1])for(const y of [y0,y1]){
    const b=await page.locator('.halo[data-link="'+id+'"]').boundingBox();
    await page.mouse.move(b.x+b.width/2,b.y+b.height/2);await page.mouse.down();
    await page.mouse.move(x===x0?2:718,y===y0?403:2,{steps:5});await page.mouse.up();
    const p=await page.evaluate(()=>document.documentElement.mathDiagram.snapshot().observations.points);
    assert.ok(Math.hypot(p[id][0]-x,p[id][1]-y)<1e-6,JSON.stringify({name,x,y,p}));
   }
   if(name==='similar')for(const [x,f] of [[2,.2],[718,.86]]){
    const b=await page.locator('.halo[data-link="P"]').boundingBox();
    await page.mouse.move(b.x+b.width/2,b.y+b.height/2);await page.mouse.down();
    await page.mouse.move(x,202,{steps:5});await page.mouse.up();
    const p=await page.evaluate(()=>document.documentElement.mathDiagram.snapshot().observations.points);
    assert.ok(Math.abs(p.P[0]/p.B[0]-f)<1e-6);
   }
   console.log(name,'four corners after zoom');
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack.slice(0,480));process.exitCode=1});
