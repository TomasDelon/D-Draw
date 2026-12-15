const assert=require('node:assert/strict');
const {chromium}=require('../sdk/node_modules/playwright');
const sdk=require(process.env.DDRAW_SDK||'../output/100/build/package');
(async()=>{
 const browser=await chromium.launch();
 try{
  const page=await browser.newPage({offline:true,viewport:{width:720,height:450}});
  let points=0,planes=0;
  const missing=[];
  for(const {key,mode,source,handles} of require('../output/100/controls.json')){
   if(!handles||mode!=='interactive-svg')continue;
   const {artifact}=sdk.createRevision(source,{format:mode});
   await page.mouse.move(-5,-5);
   await page.goto('data:image/svg+xml;base64,'+Buffer.from(artifact).toString('base64'));
   await page.mouse.move(15,100);
   const report=await page.evaluate(()=>{
    const root=document.documentElement;
    const h=root.mathDiagram?.snapshot()?.handles||[];
    return {polygons:h.filter(x=>x.polygon).length,points:h.filter(x=>x.at).length,
     rings:root.querySelectorAll('[data-point-hints] circle').length,
     halos:root.querySelectorAll('.halo').length};
   });
   if(report.polygons&&!report.points){planes++;continue}
   if(report.points>report.rings||!(report.halos+report.rings))missing.push({key,report});
   else points++;
  }
  console.log({points,planes,missing});
  assert.ok(points>50);assert.deepEqual(missing,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack.slice(0,320));process.exitCode=1});
