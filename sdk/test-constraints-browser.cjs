const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {createRevision,sampleDrawing}=require('./index.cjs');

const near=(a,b,tolerance=1e-8)=>assert.ok(Math.abs(a-b)<tolerance,a+' vs '+b);
const segment='A=(-2,-1);B=(2,1);P=slide(A,B,.25);Q=slide(A,B,.75);M=mid(P,Q);segment(A,B);names(P,Q,M)';
const arc='O=(0,0);P=arc(O,2,0,180,90);names(P)';
const secant=initial=>'O=(0,0);H=(0,0);I=(0,4);A=slide(H,I,'+initial+');B=shift(A,1,0).hide;circle(O,3);line(A,B);L=intersectLine(A,B,O,3,-1);R=intersectLine(A,B,O,3,1);segment(O,L).warning;segment(O,R).tertiary;names(L,R);view(-5,5,-5,5)';
const space='space();H=plane(0,0,1,1);P=(1,2,3);F=foot(P,H);M=mid(P,F);slide(H,-2,2);segment(P,F);names(F,M);view(0,0)';

async function run(){
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
 try{
  const page=await browser.newPage({viewport:{width:720,height:540},reducedMotion:'reduce'});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
  async function load(source,format='interactive-svg'){
   const svg=createRevision(source,{format}).artifact;
   await page.goto('data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg));
   if(format==='interactive-svg')await page.waitForFunction(()=>!!document.documentElement.mathDiagram);
  }
  const observe=()=>page.evaluate(()=>document.documentElement.mathDiagram.snapshot().observations);
  const control=id=>page.locator('[data-control="'+id+'"][data-kind="handle"]');
  async function center(selector){
   const b=await page.locator(selector).boundingBox();
   return [b.x+b.width/2,b.y+b.height/2];
  }
  async function begin(id){
   const p=await center('.halo[data-link="'+id+'"]');
   await page.mouse.move(...p);await page.mouse.down();
   return p;
  }
  const settle=()=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  async function drag(from,to){
   await page.mouse.move(...from);await page.mouse.down();
   await page.mouse.move(...to,{steps:8});await page.mouse.up();
   await settle();
  }

  await load(segment);
  const original=await observe();
  assert.deepEqual(original.points.P,[-1,-.5]);
  assert.deepEqual(original.points.Q,[1,.5]);
  assert.equal(await control('M').count(),0);
  const [mx,my]=await center('circle[data-link="M"]');
  await drag([mx,my],[mx+24,my-45]);
  assert.deepEqual(await observe(),original);
  const p=await begin('P');
  await page.mouse.move(p[0]+40,p[1]-75,{steps:8});
  await settle();
  const offPath=(await observe()).points;
  assert.notDeepEqual(offPath.P,original.points.P);
  near(offPath.P[1],offPath.P[0]/2);
  assert.deepEqual(offPath.Q,original.points.Q);
  near(offPath.M[0],(offPath.P[0]+1)/2);
  await page.mouse.move(710,110,{steps:8});await page.mouse.up();
  assert.deepEqual((await observe()).points.P,[2,1]);
  await control('P').press('Shift+ArrowLeft');
  assert.ok((await observe()).points.P[0]<2);
  for(let i=0;i<42;i++)await control('P').press('Shift+ArrowLeft');
  assert.deepEqual((await observe()).points.P,[-2,-1]);
  await page.keyboard.press('Escape');
  assert.deepEqual(await observe(),original);

  const rigid='M=drag(0,0,-3,3,-3,3);A=shift(M,-2,-1);B=shift(M,2,1);N=mid(A,B);segment(A,B);view(-6,6,-5,5)';
  await load(rigid);
  const startRigid=(await observe()).points;
  const [rx,ry]=await center('.halo[data-link="M"]');
  await drag([rx,ry],[rx+60,ry-35]);
  const movedRigid=(await observe()).points;
  assert.notDeepEqual(movedRigid.M,startRigid.M);
  near(movedRigid.B[0]-movedRigid.A[0],4);
  near(movedRigid.B[1]-movedRigid.A[1],2);
  near(movedRigid.N[0],movedRigid.M[0]);
  near(movedRigid.N[1],movedRigid.M[1]);

  await load(arc);
  const arcStart=(await observe()).points.P;
  near(arcStart[0],0);near(arcStart[1],2);
  await control('P').press('ArrowRight');
  let [x,y]=(await observe()).points.P;
  assert.ok(x>0&&y<2);
  near(Math.hypot(x,y),2);
  const [ox,oy]=await center('circle[data-link="O"]');
  await drag(await center('.halo[data-link="P"]'),[ox+100,oy+62]);
  assert.deepEqual((await observe()).points.P,[2,0]);
  await control('P').press('ArrowDown');
  assert.deepEqual((await observe()).points.P,[2,0]);
  await drag(await center('.halo[data-link="P"]'),[ox-100,oy+62]);
  [x,y]=(await observe()).points.P;
  near(x,-2);near(y,0);

  await load(secant(.25));
  const secantStart=await observe();
  const [sx,sy]=await begin('A');
  const [,ey]=await center('circle[data-link="I"]');
  await page.mouse.move(sx,ey,{steps:15});
  await settle();
  const missing=await observe();
  assert.deepEqual(missing.intersections,{L:'disjoint',R:'disjoint'});
  assert.equal(await page.locator('#canvas :is([data-link="L"],[data-link="R"],[data-link="shape-3"],[data-link="shape-4"]):not([data-md-exiting])').count(),0);
  await page.mouse.move(sx,sy,{steps:15});await page.mouse.up();
  await settle();
  const returned=(await observe()).points;
  for(const name of ['L','R'])returned[name].forEach((value,i)=>near(value,secantStart.points[name][i],.04));
  assert.equal(await page.locator('#canvas line:is([data-link="shape-3"],[data-link="shape-4"]):not([data-md-exiting])').count(),2);
  await load(secant(.75));
  const contact=await observe();
  assert.deepEqual(contact.intersections,{L:'tangent',R:'tangent'});
  assert.deepEqual(contact.points.L,contact.points.R);
  const labels=await page.locator('#canvas text:is([data-link="L"],[data-link="R"])').evaluateAll(nodes=>nodes.map(n=>n.getAttribute('transform')));
  assert.equal(new Set(labels).size,2);
  await load(secant(0)+';move(A,0,4)','animated-svg');
  assert.equal(await page.locator('script').count(),0);
  for(const [seconds,expected] of [[0,'visible'],[3,'hidden'],[6,'visible']]){
   const shown=await page.evaluate(t=>{
    const svg=document.documentElement;
    svg.pauseAnimations();svg.setCurrentTime(t);
    return [...svg.querySelectorAll('text')].filter(n=>['L','R'].includes(n.textContent)).map(n=>getComputedStyle(n).visibility);
   },seconds);
   assert.deepEqual(shown,[expected,expected]);
  }

  await load(space);
  const before=await observe();
  const xy=(await page.locator('[data-plane-hit]').getAttribute('points')).split(' ')[0].split(',').map(Number);
  const hit=await page.evaluate(([x,y])=>{
   const p=new DOMPoint(x+20,y).matrixTransform(document.documentElement.getScreenCTM());
   return [p.x,p.y];
  },xy);
  await drag(hit,[hit[0],hit[1]+62]);
  const after=await observe();
  assert.ok(after.offset<before.offset);
  const checkProjection=q=>{
   assert.deepEqual(q.points.F.slice(0,2),[1,2]);
   near(q.points.F[2],q.offset);
   near(q.points.M[2],(3+q.offset)/2);
  };
  checkProjection(after);
  await page.keyboard.press('Home');
  assert.deepEqual(await observe(),before);
  await load(space,'animated-svg');
  assert.equal(await page.locator('script').count(),0);
  for(const phase of [0,.25,.5,1]){
   const sample=sampleDrawing(space,phase);
   checkProjection(sample.observations);
   const coords=await page.evaluate(t=>{
    const svg=document.documentElement;
    svg.pauseAnimations();svg.setCurrentTime(t);
    return Object.fromEntries([...svg.querySelectorAll('text')].map(n=>[n.textContent,n.y.animVal.getItem(0).value]));
   },phase*6);
   for(const name of ['F','M']){
    const label=sample.svg.match(new RegExp('<text[^>]+ y="([^"]+)"[^>]*>'+name+'</text>'));
    near(coords[name],Number(label[1]),.01);
   }
  }
  assert.throws(()=>sampleDrawing(space+';X=cross(P,F)',0),/cross cannot use a moving spatial point/i);
  assert.deepEqual(errors,[]);
  console.log('PASS',browser.version(),'pointer and keyboard constraints, secant reversal and restart, plane drag and reset, script-free playback');
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
