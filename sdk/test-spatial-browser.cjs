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
  const radius=()=>page.locator('circle').first().evaluate(c=>c.getBoundingClientRect().width);
  const r=await radius();
  await page.keyboard.press('=');
  assert.ok(+await radius()>+r);
  await page.keyboard.press('Home');
  assert.equal(await state(),start);
  await drag(30,420,130,-300);
  assert.notEqual(await state(),start);
  const moving='space();S=sphere(3);H=plane(0,0,1,1);P=(1,2,3);F=foot(P,H);cut(S,H).radius;segment(P,F);names(F);view(0,0)';
  await load(moving);
  const observe=()=>page.evaluate(()=>document.documentElement.mathDiagram.snapshot().observations);
  const foot=page.locator('text').filter({hasText:'F'});
  const footY=await foot.getAttribute('y');
  const edgeOnPlane=await page.locator('[data-plane-hit]').getAttribute('points');
  const [x,y]=edgeOnPlane.split(' ')[0].split(',').map(Number);
  const hitBox=await page.evaluate(([x,y])=>{
   const matrix=document.documentElement.getScreenCTM();
   const pt=new DOMPoint(x,y).matrixTransform(matrix);
   return [pt.x,pt.y];
  },[x+20,y]);
  const before=await observe();
  await drag(...hitBox,0,60);
  const after=await observe();
  assert.ok(after.offset<before.offset);
  assert.ok(Math.abs(after.points.F[2]-after.offset)<1e-8);
  assert.ok(Math.abs(after.radius**2+after.offset**2-9)<1e-8);
  assert.ok(+await foot.getAttribute('y')>+footY);
  await page.keyboard.press('Home');
  assert.deepEqual(await observe(),before);
  await load(moving,'animated-svg');
  const labelY=async phase=>page.evaluate(phase=>{
   document.documentElement.pauseAnimations();
   document.documentElement.setCurrentTime(phase*6);
   return document.querySelector('text').y.animVal.getItem(0).value;
  },phase);
  for(const phase of [0,.25,.5,1]){
   const staticLabel=require('./index.cjs').sampleDrawing(moving,phase).svg.match(/<text[^>]+ y="([^"]+)"/);
   assert.ok(Math.abs(await labelY(phase)-Number(staticLabel[1]))<.01);
  }
  const cubeCut='space();C=cube(4);H=plane(0,0,1,0);cut(C,H,-1,.5).fill;view(180,0)';
  await load(cubeCut);
  await drag(30,420,0,-260);
  await drag(30,420,0,520);
  assert.ok((await page.locator('[data-plane]').first().getAttribute('points')).split(/[ ,]/).every(x=>Number.isFinite(+x)));
  for(let i=0;i<45;i++)await page.keyboard.press('ArrowUp');
  assert.equal((await observe()).offset,.5);
  for(let i=0;i<45;i++)await page.keyboard.press('ArrowDown');
  assert.equal((await observe()).offset,-1);
  await page.keyboard.press('Home');
  assert.equal((await observe()).offset,0);
  const crossing='space();A=(-2,0,-1);B=(2,0,1);H=plane(0,0,1,0);X=meet(A,B,H);slide(H,-2,2);line(A,B);segment(A,B,X);names(X)';
  await load(crossing);
  assert.equal(await page.locator('polyline[opacity="1"]').count(),1);
  for(let i=0;i<16;i++)await page.keyboard.press('ArrowUp');
  const crossingState=await observe();
  assert.ok(crossingState.offset>1);
  assert.ok(Math.abs(crossingState.points.X[0]-2*crossingState.offset)<1e-8);
  assert.equal(await page.locator('polyline[opacity="0"]').count(),1);
  assert.equal(await page.locator('text').textContent(),'X');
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
  console.log('PASS',engine.name(),browser.version(),'domains, camera, section drag, moving feet, segment gating, hidden edges, script-free playback');
 }finally{await browser.close();fs.rmSync(tmp,{recursive:true})}
}
run().catch(e=>{console.error(e);process.exitCode=1});
