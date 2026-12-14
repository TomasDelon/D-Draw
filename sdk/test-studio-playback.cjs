const assert=require('node:assert/strict');
const path=require('node:path');
const fs=require('node:fs');
const engine=require('playwright')[process.env.STUDIO_BROWSER||'chromium'];
const {pathToFileURL}=require('node:url');
const {generateDiagram,recoverRevision,sampleDrawing}=require('./index.cjs');
const items=require('./examples/studies/index.json');
const url=svg=>'data:image/svg+xml;base64,'+Buffer.from(svg).toString('base64');

async function editor(page){
 await page.goto(pathToFileURL(path.join(__dirname,'output/studio/index.html')).href);
 const ready=()=>page.waitForSelector('#portable[href]');
 await page.selectOption('#example','altitude');
 await page.click('#theme');
 await ready();
 assert.equal(await page.textContent('#status'),'Ready to export');
 const frame=page.frameLocator('#preview iframe');
 await frame.locator('svg:root').waitFor();
 assert.equal(await frame.locator('svg:root').evaluate(s=>Boolean(s.mathDiagram)),true);
 const disk=frame.locator('#canvas .halo').first();
 assert.equal(await disk.evaluate(n=>getComputedStyle(n).pointerEvents),'all');
 const original=await page.inputValue('#source');
 await page.fill('#source',original+'\nBAD(0)');
 await page.waitForSelector('.status.bad');
 assert.equal(await page.getAttribute('#portable','href'),null);
 assert.ok(await frame.locator('svg:root').isVisible());
 const edited=original.replace('1.8','1.6');
 await page.fill('#source',edited);
 await ready();
 await page.click('#theme');
 await page.click('[data-mode=animated-svg]');
 await ready();
 await page.locator('#phase').press('ArrowRight');
 await page.waitForSelector('#still[href]');
 assert.equal(await page.textContent('#position'),'1%');
 assert.deepEqual(JSON.parse(await page.textContent('#values')),sampleDrawing(edited,.01).observations);
 const still=await page.evaluate(()=>fetch(document.querySelector('#still').href).then(r=>r.text()));
 assert.equal(still,sampleDrawing(edited,.01,{theme:'dark'}).svg);
 await page.click('#resume');
 await ready();
 assert.equal(await page.textContent('#position'),'Loop');
 const waiting=page.waitForEvent('download');
 await page.click('#portable');
 const file=await waiting;
 const content=fs.readFileSync(await file.path(),'utf8');
 const {input,options}=recoverRevision(content).manifest.source;
 assert.equal(input,edited);
 assert.equal(options.theme,'dark');
 assert.equal(options.format,'animated-svg');
 await page.click('#next');
 await page.click('#previous');
 assert.equal(await page.inputValue('#source'),edited);
 await page.click('#reset');
 assert.equal(await page.inputValue('#source'),original);
 const open=text=>page.setInputFiles('#file',{name:'drawing.svg',mimeType:'image/svg+xml',buffer:Buffer.from(text)});
 await page.setViewportSize({width:390,height:844});
 await open(content.replace('<title>','<title>changed'));
 await page.waitForFunction(()=>document.querySelector('#toast').textContent.includes('Cannot reproduce'));
 assert.equal(await page.locator('#toast').isVisible(),true);
 assert.equal(await page.inputValue('#source'),original);
 await open(content);
 await page.waitForFunction(()=>document.querySelector('#toast').textContent==='Opened locally');
 assert.equal(await page.inputValue('#source'),edited);
 await page.fill('#search','sphere');
 assert.ok(await page.locator('#library button:visible').count()>=1);
 await page.setViewportSize({width:390,height:844});
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
}

async function run(){
 const browser=await engine.launch({executablePath:engine.name()==='chromium'?process.env.CHROMIUM_PATH:undefined});
 console.log(engine.name(),browser.version());
 try{
  const page=await browser.newPage({offline:engine.name()!=='webkit',viewport:{width:960,height:750}});
  page.setDefaultTimeout(5000);
  const errors=[];
  await page.route(/^https?:/,route=>route.abort());
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
  await editor(page);
  console.log('PASS offline preview, errors, edits, downloads, verified import, drafts, search and mobile');
  await page.setViewportSize({width:640,height:360});
  for(const {key} of items){
   const source=fs.readFileSync(path.join(__dirname,'examples/studies',key+'.dd'),'utf8').trim();
   const render=format=>generateDiagram(source,{format}).svg;
   await page.goto(url(render('interactive-svg')));
   if(source.startsWith('cut(')){
    const start=await page.locator('[data-plane]').getAttribute('transform');
    await page.keyboard.press('ArrowDown');
    assert.notEqual(await page.locator('[data-plane]').getAttribute('transform'),start);
   }else await page.waitForFunction(()=>document.documentElement.mathDiagram?.snapshot().observations);
   const svg=render('animated-svg');
   assert.doesNotMatch(svg,/<script|NaN|Infinity|undefined/);
   await page.goto(url(svg));
   const seek=f=>page.evaluate(f=>{
    const s=document.documentElement;
    s.pauseAnimations();
    s.setCurrentTime(f*document.querySelector('animate,animateTransform').getSimpleDuration());
    return new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())));
   },f);
   const geometry=()=>page.evaluate(()=>Array.from(document.querySelectorAll('animate,animateTransform'),a=>{
    const k=a.getAttribute('attributeName'),el=a.parentNode;
    if(k==='points')return Array.from(el.animatedPoints,p=>[p.x,p.y]);
    if(k==='transform')return Array.from(el.transform.animVal,t=>[t.matrix.a,t.matrix.e,t.matrix.f]);
    if(k==='visibility'||k==='opacity')return getComputedStyle(el)[k];
    return el[k].animVal.value;
   }));
   await seek(0);
   const initial=await geometry();
   const start=await page.screenshot();
   await seek(.25);
   assert.ok(!start.equals(await page.screenshot()),key+' did not move');
   await seek(1);
   assert.deepEqual(await geometry(),initial,key+' did not close');
   console.log('PASS playback',key);
  }
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
