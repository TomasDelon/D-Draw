const assert=require('node:assert/strict');
const engine=require('playwright')[process.env.STUDIO_BROWSER||'chromium'];
const {createRevision,recoverRevision,generateDiagram,sampleDrawing}=require('./index.cjs');
const sources=['cut(sphere(1),.38).gallery','cut(sphere(1),z=.38)'];
const url=svg=>'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
(async()=>{
 const browser=await engine.launch({executablePath:engine.name()==='chromium'?process.env.CHROMIUM_PATH:undefined});
 try{
 const studio=await browser.newPage({offline:true});
 await studio.goto('file://'+__dirname+'/output/studio/index.html');
 const p=await browser.newPage({offline:engine.name()!=='webkit',viewport:{width:630,height:537}});
 const errors=[];
 await p.route(/^https?:/,route=>route.abort());
 p.on('pageerror',err=>errors.push(err.message));
 for(const source of sources){
 for(const theme of ['dark','light'])for(const format of ['static-svg','interactive-svg','animated-svg']){
  const result=await studio.evaluate(({source,format,theme})=>window.dd.compile(source,format,theme),{source,format,theme});
  const expected=createRevision(source,result.options);
  assert.ok(result.svg===expected.artifact,theme+' '+format+' mismatch');
  assert.equal(recoverRevision(result.portable).manifest.source.input,source);
 }
 const render=format=>generateDiagram(source+'.radius',{theme:'dark',format}).svg;
 const state=()=>p.evaluate(()=>{
  const radius=document.querySelector('[data-radius]').parentNode;
  return [radius.transform.animVal.getItem(0).matrix.a,radius.parentNode.transform.animVal.getItem(0).matrix.f];
 });
 await p.goto(url(render('static-svg')));
 const initial=await state();
 await p.goto(url(render('interactive-svg')));
 assert.deepEqual(await state(),initial);
 await p.keyboard.press('ArrowUp');
 assert.ok((await state())[1]<initial[1]);
 await p.keyboard.press('Home');
 assert.deepEqual(await state(),initial);
 const bounds=()=>p.evaluate(()=>{
  const rect=e=>e.getBoundingClientRect();
  const plane=rect(document.querySelector('polygon'));
  const sphere=rect(document.querySelector('circle[fill^="url"]'));
  const equation=document.querySelector('[data-tex]')?.getBoundingClientRect()||{bottom:0};
  return {x:sphere.x+sphere.width/2,y:sphere.y+sphere.height/2,
   fits:plane.top>equation.bottom&&plane.bottom<innerHeight,width:sphere.width};
 });
 const center=await bounds();
 for(let i=0;i<24;i++){
  await p.keyboard.press('Shift+ArrowUp');
  const box=await bounds();
  assert.ok(box.fits,'clipped plane at step '+i);
  assert.ok(Math.hypot(box.x-center.x,box.y-center.y)<.1);
 }
 await p.keyboard.press('Home');
 await p.keyboard.press('=');
 assert.ok((await bounds()).width>center.width);
 await p.keyboard.press('Home');
 await p.mouse.move(center.x,center.y+initial[1]*1.5);
 await p.mouse.down();
 await p.mouse.move(center.x,center.y+initial[1]*1.5+30,{steps:5});
 await p.mouse.up();
 assert.ok(Math.abs((await state())[1]-initial[1]-20)<.01);
 await p.goto(url(render('animated-svg')));
 for(const phase of [0,.125,.25,.5,.75,1,Math.acos(.38)/(2*Math.PI)*-1+1]){
  await p.evaluate(t=>{document.documentElement.pauseAnimations();document.documentElement.setCurrentTime(t*6)},phase);
  const [radius,y]=await state();
  const {observations:o}=sampleDrawing(source,phase);
  assert.ok(Math.abs(radius-o.radius)<.001&&Math.abs(y+100*Math.cos(.35)*o.height)<.1,'phase '+phase);
 }
 assert.deepEqual(errors,[]);
 console.log('PASS',source);
 }
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
