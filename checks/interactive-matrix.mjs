// After npm run build, run node checks/interactive-matrix.mjs [chromium firefox webkit].
// Install Playwright and its browsers separately, or point PLAYWRIGHT_MODULE at
// an existing playwright / playwright-core installation with matching engines.
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {mkdirSync,writeFileSync} from 'node:fs';
import {createServer} from 'node:http';
import {createRequire} from 'node:module';
import {join} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {interactiveSVG as exportRegistered,sharedRuntime} from '../Math-Diagrams-interactive.mjs';
import {customSVG as exportCustom} from '../interactive/custom.mjs';
import {timeline as dfaTime} from '../examples/custom-dfa.mjs';
import {timeline as rcTime} from '../examples/custom-rc.mjs';
import {timeline as inclineTime} from '../examples/custom-incline.mjs';
import {reveal} from '../examples/declarative-reveal.mjs';

// This suite exercises the explicit full-toolbar compatibility profile.
const interactiveSVG=(id,params={},options={})=>exportRegistered(id,params,{...options,interaction:'toolbar'});
const customSVG=(file,params={},options={})=>exportCustom(file,params,{...options,interaction:'toolbar'});
const pw=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright');
const engines=['chromium','firefox','webkit'];
const requested=process.argv.length>2?process.argv.slice(2):engines;
assert(requested.every(name=>engines.includes(name)),'Expected chromium, firefox or webkit');
const dir=fileURLToPath(new URL('../output/interactive-matrix/',import.meta.url));
mkdirSync(dir,{recursive:true});
const desktop={width:780,height:660},phone={width:390,height:580};
const motion={duration:4,tracks:{a:[1.5,-1.5,1.5]},easing:'cosine',autoplay:true,loop:false};
const fixtures={
  'triangle.svg':interactiveSVG('triangle-study'),
  'projection.svg':interactiveSVG('vector-projection-study',{}, {theme:'dark'}),
  'normal.svg':interactiveSVG('normal-area'),
  'linear.svg':interactiveSVG('linear-map-study'),
  'timeline.svg':interactiveSVG('tangent',{a:1.5},{timeline:motion}),
  'custom.svg':await customSVG(new URL('../examples/custom-sine.mjs',import.meta.url),{a:1}),
  'dfa.svg':await customSVG(new URL('../examples/custom-dfa.mjs',import.meta.url),{}, {timeline:dfaTime}),
  'rc.svg':await customSVG(new URL('../examples/custom-rc.mjs',import.meta.url),{}, {timeline:rcTime}),
  'incline.svg':await customSVG(new URL('../examples/custom-incline.mjs',import.meta.url),{}, {timeline:inclineTime,theme:'dark'}),
  'custom-triangle.svg':await customSVG(new URL('../examples/custom-triangle-area.mjs',import.meta.url)),
  'custom-affine.svg':await customSVG(new URL('../examples/custom-affine-projection.mjs',import.meta.url),{}, {theme:'dark'}),
  'custom-integral.svg':await customSVG(new URL('../examples/custom-signed-integral.mjs',import.meta.url)),
  'classic.svg':interactiveSVG('tangent',{a:.8},{runtime:'inline'}),
  'reveal.svg':reveal('light'),
  'shared.svg':interactiveSVG('tangent',{a:.8},{runtime:'./runtime.js'}),
  'runtime.js':sharedRuntime(),
  'objects.html':`<!doctype html><meta charset="utf-8"><style>body{margin:0}object,img{display:block}</style>
    <div style="display:flex"><object id="one" type="image/svg+xml" data="shared.svg" width="520" height="400"></object>
    <object id="two" type="image/svg+xml" data="shared.svg" width="520" height="400"></object></div>
    <img id="poster" src="shared.svg" width="520" alt="Static tangent">`
};
for(const [name,data] of Object.entries(fixtures))writeFileSync(join(dir,name),data);
const types={svg:'image/svg+xml',js:'text/javascript',html:'text/html'};
const server=createServer((req,res)=>{
  const name=req.url.slice(1);
  if(name==='favicon.ico')return res.writeHead(204).end();
  if(!Object.hasOwn(fixtures,name))return res.writeHead(404).end();
  res.writeHead(200,{'Content-Type':types[name.split('.').pop()]+'; charset=utf-8'}).end(fixtures[name]);
});
server.listen(0,'127.0.0.1');await once(server,'listening');
const base='http://127.0.0.1:'+server.address().port+'/';
const report={sizes:Object.fromEntries(Object.entries(fixtures).map(([name,src])=>[name,Buffer.byteLength(src)])),engines:{}};
const state=page=>page.evaluate(()=>document.documentElement.mathDiagrams.snapshot());
const playback=page=>page.evaluate(()=>{
  const {progress,playing}=document.documentElement.mathDiagrams.timeline;
  return {progress,playing};
});
async function open(page,name){
  await page.goto(pathToFileURL(join(dir,name+'.svg')).href);
  await page.waitForFunction(()=>document.documentElement.matches('[data-md-ready],[data-md-error]'));
  assert.equal(await page.evaluate(()=>document.documentElement.getAttribute('data-md-error')),null);
}
async function drag(page,key,dx,dy){
  const {x,y}=await page.locator('#md-handle-'+key).evaluate(el=>{
    const b=el.getBoundingClientRect();return {x:b.x+b.width/2,y:b.y+b.height/2};
  });
  await page.mouse.move(x,y);await page.mouse.down();
  await page.mouse.move(x+dx,y+dy,{steps:6});await page.mouse.up();
}

async function run(name){
  const result=report.engines[name]={passed:[],failed:[],screenshots:[]};
  const options={headless:true};
  if(name==='webkit'&&process.env.WEBKIT_EXECUTABLE_PATH)options.executablePath=process.env.WEBKIT_EXECUTABLE_PATH;
  const browser=await pw[name].launch(options);
  result.version=browser.version();
  async function check(label,fn,options={}){
    const page=await browser.newPage({viewport:desktop,...options});
    page.setDefaultTimeout(8000);
    const errors=[],requests=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,350))});
    page.on('request',r=>requests.push(r.url()));
    page.on('requestfailed',r=>errors.push(r.url()+' '+r.failure()?.errorText));
    page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())});
    const capture=async tag=>{
      const file=name+'-'+tag+'.png';
      await page.screenshot({path:join(dir,file)});result.screenshots.push(file);
    };
    try{
      await fn(page,capture,requests);
      assert.deepEqual(requests.filter(url=>/^https?:/.test(url)&&!url.startsWith(base)),[]);
      assert.deepEqual(errors,[]);
      result.passed.push(label);
      console.log('PASS',name,label);
    }catch(e){
      await capture(label+'-failed').catch(()=>{});
      result.failed.push({label,message:e.message,errors,requests});
      console.error('FAIL',name,label,e.message,...errors);
      process.exitCode=1;
    }finally{await page.close()}
  }
  try{
    await check('triangle',async (page,capture)=>{
      await open(page,'triangle');
      const before=await state(page);
      await drag(page,'apexX',58,42);
      const {params:p}=await state(page);
      assert(p.apexX>before.params.apexX&&p.apexY<before.params.apexY,'Both coordinates should follow the pointer');
      await capture('triangle-drag');
      await page.locator('#md-undo').click();assert.deepEqual(await state(page),before);
      const apex=page.locator('#md-handle-apexX');
      await apex.press('ArrowUp');
      const up=(await state(page)).params;
      assert.equal(up.apexX,before.params.apexX);assert(up.apexY>before.params.apexY);
      await apex.press('ArrowRight');
      const right=(await state(page)).params;
      assert(right.apexX>up.apexX);assert.equal(right.apexY,up.apexY);
      await page.setViewportSize(phone);
      await page.waitForFunction(()=>document.querySelector('#md-plus rect').getBoundingClientRect().height>=44);
      await drag(page,'apexX',-30,-22);
      const narrow=(await state(page)).params;
      assert(narrow.apexX<right.apexX&&narrow.apexY>right.apexY,'The inverse projection should survive resize');
      await capture('triangle-phone');
    });
    await check('projection',async (page,capture)=>{
      await open(page,'projection');
      const initial=(await state(page)).params;
      await drag(page,'vectorX',-48,32);
      const tip=(await state(page)).params;
      assert(tip.vectorX<initial.vectorX&&tip.vectorY<initial.vectorY,'Vector tip should move in two dimensions');
      assert.equal(tip.angle,initial.angle);
      await drag(page,'angle',0,45);
      const rotated=(await state(page)).params;
      assert.notEqual(rotated.angle,tip.angle);
      assert.equal(rotated.vectorX,tip.vectorX);assert.equal(rotated.vectorY,tip.vectorY);
      await capture('projection-rotated');
    });
    await check('constraints',async (page,capture)=>{
      await open(page,'normal');
      const before=await state(page);
      await drag(page,'lo',245,0);
      const moved=await state(page);
      assert.equal(moved.params.hi,before.params.hi);
      assert.equal(moved.params.lo,.95,'The lower bound should stop one step before the upper bound');
      assert.equal(await page.evaluate(()=>document.documentElement.mathDiagrams.set({lo:2,hi:1})),false);
      assert.deepEqual(await state(page),moved,'Reject invalid linked values atomically');
      await page.locator('#md-undo').click();assert.deepEqual(await state(page),before);
      await page.locator('#md-redo').click();assert.deepEqual(await state(page),moved);
      await capture('bounds');
    });
    await check('linear',async (page,capture)=>{
      await open(page,'linear');
      const before=(await state(page)).params;
      await drag(page,'a',-28,-25);
      const after=(await state(page)).params;
      assert(after.a<before.a&&after.c>before.c,'Dragging the first basis image should update its column');
      assert.equal(after.b,before.b);assert.equal(after.d,before.d);
      await capture('linear');
      await page.evaluate(()=>document.documentElement.mathDiagrams.set({a:1,b:1,c:1,d:1,layout:'stack'}));
      await drag(page,'a',-15,0);
      const moved=(await state(page)).params;
      assert(moved.a<1&&moved.b===1,'At coincident tips the selected matrix column should win');
      assert.equal(moved.c,1);assert.equal(moved.d,1);
      await capture('linear-stack');
    });
    await check('timeline',async (page,capture)=>{
      await open(page,'timeline');
      assert.deepEqual(await playback(page),{progress:0,playing:false},'Reduced motion must suppress autoplay');
      for(const [t,a] of [[0,1.5],[.25,0],[.5,-1.5],[.75,0],[1,1.5]]){
        await page.evaluate(t=>document.documentElement.mathDiagrams.timeline.seek(t),t);
        assert.equal((await state(page)).params.a,a,'cosine at t='+t);
      }
      await page.locator('#md-time').press('Home');
      assert.equal((await playback(page)).progress,0);
      await page.locator('#md-play').click();
      await page.waitForFunction(()=>document.documentElement.mathDiagrams.timeline.progress>.12);
      await page.locator('#md-play').click();
      const paused=await playback(page);
      assert(!paused.playing&&paused.progress>0&&paused.progress<1);
      assert.equal(await page.evaluate(()=>document.documentElement.getAttribute('data-md-quality')),'full');
      await capture('timeline-paused');
      await page.locator('#md-undo').click();
      assert.equal((await state(page)).params.a,1.5);
      assert.equal((await playback(page)).progress,0);
      await page.locator('#md-replay').click();
      await page.waitForFunction(()=>document.documentElement.mathDiagrams.timeline.playing);
      await page.evaluate(()=>document.documentElement.mathDiagrams.set({a:.5}));
      assert.equal((await playback(page)).playing,false);
      assert.equal((await state(page)).params.a,.5);
    },{reducedMotion:'reduce'});
    await check('touch',async (page,capture)=>{
      await open(page,'timeline');
      for(const selector of ['#md-plus','#md-play']){
        const box=await page.locator(selector+' rect').boundingBox();
        assert(box&&Math.min(box.width,box.height)>=43.99,selector+' touch target '+JSON.stringify(box));
      }
      await page.locator('#md-plus').tap();
      await page.waitForFunction(()=>document.documentElement.mathDiagrams.snapshot().zoom>1);
      await page.locator('#md-reset').tap();
      await page.waitForFunction(()=>document.documentElement.mathDiagrams.snapshot().zoom===1);
      await page.locator('#md-time').tap();
      await page.waitForFunction(()=>document.documentElement.mathDiagrams.timeline.progress>0);
      await capture('timeline-touch');
    },{viewport:phone,hasTouch:true,reducedMotion:'reduce'});
    await check('custom',async (page,capture)=>{
      await open(page,'custom');
      const before=await state(page);
      assert.equal(before.params.a,1);
      const art=()=>page.locator('#md-art').evaluate(el=>el.innerHTML);
      const first=await art();
      await page.locator('#md-handle-a').press('ArrowLeft');
      assert((await state(page)).params.a<1);assert.notEqual(await art(),first);
      assert.equal(await page.evaluate(()=>document.documentElement.mathDiagrams.set({a:2})),false);
      await page.locator('#md-undo').click();assert.deepEqual(await state(page),before);
      await capture('custom');
    });
    await check('dfa',async(page,capture)=>{
      await open(page,'dfa');
      for(let i=0;i<=7;i++){
        assert(await page.evaluate(t=>document.documentElement.mathDiagrams.timeline.seek(t),i/7));
        assert.equal((await state(page)).params.step,i);
      }
      assert(await page.locator('#md-art [data-tex*="Word accepted"]').count());
      await capture('dfa-final');
    });
    await check('incline',async(page,capture)=>{
      await open(page,'incline');
      await page.evaluate(()=>document.documentElement.mathDiagrams.timeline.seek(.25));
      assert.equal((await state(page)).params.angle,45);
      await capture('incline');
      await drag(page,'angle',-30,-10);assert((await state(page)).params.angle>45);
    });
    await check('rc',async(page,capture)=>{
      await open(page,'rc');
      await page.evaluate(()=>document.documentElement.mathDiagrams.timeline.seek(.2));
      const saved=await state(page);
      assert.equal(saved.params.time,1);assert(await page.locator('#md-art [data-tex*="3.16"]').count());
      await capture('rc');
      await page.locator('#md-reset').click();
      assert.equal((await state(page)).progress,0);
      assert(await page.evaluate(s=>document.documentElement.mathDiagrams.restore(s),saved));
      assert.deepEqual(await state(page),saved);
      assert(!await page.evaluate(s=>document.documentElement.mathDiagrams.restore({...s,progress:2}),saved));
      assert.deepEqual(await state(page),saved);
    });
    await check('custom-triangle',async(page,capture)=>{
      await open(page,'custom-triangle');
      const initial=await state(page);
      const formula=()=>page.locator('#md-art [data-tex]').first().getAttribute('data-tex');
      const first=await formula();
      await drag(page,'x',36,0);
      const horizontal=await state(page);
      assert(horizontal.params.x>initial.params.x);
      assert.equal(horizontal.params.h,initial.params.h);
      assert.equal(await formula(),first);
      await drag(page,'x',0,-30);
      const vertical=await state(page);
      assert(vertical.params.h>horizontal.params.h);
      assert.notEqual(await formula(),first);
      await page.locator('#md-undo').click();assert.deepEqual(await state(page),horizontal);
      await page.locator('#md-redo').click();assert.deepEqual(await state(page),vertical);
      assert.equal(await page.evaluate(()=>document.documentElement.mathDiagrams.set({h:0})),false);
      await page.setViewportSize(phone);
      await page.locator('#md-handle-x').press('ArrowUp');
      assert((await state(page)).params.h>vertical.params.h);
      await capture('custom-triangle-phone');
      const still=await page.evaluate(()=>document.documentElement.mathDiagrams.exportSVG());
      assert(!still.includes('<script')&&!still.includes('md-controls'));
      await page.locator('#md-reset').click();assert.deepEqual(await state(page),initial);
    });
    await check('custom-affine',async(page,capture)=>{
      await open(page,'custom-affine');
      const initial=await state(page);
      await drag(page,'x',-35,12);
      const moved=await state(page);
      assert(moved.params.x<initial.params.x&&moved.params.y<initial.params.y);
      await drag(page,'theta',0,24);
      const rotated=await state(page);
      assert(rotated.params.theta<moved.params.theta);
      assert.equal(rotated.params.x,moved.params.x);assert.equal(rotated.params.y,moved.params.y);
      await page.locator('#md-reset').click();
      assert(await page.evaluate(s=>document.documentElement.mathDiagrams.restore(s),rotated));
      assert.deepEqual(await state(page),rotated);
      await capture('custom-affine');
    });
    await check('custom-integral',async(page,capture)=>{
      await open(page,'custom-integral');
      const initial=await state(page);
      await drag(page,'a',-42,0);
      const moved=await state(page);
      assert(moved.params.a<initial.params.a);assert.equal(moved.params.b,initial.params.b);
      assert(await page.evaluate(()=>document.documentElement.mathDiagrams.set({a:-2,b:2})));
      assert(await page.locator('#md-art [data-tex$="0.000"]').count());
      const balanced=await state(page);
      await page.locator('#md-handle-b').press('ArrowLeft');
      assert((await state(page)).params.b<balanced.params.b);
      await capture('custom-integral');
      assert.equal(await page.evaluate(()=>document.documentElement.mathDiagrams.set({a:1})),false);
    });
    await check('classic',async page=>{
      await open(page,'classic');
      assert.equal((await state(page)).params.a,.8);
      await page.evaluate(()=>document.documentElement.mathDiagrams.destroy());
      assert.equal(await page.locator('#md-controls').count(),0);
      assert.equal(await page.locator('#md-poster').isVisible(),true);
    });
    await check('reveal',async (page,capture)=>{
      await page.goto(pathToFileURL(join(dir,'reveal.svg')).href);
      const area=page.locator('#area');
      await area.waitFor({state:'attached'});assert.equal(await area.isVisible(),false);
      await page.locator('#md-show').click();await area.waitFor({state:'visible'});
      await capture('reveal');
      await page.locator('#md-hide').press('Enter');await area.waitFor({state:'hidden'});
    });
    await check('objects',async (page,capture,requests)=>{
      await page.goto(base+'objects.html');
      await page.waitForFunction(()=>['one','two'].every(id=>document.getElementById(id).contentDocument?.documentElement.mathDiagrams));
      assert(requests.includes(base+'runtime.js'),'Expected a request for the shared runtime');
      const received=await page.evaluate(()=>{
        const api=id=>document.getElementById(id).contentDocument.documentElement.mathDiagrams;
        const image=document.getElementById('poster');
        api('one').set({a:-1});
        return [api('one').snapshot().params.a,api('two').snapshot().params.a,image.complete,image.naturalWidth];
      });
      assert.deepEqual(received,[-1,.8,true,520]);
      await capture('objects');
    },{viewport:{width:1040,height:700}});
  }finally{await browser.close()}
}

try{
  for(const name of requested){
    try{await run(name)}catch(e){
      report.engines[name].failed.push({label:'browser',message:e.message});
      console.error('FAIL',name,e.message);process.exitCode=1;
    }
  }
}finally{
  server.close();
  writeFileSync(join(dir,'report.json'),JSON.stringify(report,null,2)+'\n');
}
