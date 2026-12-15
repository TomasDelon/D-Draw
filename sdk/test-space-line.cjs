const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {pathToFileURL}=require('node:url');
const {sampleDrawing}=require('./index.cjs');
const {createRevision}=require('./revision.cjs');
const source=fs.readFileSync(path.join(__dirname,'examples/verification/retired/GC14.dd'),'utf8');
function check({A,B,P,F}){
 const v=B.map((x,i)=>x-A[i]),r=P.map((x,i)=>x-F[i]),w=F.map((x,i)=>x-A[i]);
 assert.ok(Math.abs(v.reduce((s,x,i)=>s+x*r[i],0))<1e-8);
 assert.ok(Math.hypot(w[1]*v[2]-w[2]*v[1],w[2]*v[0]-w[0]*v[2],w[0]*v[1]-w[1]*v[0])<1e-8);
}
const fixed=sampleDrawing('space();A=(1,1,1);B=(2,2,1);P=(3,1,4);L=line(A,B);F=foot(P,L)',0).observations.points;check(fixed);
for(let i=0;i<=40;i++)check(sampleDrawing(source,i/40).observations.points);
assert.throws(()=>sampleDrawing('space();A=(0,0,0);B=(1,0,0);L=line(A,B);adjust(B,1,0,0,-1,1)',0),/degenerate/);
assert.throws(()=>sampleDrawing('space();A=(0,0,0);B=(1,0,0);M=mid(A,B);adjust(M,1,0,0,-1,1)',0),/fixed point/);
(async()=>{
 const engine=require('playwright').chromium,browser=await engine.launch({executablePath:process.env.CHROMIUM_PATH});
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'space-line-'));
 try{
  const file=path.join(dir,'line.svg');fs.writeFileSync(file,createRevision(source,{format:'interactive-svg'}).artifact);
  const page=await browser.newPage({viewport:{width:660,height:540}}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));await page.goto(pathToFileURL(file).href);
  const observe=()=>page.evaluate(()=>document.documentElement.mathDiagram.snapshot().observations.points);
  const before=await observe(),box=await page.locator('[data-adjust]').boundingBox();assert.ok(box);
  await page.mouse.move(box.x+box.width/2,box.y+box.height/2);await page.mouse.down();await page.mouse.move(box.x+box.width/2,box.y+box.height/2-40,{steps:5});await page.mouse.up();
  const after=await observe();assert.notDeepEqual(after.B,before.B);check(after);
  await page.keyboard.press('Home');assert.deepEqual(await observe(),before);
  await page.keyboard.press('ArrowUp');check(await observe());assert.notDeepEqual((await observe()).B,before.B);
  assert.deepEqual(errors,[]);console.log('PASS line projection samples, bounds, drag, keyboard and reset');
 }finally{await browser.close();fs.rmSync(dir,{recursive:true,force:true})}
})().catch(e=>{console.error(e);process.exitCode=1});
