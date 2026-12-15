const assert=require('node:assert/strict');
const {chromium}=require('../sdk/node_modules/playwright');
const sdk=require(process.env.DDRAW_SDK||'../sdk');
const path=require('node:path');
(async()=>{
 const browser=await chromium.launch();
 try{
  const page=await browser.newPage({offline:true,viewport:{width:720,height:450}});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const guard='O=(0,0);P=drag(3,1,-6,6,-6,6);outside(P,O,2);inside(P,O,5);halfplane(P,0,1,0);circle(O,2);segment(O,P);view(-6,6,-6,6)';
  const tint='style(glass,fill=linear(blue,gold),opacity=.32,width=2,join=round);paint(primary,glass);A=(0,0);B=(3,0);C=drag(1,3);triangle(A,B,C).rounded;move(C,2,2)';
  const once='A=(0,0);B=(4,0);P=slide(A,B,0);segment(A,P);move(P,1);during(P,.25,.75,linear);once();time(4)';
  await page.goto(require('node:url').pathToFileURL(path.resolve('sdk/output/studio/index.html')).href);
  const composed=require('../sdk/examples/verification/composition.json')
  for(const [input,format] of [[composed.Linked,'interactive-svg'],[composed.Contact,'interactive-svg'],[composed.Section,'interactive-svg'],[composed.Depth,'interactive-svg'],[composed.Projection,'animated-svg'],['model();G=graph(x*y,-2,2);P=point(G,1,.6);T=tangentPlane(G,P);show(G,T,P)','interactive-svg'],['cut(sphere(1),.6).linked.marker(25)','interactive-svg'],['math(.5,.12,"A=[[2,0],[0,1/2]]");plot(x^2,-1,1)','interactive-svg'],['sweep3(.5,2,3);P=(0,1/sqrt(t),0);mark(P);path(cos(u),sin(u)/sqrt(t),0,0,2*pi);field(2*x,2*t*y,-1,1,-1,1,7,7)','animated-svg'],['P=(.45,1.75).hide;note(P,x=a,right);plot(x^2,-1,1)','interactive-svg'],['surface(implicit,x^2+y^2+z^2,1,1.5,0,1)','interactive-svg'],['fn(sinc(x)^2).tangent(0)','interactive-svg'],['sliceBox(2,2,2,1,1,1,3)','interactive-svg'],[guard,'interactive-svg'],[tint,'interactive-svg'],[once,'animated-svg'],['f(x)=x^2;fn(f(x))','static-svg']]){
   const result=await page.evaluate(a=>window.dd.compile(...a),[input,format,'dark']);
   assert.ok(result.svg===sdk.createRevision(input,result.options).artifact,input);
  }
  const open=async(input,format='interactive-svg')=>{
   const r=sdk.createRevision(input,{format});
   await page.goto('data:image/svg+xml;base64,'+Buffer.from(r.artifact).toString('base64'));
  };
  for(const src of ['sliceBox(2,2,2,1,1,1,3)','sliceCylinder(2,0,4,2)']){
   await open(src);
   const snapshot=()=>page.evaluate(()=>document.documentElement.mathDiagram.snapshot());
   const drag=async(x,y,u,v)=>{
    await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(u,v,{steps:5});await page.mouse.up();
   };
   const start=await snapshot(),layer=page.locator('[data-lab]'),first=await layer.innerHTML();
   await drag(30,75,110,180);
   assert.notEqual(await layer.innerHTML(),first);
   assert.deepEqual((await snapshot()).observations,start.observations);
   await page.keyboard.press('Home');
   const [x,y]=await page.evaluate(()=>{const root=document.documentElement;const [x,y]=root.mathDiagram.snapshot().handles[0].at;const p=new DOMPoint(x,y).matrixTransform(root.getScreenCTM());return [p.x,p.y]});
   await drag(x,y,x+135,y-100);
   assert.notEqual((await snapshot()).observations.offset,start.observations.offset);
   await page.keyboard.press('Home');
   assert.deepEqual((await snapshot()).observations,start.observations);
  }
  await open('field3(-y,x,0).grid(3).seed(1,0,0)');
  const field=()=>page.locator('[data-field]').innerHTML();
  const first=await field();
  await page.mouse.move(110,110);await page.mouse.down();
  await page.mouse.move(220,380,{steps:8});await page.mouse.up();
  const settle=()=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  await settle();assert.ok(await field()!==first);
  await page.keyboard.press('Home');await settle();assert.ok(await field()===first);
  const view=()=>page.evaluate(()=>document.documentElement.getAttribute('viewBox'));
  const box0=await view();await page.mouse.wheel(0,-150);await settle();assert.notEqual(await view(),box0);
  for(const [op,id] of [['mid(A,B)','M'],['rotate(A,90,B)','Q']]){
   const src='A=drag(0,0,-4,4,-4,4);B=(2,0);'+id+'='+op+';drive('+id+');segment(A,B);view(-5,5,-5,5)';
   await open(src);
   const target=await page.locator('.halo[data-link="'+id+'"]').boundingBox({timeout:2000});
   const x=target.x+target.width/2,y=target.y+target.height/2;
   await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x+30,y-25,{steps:5});await page.mouse.up();
   const points=await page.evaluate(()=>document.documentElement.mathDiagram.snapshot().observations.points);
   assert.notDeepEqual(points.A,[0,0]);assert.deepEqual(points.B,[2,0]);
   const [u,v]=points.A;
   const expected=id==='M'?[(u+2)/2,v/2]:[2-v,u-2];
   assert.ok(Math.hypot(...points[id].map((n,i)=>n-expected[i]))<1e-7);
  }
  await open(guard);
  const marker=page.locator('.halo');
  const box=await marker.boundingBox();
  await page.mouse.move(box.x+box.width/2,box.y+box.height/2);await page.mouse.down();
  for(const [x,y] of [[5,225],[700,400],[700,20]]){
   await page.mouse.move(x,y);
   const [u,v]=await page.evaluate(()=>document.documentElement.mathDiagram.snapshot().observations.points.P);
   const d=Math.hypot(u,v);
   assert.ok(v>=-1e-8&&d>=2-1e-8&&d<=5+1e-8);
   if(x===5)assert.ok(u>0&&Math.abs(d-2)<1e-6,JSON.stringify([u,v]));
  }
  await page.mouse.up();
  await open(tint);
  const fill=()=>page.locator('polygon').last().evaluate(n=>getComputedStyle(n).fill);
  assert.match(await fill(),/url/);
  const b=await marker.boundingBox();
  await page.mouse.move(b.x+b.width/2,b.y+b.height/2);await page.mouse.down();await page.mouse.move(350,150);await page.mouse.up();
  assert.match(await fill(),/url/);
  await open(once,'animated-svg');
  const positions=await page.evaluate(()=>{
   const root=document.documentElement;root.pauseAnimations();
   const p=[...root.querySelectorAll('circle')].find(n=>n.querySelector('animate[attributeName=cx]'));
   return [0,1,2,3,4,8].map(t=>{root.setCurrentTime(t);return p.cx.animVal.value});
  });
  assert.equal(positions[0],positions[1]);assert.ok(positions[1]<positions[2]&&positions[2]<positions[3]);
  assert.equal(positions[3],positions[5]);assert.deepEqual(errors,[]);
  console.log('Studio parity, bounded drag, persistent paint and one-way playback passed');
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack.slice(0,500));process.exitCode=1});
