const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const {createRevision,recoverRevision}=require('./index.cjs');
const {catalog}=require('./original-scenes.cjs');
(async()=>{
 const browser=await chromium.launch();
 try{
  const studio=await browser.newPage({offline:true});
  const p=await browser.newPage({offline:true,viewport:{width:520,height:300}});
  const errors=[];
  for(const page of [studio,p])page.on('pageerror',err=>errors.push(err.message));
  await studio.goto(pathToFileURL(__dirname+'/output/studio/index.html').href);
  for(const [id,entry] of Object.entries(catalog)){
   const input='gallery('+id+')';
   const revision=createRevision(input,{theme:'dark',format:'interactive-svg'});
   const matched=await studio.evaluate(async input=>{
    const v=await window.dd.compile(input,'interactive-svg','dark');
    const original=await window.dd.recover(v.portable);
    return {options:v.options,key:original.input,id:original.revisionId};
   },input);
   assert.equal(matched.key,input);
   assert.equal(matched.id,createRevision(input,matched.options).manifest.revisionId,id);
   await p.goto('data:image/svg+xml;base64,'+Buffer.from(revision.artifact).toString('base64'));
   assert.equal(await p.locator('parsererror').count(),0,id);
   const state=()=>p.evaluate(()=>{
    const layer=document.querySelector('[data-original]');
    const text=document.documentElement.getAttribute('viewBox')+layer.innerHTML;
    let hash=0;
    for(let i=0;i<text.length;i++)hash=Math.imul(hash,31)+text.charCodeAt(i)|0;
    return hash;
   });
   const first=await state();
   await p.keyboard.press('ArrowRight');
   await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))));
   assert.ok(await state()!==first,id+' did not respond');
   if(entry.type==='spatial'){
    await p.keyboard.press('m');
    await p.waitForFunction(mode=>document.querySelector('[data-original]').getAttribute('data-material-mode')!==mode,entry.material);
   }
   await p.keyboard.press('Home');
   await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))));
   assert.ok(await state()===first,id+' did not reset');
   assert.deepEqual(errors,[]);
   console.log(id,'ok');
  }
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
