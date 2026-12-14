const assert=require('node:assert/strict');
const path=require('node:path');
const {chromium}=require('../sdk/node_modules/playwright');
const sdk=require(path.resolve(process.argv[2]||'sdk'));
(async()=>{
 const browser=await chromium.launch();
 try{
  const p=await browser.newPage({offline:true,viewport:{width:720,height:360},hasTouch:true});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  const open=async(input,profile)=>{
   const {svg}=sdk.generateDiagram(input,{format:'interactive-svg',profile});
   await p.goto('data:image/svg+xml;base64,'+Buffer.from(svg).toString('base64'));
   await p.evaluate(()=>document.documentElement.focus());
  };
  const screen=(x,y)=>p.evaluate(([x,y])=>{
   const point=new DOMPoint(x,y).matrixTransform(document.documentElement.getScreenCTM());
   return [point.x,point.y];
  },[x,y]);
  const settle=()=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  const root=key=>p.evaluate(k=>document.documentElement.getAttribute(k),key);
  const drag=async(a,b,action)=>{
   await p.mouse.move(...a);await p.mouse.down();
   if(action)assert.equal(await root('data-gesture'),action);
   await p.mouse.move(...b,{steps:5});await p.mouse.up();await settle();
  };
  for(const input of ['A=drag(0,0);B=(1,1);segment(A,B)','tangent(sin,0)','project(3,4,1,0)']){
   await open(input);
   const inner=p.locator('#canvas');
   await inner.waitFor();
   await p.mouse.move(272,160);
   await p.mouse.wheel(0,-300);await settle();
   await p.waitForFunction(()=>document.querySelector('#canvas').viewBox.baseVal.width<640,null,{timeout:1500});
   console.log('PASS empty-space zoom',input);
  }
  for(const sign of [-1,1]){
   await open('cut(sphere(5),plane(2,1,2,'+sign*9+')).linked.inverse');
   const anchor=await screen(644,180);
   await p.mouse.move(...anchor);await p.mouse.wheel(0,-270);await settle();
   assert.ok(Math.abs((await screen(644,180))[0]-anchor[0])<.01);
   await p.keyboard.down('Alt');await drag(anchor,[anchor[0]-40,180]);await p.keyboard.up('Alt');
   assert.equal(Number(await root('data-height')),sign*3);
   await drag(await screen(644,180),await screen(620,180));
   assert.ok(Math.abs(Number(await root('data-height'))-sign*4)<.001);
  }
  console.log('PASS anchored zoom, pan, inverse radius drag on both hemispheres');
  for(const [source,selector,action] of [
   ['waves(1,0,odd(4))','circle[r="4.5"]','phase'],
   ['frenet(2*cos(t),2*sin(t),t,0,2*pi,0)','circle[r="7"]','point'],
   ['tangentPlane((x^2-y^2)/2,-2,2,-2,2,1,1,45,2)','circle[r="7"]','point']
  ]){
   await open(source);
   await p.keyboard.press('+');
   const point=()=>p.locator(selector).first().evaluate(c=>[c.cx.baseVal.value,c.cy.baseVal.value]);
   const a=await point();
   await drag(await screen(...a),source.startsWith('frenet')?await screen(433.54,241.98):await screen(a[0]-29,a[1]-38),action);
   const b=await point();
   assert.ok(Math.hypot(a[0]-b[0],a[1]-b[1])>3,source);
   assert.equal(await root('data-gesture'),null);
   await p.keyboard.press('Home');assert.deepEqual(await point(),a);
   console.log('PASS zoomed direct manipulation',source);
  }
  const input='frenet(2*cos(t),2*sin(t),t,0,2*pi,0)';
  await open(input);
  const client=await p.context().newCDPSession(p);
  const touch=(type,xs)=>client.send('Input.dispatchTouchEvent',{type,touchPoints:xs.map((x,id)=>({x,y:180,id}))});
  const image=()=>p.locator('[data-lab]').innerHTML();
  const first=await image();
  await touch('touchStart',[270,450]);await touch('touchMove',[180,540]);await touch('touchEnd',[]);
  assert.equal(Number((await root('viewBox')).split(' ')[2]),360);
  assert.ok(first===await image());
  await drag([80,70],[127,100],'orbit');assert.ok(first!==await image());
  await open(input,{interaction:{zoom:false}});
  await p.keyboard.press('+');await p.mouse.wheel(0,-300);await settle();
  assert.equal(await root('viewBox'),'0 0 720 360');
  assert.deepEqual(errors,[]);
  console.log('PASS two-finger pinch, release, orbit and disabled zoom');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
