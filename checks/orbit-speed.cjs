const assert=require('node:assert/strict');
const fs=require('node:fs');
const {chromium}=require('../sdk/node_modules/playwright');
const {createRevision,shareRevision}=require(process.env.DDRAW_SDK||'../sdk/index.cjs');
const {pathToFileURL}=require('node:url');
const out='output/speed';
fs.mkdirSync(out,{recursive:true});
const source='R=2; r=1; C=curve3((R+r*cos(3*t))*cos(2*t),(R+r*cos(3*t))*sin(2*t),r*sin(3*t),0,2*pi).tube(.2).view(-40,58); show(C)';
const {manifest,artifact}=createRevision(source,{theme:'dark',format:'interactive-svg'});
const svg=shareRevision(manifest,artifact);
fs.writeFileSync(out+'/Trefoil.svg',svg);
const html='<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>D Draw · Trefoil</title><style>body{margin:0}svg{display:block;width:100%;height:auto;outline-offset:-2px}</style>';
fs.writeFileSync(out+'/Trefoil.html',html+svg);
(async()=>{
 const browser=await chromium.launch();
 try{
  const results=[];
  for(const name of process.argv.length>2?process.argv.slice(2):['speed/Trefoil.html','speed/Trefoil.svg']){
   const page=await browser.newPage({offline:true,viewport:{width:728,height:440}});
   const errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   await page.goto(pathToFileURL('output/'+name).href);
   const settle=()=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))));
   const signature=()=>page.evaluate(()=>document.querySelector('[data-original] path[d]').getAttribute('d'));
   const initial=await signature();
   await page.mouse.move(350,204);
   await page.mouse.down();
   const frames=await page.evaluate(async()=>{
    const svg=document.querySelector('svg'),times=[],seen=new Set();
    for(let i=0;i<50;i++){
     svg.dispatchEvent(new PointerEvent('pointermove',{pointerId:1,buttons:1,clientX:350+5*i,clientY:204+Math.sin(i/9)*95}));
     await new Promise(r=>requestAnimationFrame(r));
     times.push(performance.now());
     seen.add(svg.querySelector('[data-original] path[d]').getAttribute('d'));
    }
    return {seen:seen.size,first:times[1]-times[0],ms:times.slice(1).map((t,i)=>t-times[i])};
   });
   await page.mouse.up();await settle();
   assert.notEqual(await signature(),initial);
   assert.ok(frames.seen>=48);
   await page.keyboard.press('Home');await settle();
   assert.equal(await signature(),initial);
   assert.deepEqual(errors,[]);
   const sorted=frames.ms.slice().sort((a,b)=>a-b);
   const stats={name,median:sorted[24],p95:sorted[46],over25:sorted.filter(t=>t>25).length};
   console.log(stats);
   results.push({...stats,...frames});
   await page.close();
  }
  fs.writeFileSync(process.env.DDRAW_TIMINGS||out+'/timings.json',JSON.stringify(results,null,2));
  for(const r of results)if(r.name.startsWith('speed/'))assert.ok(r.median<23&&r.p95<35,'Rotation misses frame budget');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
