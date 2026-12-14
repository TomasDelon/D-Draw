const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {chromium}=require('../sdk/node_modules/playwright');
const sdk=require(path.resolve(process.argv[2]||'sdk'));
const out=path.resolve(process.argv[3]||'output/signals');
fs.mkdirSync(out,{recursive:true});
const drawings={
 extrema:'derivative(x^3-3*x,-2.08,2.08).extrema().details()',
 derivative:'derivative((x^3-3*x)/2,-2.2,2.2).details()',
 normal:'gaussian(0,1).symbols()',
 area:'gaussian(0,1,1).details()',
 rose:'polar(cos(3*t)).symbols()',
 beats:'oscillation(cos(t/2),7*t/2,15)',
 decay:'oscillation(exp(-t/6),3*t,15)'
};
(async()=>{
 const b=await chromium.launch();
 try{
  const p=await b.newPage({offline:true});
  const errors=[];
  const studio=await b.newPage({offline:true});
  await studio.goto(require('node:url').pathToFileURL(path.resolve('sdk/output/studio/index.html')).href);
  studio.on('pageerror',e=>errors.push(e.message));
  p.on('pageerror',e=>errors.push(e.message));
  for(const [key,input] of Object.entries(drawings)){
   if(process.argv[4]&&key!==process.argv[4])continue;
   fs.writeFileSync(path.join(out,key+'.dd'),input+'\n');
   for(const [width,theme] of [[720,'dark'],[360,'light']]){
    const k=width/720;
    await p.setViewportSize({width,height:width/2});
    for(const format of ['static','animated','interactive']){
     const r=sdk.createRevision(input,{theme,format:format+'-svg'});
     const svg=sdk.shareRevision(r.manifest,r.artifact);
     assert.equal(sdk.recoverRevision(svg).manifest.source.input,input);
     assert.equal(await studio.evaluate(async s=>(await window.dd.recover(s)).input,svg),input);
     fs.writeFileSync(path.join(out,key+'-'+theme+'-'+format+'.svg'),svg);
     await p.goto('data:image/svg+xml;base64,'+Buffer.from(svg).toString('base64'));
     assert.equal(await p.locator('parsererror').count(),0);
     if(format==='static')await p.screenshot({path:path.join(out,key+'-'+theme+'.png')});
     if(format==='animated'){
      assert.equal(await p.locator('script').count(),0);
      const shot=async t=>{await p.evaluate(t=>{const r=document.documentElement;r.pauseAnimations();r.setCurrentTime(t)},t);return p.screenshot()};
      assert.ok(!(await shot(.2)).equals(await shot(2)));
      assert.ok((await shot(6.01)).equals(await shot(7)));
     }
     if(format!=='interactive')continue;
     if(key==='extrema'){
      const collision=await p.evaluate(()=>{
       const root=document.documentElement;
       root.dispatchEvent(new KeyboardEvent('keydown',{key:'End'}));
       for(let i=144;i>=0;i--){
        const labels=[...root.querySelectorAll('text')].filter(el=>el.textContent.startsWith('('));
        if(labels.length!==2)return 'missing labels';
        const tangent=root.querySelector('path[stroke-width="1.8"]');
        for(const label of labels){
         const box=label.getBBox();
         for(let j=0;j<=100;j++){
          const pt=tangent.getPointAtLength(j*tangent.getTotalLength()/100);
          if(pt.x>=box.x-1&&pt.x<=box.x+box.width+1&&pt.y>=box.y-1&&pt.y<=box.y+box.height+1)return i;
         }
        }
        root.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowLeft'}));
       }
       root.dispatchEvent(new KeyboardEvent('keydown',{key:'Home'}));
       return null;
      });
      assert.equal(collision,null,'tangent intersects label at frame '+collision);
     }
     const state=()=>p.evaluate(()=>document.documentElement.mathDiagram.snapshot());
     const drag=async(a,b)=>{
      await p.mouse.move(a[0]*k,a[1]*k);await p.mouse.down();
      await p.mouse.move(b[0]*k,b[1]*k,{steps:10});await p.mouse.up();
     };
     const initial=({derivative:.69,extrema:.5,area:1,normal:.625})[key]??0;
     const target={extrema:184,derivative:184,rose:183,area:320.5,normal:360}[key]??360;
     await drag((await state()).handles[0].at,[target,80]);
     assert.deepEqual(errors,[]);
     const time=()=>p.evaluate(()=>+document.documentElement.dataset.phase);
     assert.ok(Math.abs(await time()-.5)<.016,key);
     const before=await time();
     await p.keyboard.press('Shift+ArrowRight');assert.ok(Math.abs(await time()-before-1/1440)<1e-10);
     await p.keyboard.press('Control+Shift+ArrowRight');assert.ok(await time()>before+.08);
     assert.match(await p.locator('desc').first().textContent(),/fine steps/);
     await p.keyboard.press('Space');await p.waitForFunction(t=>+document.documentElement.dataset.phase>t+.1,before);
     await p.keyboard.press('Space');
     await p.keyboard.press('Home');assert.equal(await time(),initial);
     if(key==='derivative'||key==='extrema'){
      await drag((await state()).handles[1].at,[544,180]);
      assert.ok(Math.abs((await state()).observations.x)<.04);
     }
     if(key==='area'){
      await drag((await state()).handles[0].at,[405,180]);
      assert.equal((await state()).observations.probability,0,'left boundary must stop at the mean');
      await p.keyboard.press('Home');
     }
     if(key==='rose'){
      await drag((await state()).handles[1].at,[600,130]);
      const {angle,radius,point}= (await state()).observations;
      assert.ok(angle>0&&angle<1);
      assert.ok(Math.abs(Math.hypot(...point)-Math.abs(radius))<1e-10);
     }
     await p.mouse.move(150*k,150*k);await p.mouse.wheel(0,-100);
     await p.waitForFunction(()=>document.documentElement.viewBox.baseVal.width<720,null,{timeout:2000});
     const handle=(await state()).handles[0].at;
     const screen=xy=>p.evaluate(([x,y])=>{
      const v=new DOMPoint(x,y).matrixTransform(document.documentElement.getScreenCTM());
      return [v.x,v.y];
     },xy);
     const [a,b]=await screen(handle),[x,y]=await screen([target,165]);
     await p.mouse.move(a,b);await p.mouse.down();await p.mouse.move(x,y,{steps:5});await p.mouse.up();
     assert.ok(Math.abs(await time()-.5)<.025,key+' after zoom');
     await p.keyboard.press('Home');
     assert.deepEqual(errors,[]);
     console.log('PASS',key,width,theme);
    }
   }
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e.message.slice(0,320),e.stack.split('\n').at(-1));process.exitCode=1});
