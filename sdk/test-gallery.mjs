import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync} from 'node:fs';
const require=createRequire(import.meta.url),pw=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const dir=new URL('./output/gallery/',import.meta.url);
const cases=JSON.parse(readFileSync(new URL('examples/index.json',dir)));
const reports={};
for(const name of process.argv.length>2?process.argv.slice(2):['chromium','firefox','webkit']){
 const b=await pw[name].launch({headless:true}),errors=[],report=reports[name]={version:b.version(),errors,checked:0,downloaded:0};
 try{
 const p=await b.newPage({viewport:{width:1150,height:860},reducedMotion:'reduce'});
 p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(5000);
 await p.route(/^https?:/,r=>{errors.push(r.request().url());return r.abort()});
 await p.goto(new URL('Math-Diagrams.html',dir).href);
 async function capture(label){if(name==='chromium')await p.screenshot({path:new URL(label+'.png',dir).pathname})}
 await capture('desktop');
 assert(await p.locator('#menu-icon').isVisible());
 assert.equal(await p.locator('#menu option').count(),42,JSON.stringify(errors));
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
     const previous=await p.evaluate(()=>active.api.setParameters?active.api.snapshot().parameters:null);
     if(previous){
       await p.locator('#theme').click();
       assert.deepEqual(await p.evaluate(()=>active.api.snapshot().parameters),previous);
     }else if(n===1){
       assert(await p.locator('#canvas-slot .authored svg').first().isVisible());
     }
   }
 }
 assert.equal(report.checked,cases.length);
 assert.deepEqual(errors,[]);
 const staticPage=await b.newPage({javaScriptEnabled:false});
 await staticPage.goto(new URL('Math-Diagrams.html',dir).href);
 assert(await staticPage.locator('#canvas-slot > svg').isVisible());report.fallback=true;
 }catch(e){report.failure=String(e.stack).slice(0,640);process.exitCode=1}
 finally{await b.close()}
 console.log(name,report);
}
writeFileSync(new URL('results.json',dir),JSON.stringify(reports,null,2)+'\n')
