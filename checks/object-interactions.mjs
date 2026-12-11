// Browser acceptance of object interactions. Use locally installed Playwright.
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {join} from 'node:path';
import {interactiveSVG} from '../Math-Diagrams-interactive.mjs';
import {compileRecipe} from '../interactive/custom.mjs';
const pw=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright');
const engines=process.argv.slice(2);if(!engines.length)engines.push('chromium','firefox');
const dir=fileURLToPath(new URL('../output/object-interactions/',import.meta.url));
mkdirSync(dir,{recursive:true});
const triangle=await compileRecipe('./examples/custom-triangle-reveal.mjs');
const fixtures={triangle:triangle.svg(), 'triangle-dark':triangle.svg({},{theme:'dark'}),vector:interactiveSVG('vector-projection-study'),sphere:interactiveSVG('sphere-section')};
for(const [k,v] of Object.entries(fixtures))writeFileSync(join(dir,k+'.svg'),v);
const report={sizes:Object.fromEntries(Object.entries(fixtures).map(([k,v])=>[k,Buffer.byteLength(v)])),engines:{}};
const state=page=>page.evaluate(()=>document.documentElement.mathDiagrams.snapshot());
const set=(page,p)=>page.evaluate(p=>document.documentElement.mathDiagrams.set(p),p);
const screen=(page,x,y)=>page.locator('#md-viewport').evaluate((el,[x,y])=>{
 const p=new DOMPoint(x,y).matrixTransform(el.getScreenCTM());return {x:p.x,y:p.y};
},[x,y]);
const shape=(page,id)=>page.locator('#md-object-'+id).evaluate(el=>Array.from(el.points,p=>[p.x,p.y]));
const interp=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
async function drag(page,a,b){
 await page.mouse.move(a.x,a.y);await page.mouse.down();await page.mouse.move(b.x,b.y,{steps:10});await page.mouse.up();
}
async function open(page,name){
 await page.goto(pathToFileURL(join(dir,name+'.svg')).href);
 await page.waitForFunction(()=>document.documentElement.matches('[data-md-ready],[data-md-error]'));
 assert.equal(await page.evaluate(()=>document.documentElement.getAttribute('data-md-error')),null);
}
async function clickSide(page,id){
 const [a,b]=await shape(page,'side-'+id),p=await screen(page,...interp(a,b,.5));await page.mouse.click(p.x,p.y);
}
for(const engine of engines){
 const browser=await pw[engine].launch({headless:true}),r=report.engines[engine]={version:browser.version(),passed:[],failed:[],screenshots:[]};
 async function check(name,run,options={}){
   const page=await browser.newPage({viewport:{width:780,height:560},...options}),errors=[],network=[];
   page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
   page.on('request',req=>{if(/^https?:/.test(req.url()))network.push(req.url())});
   const shot=async label=>{const file=engine+'-'+label+'.png';await page.screenshot({path:join(dir,file)});r.screenshots.push(file)};
   try{await run(page,shot);assert.deepEqual(errors,[]);assert.deepEqual(network,[]);r.passed.push(name);console.log('PASS',engine,name)}
   catch(e){await shot(name+'-failed').catch(()=>{});r.failed.push({name,error:String(e.stack||e)});console.error('FAIL',engine,name,e);process.exitCode=1}
   finally{await page.close()}
 }
 try{
  await check('vector-shaft-and-direction',async(page,shot)=>{
    await open(page,'vector');assert.equal(await page.locator('#md-controls').count(),0);
    const before=(await state(page)).params,[a,b]=await shape(page,'vector'),q=interp(a,b,.52);
    const from=await screen(page,...q);
    await page.mouse.move(from.x,from.y);
    assert.equal(await page.locator('#md-object-vector').evaluate(el=>el.previousElementSibling.getAttribute('stroke-opacity')),'0.8');
    assert.deepEqual((await state(page)).params,before);
    await shot('vector-hover');
    await drag(page,from,await screen(page,q[0]-16,q[1]+13));
    const moved=(await state(page)).params;
    assert(moved.vectorX<before.vectorX&&moved.vectorY<before.vectorY);
    assert.equal(moved.angle,before.angle);
    const [u,v]=await shape(page,'direction'),p=interp(u,v,.72);
    await drag(page,await screen(page,...p),await screen(page,p[0],p[1]+20));
    const rotated=(await state(page)).params;
    assert(rotated.angle<moved.angle);assert.equal(rotated.vectorX,moved.vectorX);assert.equal(rotated.vectorY,moved.vectorY);
    assert.match(await page.locator('#md-object-residual title').textContent(),/orthogonal/);
    await page.mouse.move(10,10);await shot('vector-rotated');
  });
  await check('side-reveal-keyboard-undo',async(page,shot)=>{
    await open(page,'triangle');assert.equal(await page.locator('#md-controls').count(),0);
    assert.equal(await page.locator('#md-art [data-altitude]').count(),0);await shot('triangle-initial');
    await clickSide(page,'AB');
    assert.equal((await state(page)).params.side,'AB');
    assert.equal(await page.locator('#md-art [data-altitude="AB"]').count(),1);
    assert.equal(await page.locator('#md-object-side-AB').getAttribute('aria-pressed'),'true');
    await page.mouse.move(5,5);await shot('triangle-altitude');
    await clickSide(page,'AB');assert.equal((await state(page)).params.side,'none');
    await page.locator('#md-object-side-BC').focus();await page.keyboard.press('Enter');
    assert.equal((await state(page)).params.side,'BC');
    await page.keyboard.press('Control+z');assert.equal((await state(page)).params.side,'none');
    await page.keyboard.press('Control+Shift+z');assert.equal((await state(page)).params.side,'BC');
    const before=(await state(page)).params;
    const h=page.locator('#md-handle-x'),b=await h.boundingBox();
    await drag(page,{x:b.x+b.width/2,y:b.y+b.height/2},{x:b.x+b.width/2+20,y:b.y+b.height/2-16});
    const after=(await state(page)).params;assert(after.x>before.x&&after.y>before.y);assert.equal(after.side,'BC');
    const saved=await state(page);
    const exported=await page.evaluate(()=>document.documentElement.mathDiagrams.exportSVG({view:false}));
    assert(exported.includes('data-altitude="BC"'));assert(!exported.includes('md-object')&&!exported.includes('<script'));
    await set(page,{side:'none'});
    assert(await page.evaluate(s=>document.documentElement.mathDiagrams.restore(s),saved));
    assert.deepEqual(await state(page),saved);
  });
  await check('plane-drag-orbit-and-fallback',async(page,shot)=>{
    await open(page,'sphere');assert.equal(await page.locator('#md-controls').count(),0);
    const before=(await state(page)).params,pts=await shape(page,'cutting-plane');
    const q=interp(pts[0],pts[1],.5);
    await drag(page,await screen(page,...q),await screen(page,q[0],q[1]-22));
    const moved=(await state(page)).params;
    assert(moved.height>before.height);assert.equal(moved.azimuth,before.azimuth);assert.equal(moved.elevation,before.elevation);
    assert.equal(await page.evaluate(()=>document.documentElement.getAttribute('data-md-quality')),'full');
    await page.mouse.move(5,5);await shot('sphere-plane');
    await drag(page,await screen(page,90,90),await screen(page,128,112));
    const rotated=(await state(page)).params;assert.notEqual(rotated.azimuth,moved.azimuth);assert.equal(rotated.height,moved.height);
    assert(await set(page,{elevation:1.55}));
    assert.equal(await page.locator('#md-object-cutting-plane').count(),0);assert(await page.locator('#md-slider').isVisible());
    await shot('sphere-pole-fallback');
    assert(await set(page,{elevation:.35}));assert.equal(await page.locator('#md-controls').count(),0);
  });
  await check('touch-side-reveal',async(page,shot)=>{
    await open(page,'triangle-dark');
    const [a,b]=await shape(page,'side-AB'),p=await screen(page,...interp(a,b,.5));
    await page.touchscreen.tap(p.x,p.y);assert.equal((await state(page)).params.side,'AB');
    await shot('triangle-touch');
    await page.touchscreen.tap(p.x,p.y);assert.equal((await state(page)).params.side,'none');
  },{viewport:{width:390,height:540},hasTouch:true});
 }finally{await browser.close()}
}
writeFileSync(join(dir,'report.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report,null,2));
