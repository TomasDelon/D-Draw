import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
const pw=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright');
const source=new URL('../docs/alpha7-evidence/interactive-examples.html',import.meta.url);
const html=readFileSync(source,'utf8');
const embedded=JSON.parse(html.match(/<script type="application\/json" id="svg-data">(.+?)<\/script>/s)[1]);
for(const item of embedded){
 const bytes=gunzipSync(Buffer.from(item.gzip,'base64'));
 assert.equal(createHash('sha256').update(bytes).digest('hex'),item.sha256);
 assert.deepEqual(bytes,readFileSync(new URL('../output/example-page/'+item.id+'.svg',import.meta.url)));
}
const report={fileBytes:Buffer.byteLength(html),exactEmbeddedSVGs:embedded.length,browsers:{}};
const engines=process.argv.slice(2);if(!engines.length)engines.push('chromium','firefox');
const url=pathToFileURL(fileURLToPath(source)).href;
const out=new URL('../output/example-page/',import.meta.url);mkdirSync(out,{recursive:true});
for(const engine of engines){
 const browser=await pw[engine].launch({headless:true}),r=report.browsers[engine]={version:browser.version(),passed:[]};
 const context=await browser.newContext({viewport:{width:980,height:850},offline:true});
 const page=await context.newPage(),errors=[],network=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.on('request',req=>{if(/^https?:/.test(req.url()))network.push(req.url())});
 try{
  await page.goto(url);
  const frames={};
  for(const id of ['triangle','vector','secant','sphere']){
    const f=page.frameLocator('#'+id);frames[id]=f;
    await f.locator('svg[data-md-ready]').waitFor({state:'attached',timeout:20000});
    assert.equal(await f.locator('#md-controls').count(),0);
  }
  r.passed.push('four embedded illustrations initialized with minimal presentation');
  const state=f=>f.locator('svg[data-md-ready]').evaluate(el=>el.mathDiagrams.snapshot());
  async function point(id,object,t=.5){
   await page.locator('#'+id).scrollIntoViewIfNeeded();
   await page.waitForTimeout(120);
   const target=frames[id].locator('#md-object-'+object);
   const p=await target.evaluate((el,t)=>{
     const a=el.points[0],b=el.points[1],p=new DOMPoint(a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t).matrixTransform(el.getScreenCTM());
     return {x:p.x,y:p.y};
   },t);
   const b=await page.locator('#'+id).boundingBox();return {x:b.x+p.x,y:b.y+p.y};
  }
  async function drag(from,dx,dy){
   await page.mouse.move(from.x,from.y);await page.waitForTimeout(80);await page.mouse.down();
   await page.waitForTimeout(80);
   for(let i=1;i<=10;i++){
     await page.mouse.move(from.x+dx*i/10,from.y+dy*i/10);await page.waitForTimeout(20);
   }
   await page.mouse.up();
   // Embedded document redraws may finish after the parent dispatch returns.
   await page.waitForTimeout(400);
  }
  let p=await point('triangle','side-AB');
  await page.mouse.click(p.x,p.y);assert.equal((await state(frames.triangle)).params.side,'AB');
  await page.mouse.click(p.x,p.y);assert.equal((await state(frames.triangle)).params.side,'none');
  r.passed.push('triangle reveal and hide');
  const v=await state(frames.vector);
  p=await point('vector','vector',.52);await drag(p,-20,17);
  let after=await state(frames.vector);
  assert(after.params.vectorX<v.params.vectorX&&after.params.vectorY<v.params.vectorY,JSON.stringify({before:v.params,after:after.params}));
  assert.equal(after.params.angle,v.params.angle);
  p=await point('vector','direction',.72);await drag(p,0,20);
  assert((await state(frames.vector)).params.angle<after.params.angle);
  r.passed.push('vector shaft drag and direction rotation');
  const beforeSecant=await state(frames.secant);
  p=await point('secant','secant',.4);await drag(p,-50,0);
  assert((await state(frames.secant)).params.h<beforeSecant.params.h);
  r.passed.push('direct secant drag toward tangent');
  const s=await state(frames.sphere);
  p=await point('sphere','cutting-plane');await drag(p,0,-20);
  after=await state(frames.sphere);assert(after.params.height>s.params.height,JSON.stringify({before:s.params,after:after.params}));assert.equal(after.params.azimuth,s.params.azimuth);
  const sphereRoot=frames.sphere.locator('svg[data-md-ready]');
  const pole=await sphereRoot.evaluate(el=>{
    const result=el.mathDiagrams.set({elevation:1.55});
    return {result,state:el.mathDiagrams.snapshot(),status:el.getAttribute('data-md-status'),box:el.getAttribute('viewBox'),slider:!!el.querySelector('#md-slider')};
  });
  assert(pole.result,JSON.stringify(pole));
  await frames.sphere.locator('#md-slider').waitFor({state:'visible',timeout:5000}).catch(e=>{throw Error(JSON.stringify(pole)+' '+e.message)});
  await page.waitForFunction(()=>parseFloat(document.getElementById('sphere').style.aspectRatio.split('/')[1])>300);
  await sphereRoot.evaluate(el=>el.mathDiagrams.set({elevation:.35}));
  assert.equal(await frames.sphere.locator('#md-controls').count(),0);
  r.passed.push('sphere plane drag and adaptive height fallback');
  // Verify independent state and responsive layout, using the original root APIs only for assertions.
  assert.equal((await state(frames.triangle)).params.side,'none');
  await page.setViewportSize({width:390,height:700});
  await page.locator('#triangle').scrollIntoViewIfNeeded();
  p=await point('triangle','side-AB');await page.mouse.click(p.x,p.y);
  assert.equal((await state(frames.triangle)).params.side,'AB');
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  r.passed.push('responsive narrow viewport');
  await page.screenshot({path:fileURLToPath(new URL(engine+'-page.png',out)),fullPage:true});
  assert.deepEqual(errors,[]);assert.deepEqual(network,[]);
  r.externalRequests=network.length;r.errors=errors.length;
  console.log('PASS',engine,r.passed.length);
 }finally{await context.close();await browser.close()}
}
writeFileSync(new URL('../docs/alpha7-evidence/example-page-browser.json',import.meta.url),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report,null,2));
