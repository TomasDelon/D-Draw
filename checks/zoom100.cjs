const assert=require('node:assert/strict');
const {chromium}=require('../sdk/node_modules/playwright');
const sdk=require(process.env.DDRAW_SDK||'../output/100/build/package');
const cases=['sphere','A=drag(1,2);B=(0,0);segment(A,B)','space();A=(1,2,3);B=(0,0,0);segment(A,B)','cut(sphere(2),1)','cut(torus(2,.7),.38).linked','cut(sphere(5),plane(2,1,2,9)).linked','surface(x*y)','curve3(cos(t),sin(t),t).tube(.05)','fn(sin(x))','complexMap(log,1)','tangentPlane(x*y,-2,2,-2,2,1,1,45,2)','gallery(trefoil)','gallery(roots-unity)'];
cases.push('plot(cos(t),sin(t),0,2*pi);axes()','field3(-y,x,0).grid(3)','sliceBox(2,2,2,1,1,1,3)','sliceCylinder(2,0,4,2)','sweep3(0,1,4);O=(0,0,0);P=(1,t,t);segment(O,P);mark(P)','sphere(1).perspective(4,.2)');
cases.push('model();G=graph(x*y,-2,2);show(G)','model();G=grid(4);show(G)');
(async()=>{
 const browser=await chromium.launch();
 try{
  const p=await browser.newPage({offline:true,viewport:{width:720,height:420},hasTouch:true});
  const cdp=await p.context().newCDPSession(p);
  const touch=(type,xs)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:xs.map((x,id)=>({x,y:180,id}))});
  const settle=()=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  const get=()=>p.evaluate(()=>document.documentElement.mathDiagram?.snapshot?.()?.viewport?.zoom?1/document.documentElement.mathDiagram.snapshot().viewport.zoom:(document.querySelector('#md-viewport')||document.documentElement).viewBox.baseVal.width);
  for(const s of cases){
   const svg=sdk.createRevision(s,{format:'interactive-svg'}).artifact;
   await p.goto('data:image/svg+xml;base64,'+Buffer.from(svg).toString('base64'));await settle();
   const initial=await get();
   for(const max of [true,false]){
    const target=max?4:.5;
    const verify=async method=>{await settle();const zoom=initial/await get();assert.ok(Math.abs(zoom-target)<1e-4,s+' '+method+' '+zoom)};
    const near=[300,320],far=[130,490];
    await touch('touchStart',max?near:far);await settle();await touch('touchMove',max?far:near);await settle();await touch('touchEnd',[]);
    await verify('pinch');
    await p.keyboard.press(max?'=':'-');await verify('keyboard');
    await p.mouse.move(360,180);await p.mouse.wheel(0,max?-3000:3000);await verify('wheel');
   }
   console.log('PASS',s);
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e.message.slice(0,200));process.exitCode=1});
