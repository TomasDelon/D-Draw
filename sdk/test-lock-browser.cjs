const assert=require('node:assert/strict');
const {generateDiagram}=require('./generation.cjs');
const {readStudy}=require('./studies.cjs');
const engine=require('playwright')[process.env.STUDIO_BROWSER||'chromium'];
const path=require('node:path');
const {pathToFileURL}=require('node:url');
async function run(){
 const browser=await engine.launch({executablePath:engine.name()==='chromium'?process.env.CHROMIUM_PATH:undefined});
 try{
  const page=await browser.newPage({viewport:{width:720,height:540}});
  await page.route(/^https?:/,r=>r.abort());
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const snapshot=()=>page.evaluate(()=>document.documentElement.mathDiagram.snapshot().observations.points);
  const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' vs '+b);
  const arc=(p,start,end)=>{
   const a=Math.atan2(p[1],p[0])*180/Math.PI;
   const angle=a<start-.00001?a+360:a;
   assert.ok(angle>=start-.00001&&angle<=end+.00001,angle+' outside arc');
  };
  const checks={
   'chord-slope':({P,Q})=>close(Q[0]-P[0],1.2),
   'cubic-rate':({P})=>close(P[0],1),limit:({P})=>close(P[0],0),
   polarization:({P:[x,y]})=>close((x/3)**2+y*y,1),
   range:({P:[x,y]})=>close(y,(3-x)/6+2*(1-(x/3)**2)),
   fall:({P:[x,y]})=>{close(x,0);assert.ok(y>=.15&&y<=3.15)},
   shadow:({P})=>arc(P,15,75),couple:({P})=>arc(P,45,135),
   bearing:({P})=>arc(P,10,110),rocker:({P})=>arc(P,155,205),
   thales:({P})=>arc(P,32,148),chord:({B})=>arc(B,40,154),
   bow:({P:[x,y]})=>close(y,2*(x-4*(x/3)**3)),
   lissajous:({P:[x,y]})=>close((3*x/3-4*(x/3)**3)**2,4*(y/2)**2*(1-(y/2)**2)),
   beats:({P:[x,y]})=>close((1-8*(x/2)**2+8*(x/2)**4)**2,1-(3*y/2-4*(y/2)**3)**2),
   orbit:({P:[x,y]})=>close((x/2.5)**2+(y/1.5)**2,1),
   flight:({P:[x,y]})=>close(y,2.5*(1-(x/3)**2)),
   pendulum:({P:[x,y]})=>{close(Math.hypot(x,y-1),3);assert.ok(Math.abs(x)<1.268&&y<0)},
   inversion:({P,Q})=>{close(P[1],1.2);close(Math.hypot(...P)*Math.hypot(...Q),4)},
   spring:({P})=>close(P[1],0),bishop:({P})=>close(P[0],0),lens:({P})=>close(P[0],-3),
   'figure-eight':({P:[x,y]})=>close(y*y,16*(x/3)**2*(1-(x/3)**2)),
   symmetric:({P,Q})=>close(P[0],-Q[0]),even:({P,Q})=>close(P[1],Q[1]),
   altitude:({C,H})=>close(H[0],C[0])
  };
  for(const [key,check] of Object.entries(checks)){
   const url=process.argv[2]?pathToFileURL(path.resolve(process.argv[2],'drawings/light/'+key+'-interactive.svg')).href:
    'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(generateDiagram(readStudy(key),{format:'interactive-svg'}).svg);
   await page.goto(url);
   const handles=page.locator('#canvas .halo');
   await handles.first().waitFor({state:'attached',timeout:5000});
   for(let i=0;i<await handles.count();i++){
    const box=await handles.nth(i).boundingBox(),x=box.x+box.width/2,y=box.y+box.height/2;
    const before=await snapshot();
    check(before);
    await page.mouse.move(x,y);await page.mouse.down();
    let moved=false;
    for(const [dx,dy] of [[-60,-85],[135,80],[-190,120],[50,-160]]){
     await page.mouse.move(x+dx,y+dy,{steps:4});
     await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
     const now=await snapshot();
     check(now);
     if(JSON.stringify(now)!==JSON.stringify(before))moved=true;
    }
    await page.mouse.up();
    assert.ok(moved,key+' frozen handle '+i);
   }
   if(key==='orbit'){
    const message=await page.evaluate(()=>{
     const api=document.documentElement.mathDiagram;
     api.setParameters({PX:0,PY:1.5});
     try{api.setParameters({PX:0,PY:0})}catch(e){return e.message}
    });
    assert.match(message,/locked trajectory/);
    await page.locator('[data-control="P"]').first().press('ArrowRight');
    const changed=await snapshot();check(changed);
    assert.ok(changed.P[0]>0);
   }
   console.log('PASS',key);
  }
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
