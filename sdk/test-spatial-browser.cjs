const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url');
const engine=require('playwright')[process.env.STUDIO_BROWSER||'chromium'];
const {createRevision}=require('./revision.cjs');
const {readStudy}=require('./studies.cjs');
async function run(){
 const browser=await engine.launch({executablePath:engine.name()==='chromium'?process.env.CHROMIUM_PATH:undefined});
 const tmp=fs.mkdtempSync(path.join(require("node:os").tmpdir(),"draw-"));
 try{
  const page=await browser.newPage({viewport:{width:660,height:540}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
  async function load(source,format='interactive-svg'){
   const svg=createRevision(source,{format}).artifact;
   const file=path.join(tmp,fs.readdirSync(tmp).length+'.svg');
   fs.writeFileSync(file,svg);
   await page.goto(pathToFileURL(file).href);
   await page.waitForFunction(()=>document.documentElement.localName==='svg');
  }
  async function drag(x,y,dx,dy){
   await page.mouse.move(x,y);await page.mouse.down();
   await page.mouse.move(x+dx,y+dy,{steps:8});await page.mouse.up();
   await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  }
  for(const key of ['case-07','case-08','case-10']){
   await load(readStudy(key));
   const snapshot=()=>page.evaluate(()=>document.documentElement.mathDiagram.snapshot().observations.points);
   const before=await snapshot(),box=await page.locator('#canvas .halo').first().boundingBox();
   await drag(box.x+box.width/2,box.y+box.height/2,-120,-80);
   const after=await snapshot();
   assert.notDeepEqual(after,before,key);
   if(key==='case-10'){
    const {C:[x,y],H:[u,v]}=after;
    assert.ok(Math.abs(x-u)+Math.abs(v*y-x*(3-x))<1e-5);
   }else{
    const [x,y]=after.P;
    if(key==='case-07')assert.ok(x>=-2&&x<=3&&Math.abs(5*(y+1)-3*(x+2))<1e-5);
    else assert.ok(y>=-1e-7&&Math.abs(Math.hypot(x,y)-3)<1e-5);
   }
  }
  await load(readStudy('case-47'));
  const plane=page.locator('[data-plane]');
  const state=()=>plane.getAttribute('points');
  const start=await state();
  const hit=await page.evaluate(()=>{
   for(let y=80;y<460;y+=5)for(let x=80;x<580;x+=5)
    if(document.elementFromPoint(x,y)?.hasAttribute('data-plane'))return [x,y];
  });
  assert.ok(hit);
  await drag(...hit,0,85);
  assert.notEqual(await state(),start);
  const radius=()=>page.locator('circle').first().getAttribute('r');
  const r=await radius();
  await page.keyboard.press('=');
  assert.ok(+await radius()>+r);
  await page.keyboard.press('Home');
  assert.equal(await state(),start);
  await drag(30,420,130,-300);
  assert.notEqual(await state(),start);
  await load('space();cube(2)');
  const edges=()=>page.locator('polyline').evaluateAll(ns=>ns.map(n=>n.getAttribute('stroke-dasharray')));
  const first=await edges();
  assert.equal(first.filter(x=>x==='5 4').length,3);
  await drag(30,420,0,-300);
  assert.notDeepEqual(await edges(),first);
  for(const source of ['space();cube(2)',readStudy('case-47')]){
   await load(source,'animated-svg');
   assert.equal(await page.locator('script').count(),0);
   async function still(t){
    await page.evaluate(t=>{const svg=document.documentElement;svg.pauseAnimations();svg.setCurrentTime(t)},t);
    return page.evaluate(()=>Array.from(document.querySelectorAll('polyline,polygon'),el=>{
     const list=el.animatedPoints;
     return Array.from({length:list.numberOfItems},(_,i)=>[list.getItem(i).x,list.getItem(i).y]);
    }).flat(2));
   }
   const a=await still(0),b=await still(1.5);
   assert.ok(a.length&&a.some((x,i)=>Math.abs(x-b[i])>5));
   const end=await still(6);
   assert.ok(a.every((x,i)=>Math.abs(x-end[i])<.01),'loop seam');
  }
  assert.deepEqual(errors,[]);
  console.log('PASS',engine.name(),browser.version(),'domains, camera, cut drag, hidden edges, script-free playback');
 }finally{await browser.close();fs.rmSync(tmp,{recursive:true})}
}
run().catch(e=>{console.error(e);process.exitCode=1});
