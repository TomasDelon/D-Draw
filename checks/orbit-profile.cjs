// Instrument disposable copies only. Never include timing hooks in exported SVGs.
const fs=require('node:fs'),assert=require('node:assert/strict');
const {chromium}=require('../sdk/node_modules/playwright');
const {pathToFileURL}=require('node:url');
(async()=>{
 const browser=await chromium.launch();
 try{
  for(const ext of ['svg','html']){
   const file='output/speed/Trefoil.'+ext,tmp=file+'.profile.'+ext;
   const source=fs.readFileSync(file,'utf8');
   const code=source.replace('function update(view){','function update(view){const t0=performance.now();')
    .replace('faces.sort((a,b)=>a.z-b.z','const t1=performance.now();faces.sort((a,b)=>a.z-b.z')
    .replace('counts.fill(0);','const t2=performance.now();counts.fill(0);')
    .replace('for(const g of layers)paint(g);',`const t3=performance.now();for(const g of layers)paint(g);
     (window.samples ||= []).push([t1-t0,t2-t1,t3-t2,performance.now()-t3]);`);
   fs.writeFileSync(tmp,code);
   const p=await browser.newPage({offline:true,viewport:{width:728,height:440}});
   await p.goto(pathToFileURL(tmp).href);
   const run=async burst=>{
    await p.mouse.move(350,204);await p.mouse.down();
    await p.evaluate(async burst=>{
     const root=document.querySelector('svg');
     window.samples=[];
     for(let i=1;i<=50;i++){
      for(let j=burst-1;j>=0;j--)root.dispatchEvent(new PointerEvent('pointermove',{pointerId:1,buttons:1,clientX:350+i*4-j/burst,clientY:204+Math.sin(i/9)*95}));
      await new Promise(requestAnimationFrame);
     }
    },burst);
    await p.mouse.up();
    return p.evaluate(async()=>{
     await new Promise(requestAnimationFrame);
     return {samples:window.samples,paths:[...document.querySelectorAll('[data-original] path[d]')].map(n=>n.getAttribute('d'))};
    });
   };
   const single=await run(1);await p.reload();const many=await run(16);
   assert.equal(single.samples.length,50);assert.equal(many.samples.length,50);
   assert.ok(single.paths.length&&JSON.stringify(single.paths)===JSON.stringify(many.paths));
   const median=single.samples[0].map((_,i)=>single.samples.map(s=>s[i]).sort((a,b)=>a-b)[24]);
   console.log(ext,'projection, depth sort, grouping, DOM write medians in ms',median,'800 moves, 50 updates, identical release');
   await p.close();fs.unlinkSync(tmp);
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
