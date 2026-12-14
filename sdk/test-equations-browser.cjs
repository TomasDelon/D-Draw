const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const {createRevision,shareRevision}=require('./index.cjs');
const {readStudy}=require('./studies.cjs');
(async()=>{
 const browser=await chromium.launch();
 try{
  const studio=await browser.newPage({offline:true});
  const page=await browser.newPage({offline:true,viewport:{width:520,height:300}});
  const errors=[];
  for(const p of [studio,page])p.on('pageerror',e=>errors.push(e.message));
  await studio.goto(pathToFileURL(__dirname+'/output/studio/index.html').href);
  assert.equal(await studio.inputValue('#source'),readStudy('oblique-sphere'));
  for(const {key} of require('./examples/studies/cycle-equations.json')){
   const input=readStudy(key);
   const rev=createRevision(input,{theme:'dark',format:'interactive-svg'});
   const file=shareRevision(rev.manifest,rev.artifact);
   const recovered=await studio.evaluate(async file=>(await dd.recover(file)).input,file);
   assert.equal(recovered,input);
   await page.goto('data:image/svg+xml;base64,'+Buffer.from(file).toString('base64'));
   assert.equal(await page.locator('parsererror,button,input,foreignObject').count(),0);
   const state=()=>page.evaluate(()=>document.querySelector('[data-original]').innerHTML);
   const settle=()=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))));
   const initial=await state();
   await page.mouse.move(260,140);await page.mouse.down();await page.mouse.move(310,270);
   await settle();
   const held=await state();
   await page.mouse.up();
   await settle();
   assert.ok(initial!==await state(),key+' drag');
   assert.ok(held===await state(),key+' pointer release');
   await page.keyboard.press('Home');await settle();
   assert.ok(initial===await state(),key+' reset');
   if(['latitude','torus','twisted-band','viviani'].includes(key)){
    const bounds=()=>page.evaluate(()=>{
     const {x,y,width,height}=document.querySelector('[data-original]').getBoundingClientRect();
     return [x,y,width,height];
    });
    const first=await bounds();
    let previous=first;
    for(let i=0;i<24;i++){
     await page.keyboard.press('ArrowUp');await settle();
     const current=await bounds();
     assert.ok(current.every(Number.isFinite)&&current[2]>0&&current[3]>0,key+' finite frame');
     assert.ok(Math.abs(Math.max(...current.slice(2))/Math.max(...previous.slice(2))-1)<.35,key+' scale');
     previous=current;
    }
    assert.ok(first.every((v,i)=>Math.abs(v-previous[i])<.1),key+' full turn');
    await page.keyboard.press('=');await settle();
    assert.ok((await bounds())[2]>first[2],key+' zoom');
    await page.keyboard.press('Home');await settle();
    assert.ok(initial===await state(),key+' orbit reset');
   }
   assert.deepEqual(errors,[]);
   console.log(key,'offline import, drag and reset');
  }
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
