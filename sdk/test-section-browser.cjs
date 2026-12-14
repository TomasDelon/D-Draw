const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const {createRevision,shareRevision,sampleDrawing}=require('./index.cjs');
const sphere='cut(sphere(5),plane(2,1,2,9)).linked.inverse';
const torus='cut(torus(2,.7),.38).linked.range(-1,1)';
const helix='cut(helicoid(2,1.6,2),.55).linked';
const near=(x,y,t=.001)=>assert.ok(Math.abs(x-y)<t,x+' vs '+y);
(async()=>{
 const browser=await chromium.launch();
 try{
  const page=await browser.newPage({offline:true,viewport:{width:716,height:360}});
  const studio=await browser.newPage({offline:true});
  const errors=[];
  for(const p of [page,studio])p.on('pageerror',err=>errors.push(err.message));
  await studio.goto(pathToFileURL(__dirname+'/output/studio/index.html').href);
  const settle=()=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))));
  const open=async(input,format='interactive-svg')=>{
   const r=createRevision(input,{theme:'dark',format});
   const file=shareRevision(r.manifest,r.artifact);
   const recovered=await studio.evaluate(async file=>(await dd.recover(file)).input,file);
   assert.equal(recovered,input);
   await page.goto('data:image/svg+xml;base64,'+Buffer.from(file).toString('base64'));
   assert.equal(await page.locator('parsererror').count(),0);
  };
  const drag=async(x,y,X,Y)=>{
   await page.mouse.move(x,y);await page.mouse.down();
   await page.mouse.move(X,Y,{steps:4});await page.mouse.up();await settle();
  };
  const height=async()=>Number(await page.locator('svg:root').first().getAttribute('data-height'));
  for(const sign of [1,-1]){
   await open(sphere.replace('2,9','2,'+sign*9));
   await drag(644,180,620,180);near(await height(),4*sign);
   await drag(620,180,680,180);near(await height(),0);
   await drag(668,180,644,180);near(await height(),3*sign);
   await page.keyboard.press('Home');await settle();near(await height(),3*sign);
  }
  await open(sphere.replace('2,9','2,0'));
  await drag(668,180,640,180);near(await height(),0);
  assert.match(await page.locator('svg:root').getAttribute('data-warning'),/equator/);
  console.log('PASS inverse branches and equator ambiguity');
  for(const source of [sphere,torus,helix]){
   await open(source);
   const h=await height();
   const linked=()=>page.locator('[data-linked]').innerHTML();
   const flat=await linked();
   const mesh=()=>page.locator('[data-body]').innerHTML();
   const before=await mesh();
   await drag(40,260,170,60);
   assert.ok(before!==await mesh());
   assert.equal(await linked(),flat);near(await height(),h);
   await page.keyboard.press('Home');await settle();
   assert.ok(before===await mesh());
   const box=await page.locator('polygon[data-plane]').boundingBox();
   await drag(box.x+box.width/2,box.y+box.height/2,box.x+box.width/2+15,box.y+box.height/2-24);
   assert.ok(Math.abs(h-await height())>.01);
   assert.notEqual(await linked(),flat);
   await page.keyboard.press('Home');await settle();
   for(let i=0;i<24;i++){
    await page.keyboard.press('Shift+ArrowUp');await settle();
    const fits=await page.locator('polygon[data-plane]').evaluate(p=>{
     const b=p.getBoundingClientRect();
     return b.top>=0&&b.bottom<=360&&b.left>=0&&b.right<=412;
    });
    assert.ok(fits,'plane bounds at '+i);assert.equal(await linked(),flat);
   }
   assert.ok(await mesh()===before,'full orbit must restore mesh');
   await open(source,'animated-svg');
   assert.equal(await page.locator('script').count(),0);
   for(const t of [0,.013,.126,.25,.375,.511,.612,.87,.997,1]){
    const obs=sampleDrawing(source,t).observations;
    const result=await page.evaluate(t=>{
     const svg=document.documentElement;
     svg.pauseAnimations();svg.setCurrentTime(t*6);
     const visible=e=>getComputedStyle(e).visibility==='visible';
     const rings=[...document.querySelectorAll('[data-linked] [data-ring]')].filter(visible);
     const segment=document.querySelector('[data-linked] line');
     return {radii:rings.map(x=>x.r.animVal.value),segment:segment&&[segment.x2.animVal.value,segment.y2.animVal.value]};
    },t);
    if(obs.endpoints){
     near(result.segment[0],60*obs.endpoints[1][0],1.3);
     near(result.segment[1],-60*obs.endpoints[1][1],1.3);
    }else{
     assert.equal(result.radii.length,obs.radii.filter(x=>x>0).length,source+' at '+t);
     obs.radii.forEach((v,i)=>{if(v)near(result.radii[i],v*120/(source===sphere?5:2.7),.6)});
    }
   }
   console.log('PASS full orbit, drag, independent pane and native playback',source);
  }
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
