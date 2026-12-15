const assert=require('node:assert/strict');
const {chromium}=require('../sdk/node_modules/playwright');
const sdk=require(process.env.DDRAW_SDK||'../output/100/build/package');
const cases=['sphere(1)','torus(2,.7).u(0)','surface(x*y)','curve3(cos(t),sin(t),t).tube(.05)','gallery(trefoil)','cut(sphere(5),plane(2,1,2,9)).linked','cut(torus(2,.7),.38).linked','space();A=(1,2,3);B=(0,0,0);segment(A,B);names()','frenet(2*cos(t),2*sin(t),t,0,2*pi,0)'];
cases.push('surface(x*y).normal(1,.5,1).wireframe','curve3(cos(t),sin(t),.1*sin(3*t)).tube(.12,.05)','field3(-y,x,0).grid(3)','sliceBox(2,2,2,1,1,1,3)','sliceCylinder(2,0,4,2)','sweep3(0,1,4);O=(0,0,0);P=(1,t,t);segment(O,P);mark(P)','sphere(1).perspective(4,.2)');
(async()=>{
 const browser=await chromium.launch();
 try{
  const p=await browser.newPage({offline:true,viewport:{width:720,height:420}});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  cases.push('tangentPlane((x^2-y^2)/2,-2,2,-2,2,1,1,45,2)','level3(x^2+y^2+z^2,1,1.5,0,1)');
  for(const s of cases){
   // Observe the private camera after each real pointer update in a disposable copy.
   const {artifact}=sdk.createRevision(s,{format:'interactive-svg'});
   const probe=artifact.replace('camera.elevation=start.elevation+(e.clientY-start.y)/105;',m=>m+'window.trace.push({camera:{...camera}});').replace(/state\.camera\.elevation=drag\.state\.camera\.elevation\+dy\/105;|state\.el=drag\.el\+[dy]+\/1(?:05|10);?|state=start\.action==='phase'\?phaseAt\(x,y\):model\.drag\(x,y,state,t,start\);|state=\{\.\.\.state,camera:\{azimuth:azimuth-dx\/110,elevation:elevation\+dy\/105\}\};/g,
    match=>match+';window.trace.push(JSON.parse(JSON.stringify(state)));');
   assert.ok(probe!==artifact,s);
   await p.goto('data:image/svg+xml;base64,'+Buffer.from(probe).toString('base64'));
   await p.evaluate(()=>window.trace=[]);
   await p.keyboard.down('Shift');
   await p.mouse.move(65,20);await p.mouse.down();
   await p.mouse.move(80,25);await p.mouse.move(140,25);
   await p.mouse.move(140,400,{steps:10});
   await p.mouse.up();
   await p.mouse.move(140,400);await p.mouse.down();
   await p.mouse.move(140,25,{steps:10});await p.mouse.up();
   await p.mouse.move(140,400);await p.mouse.down();await p.mouse.move(140,25,{steps:10});await p.mouse.up();
   await p.keyboard.up('Shift');
   const trace=await p.evaluate(()=>window.trace);
   const angles=trace.map(({camera,az,el,yaw,tilt})=>[camera?.azimuth??az??yaw,camera?.elevation??el??tilt]).filter((a,i,r)=>!i||a[0]!==r[i-1][0]||a[1]!==r[i-1][1]);
   assert.ok(angles.length>=22&&angles.every(a=>a.every(Number.isFinite)),s+JSON.stringify(trace[0]).slice(0,100));
   assert.ok(angles[1][0]<angles[0][0],s);
   const step=angles[2][1]-angles[1][1];
   assert.ok(step>0&&angles[11][1]>Math.PI/2,s);
   for(let i=2;i<=31;i++)assert.ok(Math.abs(angles[i][1]-angles[i-1][1]-(i<=11?step:-step))<1e-5,s+' '+i+JSON.stringify(angles.map(a=>a[1].toFixed(2))));
   assert.ok(angles.at(-1)[1]<-Math.PI/2,s);
   const params=({camera,az,el,yaw,tilt,...rest})=>rest;
   for(const state of trace)assert.deepEqual(params(state),params(trace[0]));
   assert.deepEqual(errors,[]);
   console.log(s,'passed');
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack.slice(0,320));process.exitCode=1});
