const assert=require('node:assert/strict');
const path=require('node:path');
const {chromium}=require('../sdk/node_modules/playwright');
const target=path.resolve(process.argv[2]||'sdk');
const {readStudy}=require(path.join(target,'studies.cjs'));
const {generateDiagram,sampleDrawing}=require(target);
const drags={
 'cycle-local-saddle':[606,73,578,101],
 'cycle-local-wave':[634,90,580,105],
 'cycle-maplab-collapse':[540,106,611,177],
 'cycle-maplab-square':[244,146,211,114],
 'physicslab-pendulum':[226,183,170,231],
 'physicslab-damped-pendulum':[226,183,170,231],
 'physicslab-critical-angle':[411,180,505,180],
 'physicslab-reversed-media':[411,180,505,180],
 'physicslab-odd-harmonics':[303,169,510,169],
 'physicslab-beats':[303,169,510,169],
 'cycle-level-cassini':[423,165,360,165],
 'cycle-level-quartic-cut':[167,149,167,112],
 'sine-jet':[360,180,467,160]
};
(async()=>{
 const browser=await chromium.launch();
 try{
  const p=await browser.newPage({offline:true});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  const open=svg=>p.goto('data:image/svg+xml;base64,'+Buffer.from(svg).toString('base64'));
  for(const [key,[x,y,u,v]] of Object.entries(drags)){
   const s=readStudy(key);
   for(const [width,theme] of [[365,'light'],[720,'dark']]){
    const scale=width/720;
    await p.setViewportSize({width,height:Math.ceil(width/2)});
    await open(generateDiagram(s,{theme,format:'interactive-svg'}).svg);
    const state=()=>p.locator('[data-lab]').innerHTML();
    const before=await state();
    await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
    await p.mouse.move(x*scale,y*scale);await p.mouse.down();
    await p.mouse.move(u*scale,v*scale,{steps:4});
    await p.mouse.up();
    assert.ok(before!==await state(),key+' direct drag at '+width);
    await p.keyboard.press('Home');assert.ok(before===await state(),key+' reset');
    if(key==='cycle-local-saddle'){
     await p.keyboard.press('g');assert.ok(before!==await state(),'G stage '+width);
     await p.keyboard.press('Home');
     await p.keyboard.down('Shift');await p.mouse.move(220*scale,70*scale);await p.mouse.down();
     await p.mouse.move(220*scale,310*scale,{steps:5});await p.mouse.up();await p.keyboard.up('Shift');
     assert.ok(before!==await state(),'orbit '+width);await p.keyboard.press('Home');
    }
    await p.keyboard.press('Space');await p.waitForFunction(()=>Number(document.documentElement.dataset.phase)>0,null,{timeout:3500});
    await p.keyboard.press('Space');
    const paused=await state();await p.waitForTimeout(70);assert.ok(paused===await state(),key+' pause');
    assert.deepEqual(errors,[]);
   }
   console.log('PASS',key);
  }
  const s='complexMap(sqrt,1,0,1,pi,continuation)';
  await open(generateDiagram(s,{format:'animated-svg'}).svg);
  const position=await p.evaluate(()=>{
   const root=document.documentElement;
   root.pauseAnimations();root.setCurrentTime(7);
   return [...root.querySelectorAll('[data-fps]>g[visibility]')].filter(g=>getComputedStyle(g).visibility==='visible').map(g=>g.querySelector('set')!==null);
  });
  assert.deepEqual(position,[true]);
  assert.ok(sampleDrawing(s,1).observations.image[0]<0);
  console.log('PASS final sheet at seven seconds');
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack.slice(0,380));process.exitCode=1});
