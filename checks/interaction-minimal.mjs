// Real standalone SVG acceptance tests for the default direct-manipulation profile.
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {join} from 'node:path';
import {interactiveSVG} from '../Math-Diagrams-interactive.mjs';
import {compileRecipe} from '../interactive/custom.mjs';
import {timeline as rcTimeline} from '../examples/custom-rc.mjs';
import {timeline as stepTimeline} from '../examples/custom-bisection.mjs';

const pw=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright');
const engines=process.argv.slice(2);if(!engines.length)engines.push('chromium','firefox');
const dir=fileURLToPath(new URL('../output/direct-manipulation/',import.meta.url));
mkdirSync(dir,{recursive:true});
const rc=await compileRecipe('./examples/custom-rc.mjs');
const steps=await compileRecipe('./examples/custom-bisection.mjs');
const fixtures={
  tangent:interactiveSVG('tangent',{a:.8}),
  normal:interactiveSVG('normal-area',{}),
  triangle:interactiveSVG('triangle-study',{}),
  helix:interactiveSVG('helix',{},{controls:[],theme:'dark'}),
  'helix-parameters':interactiveSVG('helix',{}),
  rc:rc.svg({}, {timeline:rcTimeline}),
  bisection:steps.svg({}, {timeline:stepTimeline}),
  'timeline-fallback':steps.svg({}, {timeline:stepTimeline,clickStep:null}),
  toolbar:interactiveSVG('tangent',{a:.8},{interaction:'toolbar'})
};
for(const [name,xml] of Object.entries(fixtures))writeFileSync(join(dir,name+'.svg'),xml);
const report={sizes:Object.fromEntries(Object.entries(fixtures).map(([k,v])=>[k,Buffer.byteLength(v)])),engines:{}};
const state=page=>page.evaluate(()=>document.documentElement.mathDiagrams.snapshot());
const set=(page,params)=>page.evaluate(params=>document.documentElement.mathDiagrams.set(params),params);
const progress=page=>page.evaluate(()=>document.documentElement.mathDiagrams.timeline.progress);
const playing=page=>page.evaluate(()=>document.documentElement.mathDiagrams.timeline.playing);
const close=(a,b,tol=1e-8)=>assert(Math.abs(a-b)<=tol,a+' != '+b);
const screen=(page,x,y)=>page.locator('#md-viewport').evaluate((el,[x,y])=>{
  const p=new DOMPoint(x,y).matrixTransform(el.getScreenCTM());return {x:p.x,y:p.y};
},[x,y]);
const center=async(page,selector)=>{
  const b=await page.locator(selector).boundingBox();assert(b,selector+' not visible');return {x:b.x+b.width/2,y:b.y+b.height/2};
};
async function drag(page,from,to){
  await page.mouse.move(from.x,from.y);await page.mouse.down();
  await page.mouse.move(to.x,to.y,{steps:10});await page.mouse.up();
}
async function tapArtwork(page,x,y,options={}){
  const p=await screen(page,x,y);
  await page.mouse.click(p.x,p.y,options);
}
async function open(page,name){
  await page.goto(pathToFileURL(join(dir,name+'.svg')).href);
  await page.waitForFunction(()=>document.documentElement.matches('[data-md-ready],[data-md-error]'));
  assert.equal(await page.evaluate(()=>document.documentElement.getAttribute('data-md-error')),null);
}
async function noChrome(page){
  assert.equal(await page.locator('#md-controls').count(),0);
  assert.equal(await page.locator('#md-viewport').getAttribute('viewBox'),await page.locator('svg').first().getAttribute('viewBox'));
}
async function noGenericButtons(page){
  for(const id of ['plus','minus','undo','redo','reset'])assert(!(await page.locator('#md-'+id).isVisible()),id+' should be hidden');
}

for(const engine of engines){
  const browser=await pw[engine].launch({headless:true});
  const result=report.engines[engine]={version:browser.version(),passed:[],failed:[],screenshots:[]};
  async function check(name,fn,opts={}){
    const page=await browser.newPage({viewport:{width:780,height:660},...opts});
    page.setDefaultTimeout(10000);
    const errors=[],network=[];
    page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
    page.on('request',r=>{if(/^https?:/.test(r.url()))network.push(r.url())});
    const capture=async(tag)=>{const f=engine+'-'+tag+'.png';await page.screenshot({path:join(dir,f)});result.screenshots.push(f)};
    try{
      await fn(page,capture);
      assert.deepEqual(errors,[]);assert.deepEqual(network,[]);
      result.passed.push(name);console.log('PASS',engine,name);
    }catch(error){result.failed.push({name,error:String(error.message||error),errors,network});
      console.error('FAIL',engine,name,error.stack||error.message);await capture(name+'-failed').catch(()=>{});process.exitCode=1;
    }finally{await page.close()}
  }
  try{
    await check('tangent-artwork-only',async(page,capture)=>{
      await open(page,'tangent');await noChrome(page);
      await capture('tangent-initial');
      await drag(page,await center(page,'#md-handle-a'),await screen(page,172,180));
      close((await state(page)).params.a,-1);
      await page.locator('#md-handle-a').focus();await page.keyboard.press('Control+z');close((await state(page)).params.a,.8);
      await page.keyboard.press('Control+Shift+z');close((await state(page)).params.a,-1);
      await page.keyboard.press('ArrowRight');close((await state(page)).params.a,-.95);
      const anchor=await screen(page,400,110);await page.mouse.move(anchor.x,anchor.y);await page.mouse.wheel(0,-220);
      await page.waitForFunction(()=>document.documentElement.mathDiagrams.snapshot().zoom>1);
      const after=await screen(page,400,110);close(after.x,anchor.x,1);close(after.y,anchor.y,1);
      const p=await screen(page,350,120);await page.mouse.dblclick(p.x,p.y);
      close((await state(page)).zoom,1);close((await state(page)).params.a,-.95);
      await page.keyboard.press('Escape');close((await state(page)).params.a,.8);
      await page.evaluate(()=>{window.lastWheel=null;document.addEventListener('wheel',e=>{window.lastWheel=e.defaultPrevented},{once:true})});
      await page.mouse.move(anchor.x,anchor.y);await page.mouse.wheel(0,200);
      await page.waitForFunction(()=>window.lastWheel!==null);
      assert.equal(await page.evaluate(()=>window.lastWheel),false);
      await noChrome(page);
    });
    await check('two-handles-no-controls',async(page,capture)=>{
      await open(page,'normal');await noChrome(page);
      assert.equal(await page.locator('#md-handles > circle').count(),2);
      const before=(await state(page)).params.lo;
      await page.locator('#md-handle-lo').focus();await page.keyboard.press('ArrowLeft');
      assert((await state(page)).params.lo<before);await capture('normal');
    });
    await check('only-uncovered-parameter',async(page,capture)=>{
      await open(page,'triangle');await noGenericButtons(page);
      assert(await page.locator('#md-slider').isVisible());
      assert.match(await page.locator('#md-slider').getAttribute('aria-label'),/construction/i);
      assert(!(await page.locator('#md-next').isVisible()));assert(!(await page.locator('#md-previous').isVisible()));
      const before=(await state(page)).params.construction;
      await page.locator('#md-slider').focus();await page.keyboard.press('ArrowRight');
      assert.notEqual((await state(page)).params.construction,before);
      await page.setViewportSize({width:390,height:580});
      // Resize is delivered asynchronously in Chromium. Wait for the responsive
      // hit-target layout rather than measuring before the resize handler runs.
      await page.waitForFunction(()=>{
        const target=document.querySelector('#md-handles > g circle[data-handle="apexX"]');
        if(!target)return false;
        const {width,height}=target.getBoundingClientRect();
        return width>=43.5&&height>=43.5;
      });
      const target=await page.locator('#md-handles > g circle[data-handle="apexX"]').boundingBox();
      assert(target.width>=43.5&&target.height>=43.5);
      await capture('triangle-phone');
    });
    await check('orbit-and-scroll',async(page,capture)=>{
      await open(page,'helix');await noChrome(page);
      const before=await state(page),p=await screen(page,220,140);
      await drag(page,p,{x:p.x+70,y:p.y+35});
      const rotated=await state(page);assert.notEqual(rotated.params.azimuth,before.params.azimuth);assert.notEqual(rotated.params.elevation,before.params.elevation);
      const q=await screen(page,260,150);await page.mouse.move(q.x,q.y);await page.mouse.wheel(0,-250);
      await page.waitForFunction(()=>document.documentElement.mathDiagrams.snapshot().zoom>1);
      const zoomed=await state(page);await page.keyboard.down('Shift');
      const from=await screen(page,250,150);await drag(page,from,{x:from.x+40,y:from.y+20});await page.keyboard.up('Shift');
      const panned=await state(page);assert.deepEqual(panned.params,zoomed.params);assert.notDeepEqual(panned.offset,zoomed.offset);
      await page.keyboard.press('0');close((await state(page)).zoom,1);
      await capture('helix');
      await open(page,'helix-parameters');await noGenericButtons(page);
      const first=await page.locator('#md-slider').getAttribute('aria-label');
      await page.locator('#md-next').click();const second=await page.locator('#md-slider').getAttribute('aria-label');
      assert.notEqual(first,second);assert(!/azimuth|elevation/i.test(first+' '+second));
      await page.locator('#md-next').click();assert.equal(await page.locator('#md-slider').getAttribute('aria-label'),first);
    });
    await check('direct-animation',async(page,capture)=>{
      await open(page,'rc');await noChrome(page);
      assert(await set(page,{time:2}));close(await progress(page),.4);
      await tapArtwork(page,50,45);await page.waitForFunction(()=>document.documentElement.mathDiagrams.timeline.playing);
      await page.waitForFunction(()=>document.documentElement.mathDiagrams.timeline.progress>.42);
      await tapArtwork(page,50,45);assert.equal(await playing(page),false);
      await page.keyboard.press('Space');assert.equal(await playing(page),true);
      await page.keyboard.press('Space');assert.equal(await playing(page),false);
      await noChrome(page);await capture('rc');
    });
    await check('click-through-sequence',async(page,capture)=>{
      await open(page,'bisection');await noChrome(page);
      await tapArtwork(page,260,70);close((await state(page)).params.step,1);close(await progress(page),1/6);
      await page.keyboard.down('Shift');await tapArtwork(page,260,70);await page.keyboard.up('Shift');
      close((await state(page)).params.step,0);
      await page.keyboard.press('ArrowRight');close((await state(page)).params.step,1);
      assert(await set(page,{step:6}));await tapArtwork(page,260,70);close((await state(page)).params.step,0);
      const p=await screen(page,260,70);await drag(page,p,{x:p.x+45,y:p.y+20});close((await state(page)).params.step,0);
      await page.setViewportSize({width:390,height:580});await capture('bisection-phone');
    });
    await check('minimal-timeline-fallback',async(page,capture)=>{
      await open(page,'timeline-fallback');await noGenericButtons(page);
      assert(await page.locator('#md-play').isVisible());assert(await page.locator('#md-time').isVisible());
      assert(!(await page.locator('#md-replay').isVisible()));assert(!(await page.locator('#md-slider').isVisible()));
      await page.locator('#md-time').focus();await page.keyboard.press('End');
      close((await state(page)).params.step,6);await capture('timeline-fallback');
    });
    await check('compatibility-toolbar',async(page,capture)=>{
      await open(page,'toolbar');assert(await page.locator('#md-controls').isVisible());assert(await page.locator('#md-reset').isVisible());
      assert(await page.locator('#md-slider').isVisible());await capture('toolbar');
    });
    if(engine==='chromium'){
      await check('touch-pinch-and-tap',async(page,capture)=>{
        await open(page,'tangent');await noChrome(page);
        const c=await screen(page,260,125),cdp=await page.context().newCDPSession(page);
        const pts=delta=>[{x:c.x-delta,y:c.y,id:1},{x:c.x+delta,y:c.y,id:2}];
        await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:pts(30)});
        await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:pts(55)});
        await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
        await page.waitForFunction(()=>document.documentElement.mathDiagrams.snapshot().zoom>1.5);
        await noGenericButtons(page);
        await open(page,'bisection');await noChrome(page);
        const p=await screen(page,260,70);await page.touchscreen.tap(p.x,p.y);
        close((await state(page)).params.step,1);await capture('touch-sequence');
      },{viewport:{width:390,height:580},hasTouch:true,isMobile:true});
    }
  }finally{await browser.close()}
}
writeFileSync(join(dir,'report.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report,null,2));
