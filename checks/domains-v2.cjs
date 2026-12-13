const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const engine=require('../sdk/node_modules/playwright')[process.env.STUDIO_BROWSER||'chromium'];
async function run(){
 const browser=await engine.launch({executablePath:engine.name()==='chromium'?process.env.CHROMIUM_PATH:undefined});
 try{
  const page=await browser.newPage({viewport:{width:720,height:540}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route(/^https?:/,r=>r.abort());
  const snapshot=()=>page.evaluate(()=>document.documentElement.mathDiagram.snapshot().observations.points);
  const close=(x,y)=>assert.ok(Math.abs(x-y)<1e-6,x+' != '+y);
  const cases=[
   ['07','P',[.5,.5],[1,-1],({P:[x,y],H})=>{close(5*(y+1),3*(x+2));assert.ok(x>=-2&&x<=3);close(x,H[0]);close(H[1],0)}],
   ['08','P',[0,3],[0,-3],({P:[x,y],H})=>{close(x*x+y*y,9);assert.ok(y>=-1e-8);close(H[0],x);close(H[1],0)}],
   ['09','C',[0,2],[0,1.9],({C:[x,y],G})=>{close(y,2);assert.ok(x>=-3&&x<=3);close(G[0],x/3);close(G[1],2/3)}],
   ['10','C',[2,2],[1,0],({C:[x,y],H})=>{close(x,H[0]);close(x*(3-x),y*H[1])}]
  ];
  let count=0;
  for(const [key,id,good,bad,check] of cases){
   await page.goto(pathToFileURL(path.resolve(process.argv[2],'drawings/light/case-'+key+'-interactive.svg')).href);
   const handle=page.locator('[data-control="'+id+'"]').first();
   await handle.waitFor({state:'attached'});
   const set=pair=>page.evaluate(({id,pair})=>{
    try{document.documentElement.mathDiagram.setParameters({[id+'X']:pair[0],[id+'Y']:pair[1]})}
    catch(e){return e.message}
   },{id,pair});
   assert.equal(await set(good),undefined);
   const start=await snapshot();
   check(start);
   assert.match(await set(bad),/outside domain/);
   assert.deepEqual(await snapshot(),start);
   const seen=new Set();
   for(const direction of ['Right','Up','Down','Left']){
    for(let i=0;i<5;i++){
     await handle.press('Arrow'+direction);
     const state=await snapshot();check(state);count++;seen.add(JSON.stringify(state[id]));
    }
   }
   assert.ok(seen.size>2,key+' arrow movement');
   const b=await page.locator('#canvas .halo').first().boundingBox();
   await page.mouse.move(b.x+b.width/2,b.y+b.height/2);
   await page.mouse.down();
   for(let i=0;i<24;i++){
    await page.mouse.move(360+339*Math.cos(i*.8),270+235*Math.sin(i*.8));
    await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
    check(await snapshot());count++;
   }
   await page.mouse.up();
  }
  assert.deepEqual(errors,[]);
  console.log('PASS',engine.name(),count,'keyboard and drag states,',cases.length,'rejected edits preserved state');
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
