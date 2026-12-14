const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {generateDiagram}=require('./index.cjs');
(async()=>{
 const browser=await chromium.launch();
 try{
  const page=await browser.newPage({offline:true,viewport:{width:720,height:420}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  for(const input of ['sphere(1)','cut(sphere(2),1)','cut(sphere(5),3).linked','space();A=(0,0,0);B=(1,1,1);segment(A,B)','fn(sin(x))','gallery(roots-unity)','gallery(trefoil)','tangent(sin,0)','sphere']){
   const {svg}=generateDiagram(input,{format:'interactive-svg'});
   await page.goto('data:image/svg+xml;base64,'+Buffer.from(svg).toString('base64'));
   const classic=['sphere','tangent(sin,0)'].includes(input);
   if(classic)await page.waitForFunction(()=>document.documentElement.mathDiagram);
   const get=()=>page.evaluate(()=>{
    const r=document.documentElement;
    return r.mathDiagram?.snapshot().viewport?.zoom??r.viewBox.baseVal.width;
   });
   const initial=await get();
   const zoom=async()=>classic?await get():initial/await get();
   const wheel=async dy=>{
    await page.mouse.move(110,90);
    for(let i=0;i<6;i++)await page.mouse.wheel(0,dy);
    await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
   };
   if(input==='sphere(1)'){
    await page.mouse.move(360,210);await page.mouse.down();
    await page.mouse.move(422,181);await page.mouse.up();
    const geometry=()=>page.locator('[data-original]').innerHTML();
    const turned=await geometry();
    await page.keyboard.press('=');
    assert.ok(Math.abs(await zoom()-1.2)<1e-6);
    await page.mouse.dblclick(360,210);
    assert.ok(Math.abs(await zoom()-1.2)<1e-6,'double-click on sphere must keep zoom');
    await page.mouse.dblclick(22,40);
    assert.equal(await zoom(),1);
    assert.ok(await geometry()===turned,'fit must preserve orbit');
   }
   await wheel(-4000);
   assert.equal(await zoom(),4,input+' maximum');
   if(!classic){
    await page.keyboard.press('=');
    assert.equal(await zoom(),4,input+' mixed keyboard and wheel maximum');
   }
   await page.mouse.dblclick(20,40);
   assert.equal(await zoom(),1,input+' background reset');
   await wheel(4000);
   assert.equal(await zoom(),.5,input+' minimum');
   await page.mouse.dblclick(20,40);
   assert.equal(await zoom(),1,input+' reset after zooming out');
   assert.deepEqual(errors,[]);
   console.log(input,'bounded zoom and background reset');
  }
  const locked=generateDiagram('sphere(1)',{format:'interactive-svg',profile:{interaction:{zoom:false}}});
  await page.goto('data:image/svg+xml;base64,'+Buffer.from(locked.svg).toString('base64'));
  const box=()=>page.locator('svg').first().getAttribute('viewBox');
  const opening=await box();
  await page.mouse.wheel(0,-1200);
  await page.keyboard.press('=');
  assert.equal(await box(),opening);
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
