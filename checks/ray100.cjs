const assert=require('node:assert/strict');
const {chromium}=require('../sdk/node_modules/playwright');
const sdk=require(require('node:path').resolve(process.argv[2]||'sdk'));
for(const op of ['angleBisector','externalBisector']){
 for(const [x,y] of [[-1,0],[0,0],[2,0],[2,3],[-1,-1]]){
  const s='A=(0,0);B=(1,0);C=('+x+','+y+');'+op+'(A,B,C)';
  const {observations,svg}=sdk.sampleDrawing(s,0);
  assert.equal(svg.includes('<line '),!!y||x>0);
  if(!y&&x<=0)continue;
  const [u,v]=Object.values(observations.points).at(-1);
  const a=Math.atan2(y,x)/2+(op==='angleBisector'?0:Math.PI/2);
  assert.ok(Math.abs(u*Math.sin(a)-v*Math.cos(a))<1e-8);
 }
}
const ref='A=(0,0);B=(1,0);edge=segment(A,B)\r\nC=mid(edge,A)';
const diag=sdk.diagnoseDrawing(ref);
assert.equal(diag.expected,'point');assert.equal(diag.actual,'shape');
assert.equal(diag.span.start,ref.lastIndexOf('edge'));
(async()=>{
 const browser=await chromium.launch();
 try{
  const page=await browser.newPage({offline:true,viewport:{width:640,height:360}});
  const s='A=(0,0);B=drag(2,0,-2,2,-1,1);P=ray(A,B,1.5,3);segment(A,P);view(-8,8,-4,4)';
  const r=sdk.createRevision(s,{format:'interactive-svg'});
  await page.goto('data:image/svg+xml;base64,'+Buffer.from(r.artifact).toString('base64'));
  const state=()=>page.evaluate(()=>document.documentElement.mathDiagram.snapshot().observations.points.P);
  const drag=async(x,y)=>{
   const b=await page.locator('.halo[data-link="P"]').boundingBox();
   await page.mouse.move(b.x+b.width/2,b.y+b.height/2);await page.mouse.down();
   await page.mouse.move(x,y,{steps:5});await page.mouse.up();
   return state();
  };
  assert.deepEqual(await drag(639,250),[6,0]);
  for(const x of [0,-2]){
   await page.evaluate(x=>document.documentElement.mathDiagram.setParameters({BX:x}),x);
   assert.deepEqual(await state(),[3*x,0]);
  }
  assert.deepEqual(await drag(620,130),[0,0]);
  console.log('PASS angle limits, reference span and projected ray clamps through reversal');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
