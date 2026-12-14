const assert=require('node:assert/strict');
const path=require('node:path');
const {chromium}=require('../sdk/node_modules/playwright');
const sdk=require(path.resolve(process.argv[2]||'sdk'));
(async()=>{
 const b=await chromium.launch();
 try{
  const p=await b.newPage({offline:true,viewport:{width:720,height:360}});
  for(const [input,selector,action,dx,dy] of [
   ['frenet(2*cos(t),2*sin(t),t,0,2*pi,0)','circle[r="7"]','point',12,18],
   ['tangentPlane((x^2-y^2)/2,-2,2,-2,2,1,1,45,2)','circle[r="7"]','point',-29,-38],
   ['waves(1,0,odd(4))','circle[r="4.5"]','phase',-24,-36],
   ['level3(x^2+y^2+z^2,1,1.3,0.6,0.95)','path[stroke-width="0"]','height',0,-20]
  ]){
   const {svg}=sdk.generateDiagram(input,{format:'interactive-svg'});
   await p.goto('data:image/svg+xml;base64,'+Buffer.from(svg).toString('base64'));
   const [x,y]=await p.locator(selector).first().evaluate(el=>{
    const box=el.getBoundingClientRect();
    el.setAttribute(el.localName==='circle'?'r':'stroke-width','3.8');
    return [box.x+box.width/2,box.y+box.height/2];
   });
   await p.mouse.move(x,y);await p.mouse.down();
   assert.equal(await p.locator('svg:root').getAttribute('data-gesture'),action,input);
   const snapshot=()=>p.evaluate(()=>document.documentElement.mathDiagram.snapshot());
   const before=await snapshot();
   await p.mouse.move(x+dx,y+dy,{steps:4});await p.mouse.up();
   const after=await snapshot();
   const a=after.observations;
   assert.notDeepEqual(a,before.observations);
   if(input.startsWith('frenet')){
    const t=a.parameter;
    assert.ok(t>0&&t<=2*Math.PI);
    assert.deepEqual(a.point,[2*Math.cos(t),2*Math.sin(t),t]);
   }
   if(input.startsWith('tangentPlane'))assert.deepEqual(a.point,[a.u,a.v,(a.u*a.u-a.v*a.v)/2]);
   if(action==='height')assert.ok(a.height>before.observations.height);
   await p.keyboard.press('Home');
   assert.deepEqual((await snapshot()).observations,before.observations);
   console.log('PASS restyled handle',input);
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
