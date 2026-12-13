import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync} from 'node:fs';
const require=createRequire(import.meta.url),pw=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const dir=new URL('./output/gallery/',import.meta.url);
const cases=JSON.parse(readFileSync(new URL('examples/index.json',dir)));
const reports={};
const html=readFileSync(new URL('Math-Diagrams.html',dir),'utf8');
assert(Buffer.byteLength(html)<8_000_000,'Offline gallery exceeds its size budget');
assert.equal(html.split('function mountStudy(').length-1,1,'Expected one shared study renderer');
assert.doesNotMatch(html,/\beval\s*\(|new Function\s*\(/);
assert.equal(new Set(cases.map(c=>c.file)).size,120);
for(const record of cases){
 const bytes=readFileSync(new URL('examples/'+record.file,dir));
 assert.equal(bytes.length,record.bytes);
 assert.equal(createHash('sha256').update(bytes).digest('hex'),record.sha256);
}
for(const name of process.argv.length>2?process.argv.slice(2):['chromium','firefox','webkit']){
 const executablePath=process.env[name.toUpperCase()+'_PATH'];
 const b=await pw[name].launch({headless:true,args:name==='chromium'?['--disable-gpu']:[],...(executablePath?{executablePath}:{})}),errors=[],report=reports[name]={version:b.version(),errors,checked:0,downloaded:0,themeChanges:0};
 try{
 const p=await b.newPage({viewport:{width:1150,height:860},reducedMotion:'reduce'});
 p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(5000);
 await p.route(/^https?:/,r=>{errors.push(r.request().url());return r.abort()});
 await p.goto(new URL('Math-Diagrams.html',dir).href);
 async function capture(label){
  if(name!=='chromium')return;
  for(let attempt=0;attempt<3;attempt++){
   await p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
   try{return await p.screenshot({path:new URL(label+'.png',dir).pathname})}
   catch(e){
    if(attempt===2||!e.message.includes('Unable to capture screenshot'))throw e;
    await p.waitForTimeout(150*(attempt+1));
   }
  }
 }
 await capture('desktop');
 assert(await p.locator('#menu-icon').isVisible());
 const samplesCount=await p.locator('#menu option').count();
 assert.equal(samplesCount,42,JSON.stringify(errors));
 // Read back the actual payloads after HTML and JavaScript parsing.
 for(let i=0;i<samplesCount;i++){
   for(const [file,svg] of await p.evaluate(i=>samples[i].renders.map(r=>[r.file,r.svg]),i)){
     const record=cases.find(c=>c.file===file);
     assert.equal(createHash('sha256').update(svg).digest('hex'),record.sha256,file);
   }
 }
 report.payloads=cases.length;
 const check=async()=>{
  const r=await p.evaluate(()=>({file:current.file,ok:!!active?.api&&!!active.api.snapshot()&&document.getElementById('status').hidden,width:document.documentElement.scrollWidth,viewport:innerWidth}));
  assert(r.ok&&r.width<=r.viewport+1,JSON.stringify(r));return r.file;
 };
 const download=async()=>{
  const file=await check();const expected=cases.find(c=>c.file===file);
  const [d]=await Promise.all([p.waitForEvent('download'),p.locator('#download').click()]);
  assert.equal(d.suggestedFilename(),file);
  assert.equal(createHash('sha256').update(readFileSync(await d.path())).digest('hex'),expected.sha256);
  report.downloaded++;
 };
 await download();
 const params=await p.evaluate(()=>active.api.setParameters({x:1.55,y:-1.1}).parameters);
 await p.getByText('Technical',{exact:true}).click();
 assert.deepEqual(await p.evaluate(()=>active.api.snapshot().parameters),params);
 await p.locator('#theme').click();
 assert.deepEqual(await p.evaluate(()=>active.api.snapshot().parameters),params);
 await capture('dark');
 assert.equal(await check(),'orthogonal-components-technical-dark.svg');
 await download();
 await p.locator('#theme').click();await p.getByText('Default',{exact:true}).click();
 await p.setViewportSize({width:390,height:790});
 await p.locator('#next').click();await check();await capture('mobile');
 await p.locator('#next').click();await check();await download();await capture('probability');
 await p.locator('#prev').click();await check();
 for(let i=0;i<42;i++){
   await p.selectOption('#menu',String(i));
   const n=await p.evaluate(()=>samples[pos].renders.length);
   for(let j=0;j<n;j++){
     await p.evaluate(j=>{const v=samples[pos].renders[j];style=v.style;dark=v.theme==='dark';show(pos)},j);
     const file=await check();assert.equal(file,cases[report.checked].file);report.checked++;
     if(n>1){
       const previous=await p.evaluate(()=>{
         const api=active.api;
         window.lastView=active;
         api.zoomIn();api.zoomIn();api.undo();
         return {state:api.snapshot(),history:api.historyState(),style:current.style};
       });
       assert.equal(previous.state.theme,cases[report.checked-1].theme);
       assert.equal(previous.history.redo,1);
       await p.locator('#theme').click();
       const nextTheme=previous.state.theme==='light'?'dark':'light';
       const next=await p.evaluate(()=>({
          same:active===window.lastView,state:active.api.snapshot(),history:active.api.historyState(),style:current.style,
          file:current.file,theme:document.documentElement.classList.contains('dark')?'dark':'light'
       }));
       assert(next.same,file);
       assert.deepEqual(next.state,{...previous.state,theme:nextTheme},file);
       assert.deepEqual(next.history,previous.history,file);
       assert.equal(next.style,previous.style,file);
       assert.equal(next.theme,nextTheme);
       assert.equal(next.file,file.replace(/-(light|dark)\.svg$/,'-'+nextTheme+'.svg'));
       report.themeChanges++;
     }else{
       assert(await p.locator('#canvas-slot .authored svg').first().isVisible());
     }
   }
 }
 assert.equal(report.checked,cases.length);
 assert.equal(report.themeChanges,116);
 // All titles and navigation controls must fit representative phone widths,
 // including the WebKit regression at 320px. Exercise both available themes.
 const sizes=[{width:320,height:640},{width:360,height:800},{width:390,height:844},{width:844,height:390}];
 report.extraViewportChecks=0;
 report.viewportSizes=sizes.map(s=>s.width+'x'+s.height);
 for(const size of sizes){
   await p.setViewportSize(size);
   for(let i=0;i<samplesCount;i++){
     await p.selectOption('#menu',String(i));
     const themes=await p.evaluate(()=>new Set(samples[pos].renders.map(r=>r.theme)).size);
     for(let j=0;j<themes;j++){
       if(j)await p.locator('#theme').click();
       const visible=await p.evaluate(()=>{
         const range=document.createRange();
         range.selectNodeContents(document.getElementById('figure-title'));
         const menuIcon=document.getElementById('menu-icon').getBoundingClientRect();
         const within=e=>{const r=e.getBoundingClientRect();return r.width>0&&r.left>=-1&&r.right<=innerWidth+1};
         return [...range.getClientRects()].every(r=>r.left>=0&&r.right<=menuIcon.left+1)
           &&within(document.getElementById('menu-icon'))
           &&within(document.getElementById('menu'))
           &&[...document.querySelectorAll('header button:not([hidden])')].every(within);
       });
       assert(visible,'Clipped title or controls for example '+(i+1)+' at '+size.width);
       await check();
       report.extraViewportChecks++;
     }
   }
 }
 assert.deepEqual(errors,[]);
 const staticPage=await b.newPage({javaScriptEnabled:false});
 await staticPage.goto(new URL('Math-Diagrams.html',dir).href);
 assert(await staticPage.locator('#canvas-slot > svg').isVisible());report.fallback=true;
 }catch(e){report.failure=String(e.stack).slice(0,640);process.exitCode=1}
 finally{await b.close()}
 console.log(name,report);
}
writeFileSync(new URL('results.json',dir),JSON.stringify(reports,null,2)+'\n')
