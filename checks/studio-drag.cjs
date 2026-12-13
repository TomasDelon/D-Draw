// Confirm a reader can reach the controls of each packaged file with a pointer.
// Dragging is deliberately independent of the public parameter setter.
const path=require('node:path');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const engine=require('../sdk/node_modules/playwright')[process.env.STUDIO_BROWSER||'chromium'];
const root=path.resolve(process.argv[2]);
const offset=process.argv.includes('--offset')?4:0;
const studies=require(path.join(root,'sdk/examples/studies/index.json'));
async function main(){
 const browser=await engine.launch({executablePath:engine.name()==='chromium'?process.env.CHROMIUM_PATH:undefined});
 let total=0;
 try{
  const page=await browser.newPage({offline:engine.name()!=='webkit',viewport:{width:720,height:540}});
  page.setDefaultTimeout(5000);
  const errors=[];
  await page.route(/^https?:/,route=>route.abort());
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
  for(const {key,group} of studies){
   const file=pathToFileURL(path.join(root,'drawings/light',key+'-interactive.svg')).href;
   await page.goto(file);
   const plane=group==='Space';
   const handles=page.locator(plane?'[data-plane] polygon':'#canvas .halo');
   await handles.first().waitFor({state:'attached'});
   const count=await handles.count();
   for(let i=0;i<count;i++){
    const box=await handles.nth(i).boundingBox();
    const x=Math.round(box.x+box.width/2),y=Math.round(box.y+box.height/2)-offset;
    assert.ok(x>0&&x<720&&y>0&&y<540,key+' control is outside the viewport');
    const state=()=>page.evaluate(plane=>plane?document.querySelector('[data-plane]').getAttribute('transform'):document.documentElement.mathDiagram.snapshot().parameters,plane);
    const before=await state();
    await page.mouse.move(x,y);
    await page.mouse.down();
    await page.mouse.move(x+(x>360?-43:43),y+(y>270?-21:21),{steps:6});
    await page.mouse.up();
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
    assert.notDeepEqual(await state(),before,key+' handle '+i+' did not move');
    total++;
   }
   console.log('PASS',key,count);
  }
  assert.deepEqual(errors,[]);
  console.log(engine.name(),browser.version(),total,'successful drags in',studies.length,'documents');
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});
