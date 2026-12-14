const path=require('node:path');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {chromium}=require('../sdk/node_modules/playwright');
const inputs=['sphere(1)','torus(2,.7).u(0)','surface(sin(x)*cos(y),-pi,pi)','torus(2,.7).wireframe'];
const packages=process.argv.slice(2);
(async()=>{
 const browser=await chromium.launch();
 const results=[];
 try{
  for(const source of inputs){
   for(const base of packages){
    const sdk=require(path.resolve(base));
    const page=await browser.newPage({offline:true,viewport:{width:728,height:420}});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    const svg=sdk.generateDiagram(source,{format:'interactive-svg'}).svg;
    await page.setContent('<style>body{margin:0}svg{display:block;width:100%}</style>'+svg);
    await page.mouse.move(350,204);await page.mouse.down();
    const {samples,seen}=await page.evaluate(async()=>{
     const s=document.querySelector('svg'),times=[],seen=new Set();
     for(let i=0;i<32;i++){
      s.dispatchEvent(new PointerEvent('pointermove',{pointerId:1,buttons:1,clientX:350+i*7,clientY:204+Math.sin(i/9)*170}));
      await new Promise(r=>requestAnimationFrame(r));times.push(performance.now());
      seen.add(s.querySelector('[data-original] :is(path,line)').outerHTML);
     }
     return {samples:times.slice(1).map((t,i)=>t-times[i]),seen:seen.size};
    });
    await page.mouse.up();
    assert.ok(seen>=30);assert.deepEqual(errors,[]);
    const sorted=samples.slice().sort((a,b)=>a-b);
    const stats={source,base,median:sorted[15],p95:sorted[29]};
    console.log(stats);
    results.push({...stats,samples});await page.close();
   }
  }
  fs.mkdirSync('output/speed',{recursive:true});
  fs.writeFileSync('output/speed/surfaces.json',JSON.stringify(results,null,2));
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
