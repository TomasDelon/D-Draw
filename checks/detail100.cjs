const assert=require('node:assert/strict');
const {chromium}=require('../sdk/node_modules/playwright');
const sdk=require(process.env.DDRAW_SDK||'../output/100/build/package');
const cases=['sphere(1)','torus(2,.7).u(0)','surface(x*y)','curve3(cos(t),sin(t),t).tube(.05)','gallery(trefoil)','cut(sphere(5),plane(2,1,2,9)).linked','cut(torus(2,.7),.38).linked','space();A=(1,2,3);B=(0,0,0);segment(A,B);names()','frenet(2*cos(t),2*sin(t),t,0,2*pi,0)'];
(async()=>{
 const browser=await chromium.launch();
 try{
  const p=await browser.newPage({offline:true,viewport:{width:720,height:420}});
  const snap=()=>p.evaluate(async()=>{
   await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
   const node=document.querySelector('[data-original],[data-body],[data-lab],#md-art')||document.documentElement;
   const paths=[...node.querySelectorAll('path[d]')];
   return {edges:paths.filter(n=>n.hasAttribute('data-mesh')).reduce((n,p)=>n+(p.getAttribute('d').match(/M/g)||[]).length,0),
    d:paths.reduce((sum,n)=>sum+(n.getAttribute('d').match(/M/g)||[]).length,0),
    strokes:[...new Set(paths.map(n=>getComputedStyle(n).strokeWidth))].sort(),
    labels:[...node.querySelectorAll('text')].map(n=>n.textContent).sort(),
    height:document.documentElement.getAttribute('data-height')};
  });
  for(const s of cases){
   const {artifact}=sdk.createRevision(s,{format:'interactive-svg'});
   await p.goto('data:image/svg+xml;base64,'+Buffer.from(artifact).toString('base64'));
   await p.mouse.move(70,80);
   const start=await snap();
   await p.keyboard.down('Shift');await p.mouse.down();
   const click=await snap();assert.deepEqual(click,start);
   await p.mouse.move(145,280,{steps:5});const held=await snap();
   await p.mouse.up();await p.keyboard.up('Shift');const released=await snap();
   assert.deepEqual(held,released);
   assert.deepEqual(start.labels,held.labels);assert.deepEqual(start.strokes,held.strokes);
   if(!s.startsWith('cut('))assert.equal(start.d,held.d);
   assert.equal(start.edges,held.edges);assert.equal(start.height,held.height);
   console.log(s,start.d,held.d);
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack.slice(0,420));process.exitCode=1});
