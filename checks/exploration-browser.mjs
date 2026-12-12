import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
const pw=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright');
const file=new URL('../output/exploration/Math-Diagrams.html',import.meta.url);
const engines=process.argv.length>2?process.argv.slice(2):['chromium','firefox'];
for(const engine of engines){
 const b=await pw[engine].launch({headless:true});
 const report={engine,version:b.version(),diagrams:0,presets:0,actions:[],errors:[],network:[]};
 try{
  const page=await b.newPage({offline:true,viewport:{width:1260,height:990}});
  page.setDefaultTimeout(7500);
  page.on('pageerror',e=>report.errors.push(e.message));
  page.on('request',r=>{if(/^https?:/.test(r.url()))report.network.push(r.url())});
  await page.goto(file.href);
  const wait=()=>page.waitForFunction(()=>!!player.snapshot()&&!!document.getElementById('equations').textContent);
  await wait();
  const data=await page.evaluate(()=>embedded);
  for(const [id,v] of Object.entries(data)){
   const s=gunzipSync(Buffer.from(v.gzip,'base64'));
   assert.equal(createHash('sha256').update(s).digest('hex'),v.sha256);
   assert.deepEqual(s,readFileSync(new URL(id+'.svg',file)));
  }
  const frame=()=>page.frameLocator('iframe');
  const main=()=>frame().locator('svg[data-md-ready]');
  const state=()=>page.evaluate(()=>player.snapshot());
  const open=async id=>{await page.evaluate(id=>go(cases.findIndex(c=>c.id===id)),id);await wait()};
  const click=async id=>{if(['redo','reset','save'].includes(id)&&!await page.locator('#more').evaluate(n=>n.open))await page.locator('#more summary').click();await page.locator('#'+id).click()};
  const move=async(sel,x=0,y=0)=>{const r=await sel.boundingBox();return page.mouse.move(r.x+r.width/2+x,r.y+r.height/2+y)};
  const nap=n=>page.waitForTimeout(n);
  const ok=msg=>{report.actions.push(msg);console.log('PASS',engine,msg)};
  const halo=()=>frame().locator('#md-handle-x');
  const opacity=el=>el.evaluate(n=>+getComputedStyle(n).opacity);
  await nap(230);assert.equal(await opacity(halo()),0);
  await move(page.locator('#triangle'),-250,-100);await nap(250);assert.equal(await opacity(halo()),0);
  await page.evaluate(()=>{$('tips').checked=true;player.action('tips',true)});
  await move(halo());await nap(560);assert.ok(await opacity(halo())>.85);
  assert.equal(await frame().locator('#md-tooltip').getAttribute('visibility'),'visible');
  await page.mouse.down();await page.mouse.move(1250,60,{steps:6});await page.mouse.up();await nap(280);
  assert.equal(await opacity(halo()),0);
  assert.notEqual((await state()).params.x,1.5);await click('undo');await nap(150);assert.equal((await state()).params.x,1.5);
  await click('redo');await nap(150);assert.notEqual((await state()).params.x,1.5);await click('reset');await nap(170);
  ok('idle, selective hover, delayed optional hint, drag beyond border, undo and redo');
  await frame().locator('#md-object-side-AB').focus();await page.keyboard.press('Enter');await nap(160);
  assert.equal((await state()).params.side,'AB');
  await halo().focus();await page.keyboard.press('ArrowUp');await nap(160);
  assert.ok((await state()).params.y>2.6);
  await click('reset');await nap(170);
  ok('keyboard activation and arrow adjustment');
  await open('sphere');await page.locator('[data-term=height]').first().hover();await nap(220);
  assert.equal(await frame().locator('#md-viewport').getAttribute('data-md-discovery'),'linked');
  assert.ok(await frame().locator('#md-object-cutting-plane').evaluate(n=>+getComputedStyle(n.previousElementSibling).opacity)>.45);
  await move(frame().locator('#md-handle-height'));await nap(160);assert.equal(await page.locator('.term.active').count(),2);
  await page.locator('#presets button').last().click();await frame().locator('#md-slider').waitFor();
  await click('reset');await nap(160);assert.equal(await frame().locator('#md-slider').count(),0);
  ok('sphere equation ↔ plane and polar fallback');
  await open('triangle');await nap(180);
  const compact=await page.evaluate(()=>[...eq.querySelectorAll('.numeric')].map(n=>({width:n.getBoundingClientRect().width,actual:n.firstElementChild.getBoundingClientRect().width,reserve:n.dataset.reserve})));
  assert(compact.length===5&&compact.every(n=>n.reserve==='8.88'&&Math.abs(n.width-n.actual)<.2));
  const widths=await page.evaluate(()=>{const n=document.createElement('span');n.className='formula-text';eq.append(n);const values=['0.60','1.80','3.40'];const w=values.map(v=>{presentation.setTerm(n,v,[[.6,3.4]]);return n.getBoundingClientRect().width});n.remove();return w});
  assert(widths.every(w=>w===widths[0]));
  ok('exact quantity-width reservation, no unused sign/integer columns');
  await open('secant');await nap(160);
  const vp=frame().locator('#md-viewport'),vr=await vp.boundingBox();
  await page.mouse.move(vr.x+vr.width*.15,vr.y+vr.height*.18);await nap(450);
  assert.equal(await frame().locator('[data-polish-hot],[data-polish-dim]').count(),0);
  const q=frame().locator('#md-handle-h');await move(q);await nap(400);
  assert.ok(await frame().locator('[data-polish-hot]').count()>0);
  assert.ok(await frame().locator('[data-polish-role=curve][data-polish-dim=unrelated]').count()>0);
  assert.ok(await frame().locator('[data-polish-role=tangent][data-polish-dim=unrelated]').count()>0);
  const hBefore=(await state()).params.h,qr=await q.boundingBox();
  await page.mouse.down();await page.mouse.move(qr.x+qr.width/2-65,qr.y+qr.height/2,{steps:5});await nap(65);
  const relative=await frame().locator('#md-art [data-tex="Q"]').evaluate(n=>{const t=getComputedStyle(n).transform;if(t==='none')return 0;const m=new DOMMatrix(t);return Math.hypot(m.e,m.f)});
  assert(relative<4,'Q must follow its already filtered anchor');await page.mouse.up();await nap(110);assert.notEqual((await state()).params.h,hBefore);
  const saved=await state();await page.selectOption('#theme','dark');await page.waitForFunction(()=>player.snapshot()?.theme==='dark');assert.deepEqual((await state()).params,saved.params);
  assert.equal(await main().locator('#md-art > svg > rect').first().getAttribute('fill'),'#101010');
  await page.selectOption('#theme','light');await page.waitForFunction(()=>player.snapshot()?.theme==='light');assert.deepEqual((await state()).params,saved.params);
  await page.emulateMedia({colorScheme:'dark'});await page.selectOption('#theme','auto');await page.waitForFunction(()=>player.snapshot()?.theme==='dark');
  await page.emulateMedia({colorScheme:'light'});await page.waitForFunction(()=>player.snapshot()?.theme==='light');
  await page.selectOption('#theme','light');await click('reset');
  ok('secant true hover, semantic path separation, immediate anchor follow, native theme and auto');
  const demos=await page.evaluate(()=>cases.map(({id,native,presets})=>({id,native,presets})));
  for(const {id,native,presets} of demos){
   await open(id);
   if(native){
    await main().waitFor();await nap(100);
    for(const [i,[name,patch]] of presets.entries()){
     await page.evaluate(i=>document.querySelectorAll('#presets button')[i].click(),i);
     await page.waitForFunction(p=>Object.entries(p).every(([k,v])=>player.snapshot().params[k]===v),patch);
     assert.equal(await main().getAttribute('data-md-status'),null,name);
    }
    await page.evaluate(()=>player.action('reset'));await nap(120);
    for(const threshold of [1.5,2.5]){
     await page.evaluate(()=>player.action('in'));await page.waitForFunction(z=>player.snapshot().zoom>=z,threshold);
    }
    await page.evaluate(()=>player.action('reset'));await nap(130);
   }else{
    const errors=await page.evaluate(()=>{
     const errors=[];
     function validate(name){
      if(/NaN|Infinity|undefined/.test(stage.innerHTML+eq.textContent))errors.push([name,'bad coordinates or labels']);
      if(!eq.querySelector('button')||!stage.querySelector('.halo'))errors.push([name,'missing equation or handle']);
      for(const t of eq.querySelectorAll('[data-term]'))if(!formulaInfo[t.dataset.term]||![...stage.querySelectorAll('[data-link]')].some(n=>n.dataset.link===t.dataset.term))errors.push([name,'link',t.dataset.term]);
     }
     player.action('reset');validate('initial');
     for(const [name,patch] of demo.presets){
      player.action('preset',patch);validate(name);
      for(const z of [1.5,2.5]){player.action('in');validate(name+' '+z);if(player.snapshot().z<z)errors.push(name+' zoom')}
     }
     player.action('reset');
     return errors;
    });
    if(errors.length)console.log(id,'issues',JSON.stringify(errors.slice(0,8)));
    if(errors.length)throw Error(id+JSON.stringify(errors.slice(0,3)));
    const term=page.locator('.term').first();await term.hover();await nap(40);
    assert.ok((await page.locator('.term.active').count())>=1,id+' link');
    await page.mouse.move(10,30);await nap(40);
    const a=await state();let changed=false;
    const handles=await page.locator('.halo').all();
    for(const handle of handles){
     const r=await handle.boundingBox(),x=r.x+r.width/2,y=r.y+r.height/2;
     await page.mouse.move(x,y);await page.mouse.down();
     const box=await page.locator('#canvas').boundingBox();
     await page.mouse.move(x+(x>box.x+box.width/2?-41:41),y+(y>box.y+box.height/2?-39:39),{steps:3});await page.mouse.up();
     if(JSON.stringify(await state())!==JSON.stringify(a)){changed=true;break}
    }
    if(!changed)throw Error('No handle reacted in '+id);
    await page.evaluate(()=>player.action('undo'));assert.deepEqual(await state(),a,id+' undo');
   }
   report.diagrams++;report.presets+=presets.length;
  }
  ok('all diagrams, presets, detail thresholds and pointer input');
  await page.selectOption('#theme','dark');
  let darkCount=0;
  for(const {id,native,presets} of demos){
   await open(id);
   if(native){
    await page.waitForFunction(()=>player.snapshot()?.theme==='dark');
    for(const [name,patch] of presets){await page.evaluate(p=>player.action('preset',p),patch);await page.waitForFunction(p=>Object.entries(p).every(([k,v])=>player.snapshot().params[k]===v),patch);assert.equal(await main().getAttribute('data-md-status'),null,name);darkCount++}
   }else{
    const result=await page.evaluate(()=>{let n=0;for(const [name,p]of demo.presets){player.action('preset',p);if(/NaN|Infinity|undefined/.test(stage.innerHTML+eq.textContent))throw Error(name);n++;}return n});darkCount+=result;
   }
  }
  report.darkPresets=darkCount;assert.equal(darkCount,report.presets);await page.selectOption('#theme','light');
  await open('accumulation');await page.evaluate(()=>{$('reading').checked=true;$('reading').dispatchEvent(new Event('change'))});
  await page.locator('[data-term=area]').first().hover();await nap(450);assert.equal(await page.locator('#canvas .subdued').count(),0);
  await page.evaluate(()=>{$('reading').checked=false;$('reading').dispatchEvent(new Event('change'))});await page.mouse.move(10,30);
  ok('all dark presets and optional reading mode');
  await open('turn');
  const point=async(x,y)=>{const r=await page.locator('#canvas').boundingBox();return [r.x+x*r.width/640,r.y+y*r.height/360]};
  const drag=async free=>{
   const h=await page.locator('.halo').first().boundingBox();
   if(free)await page.keyboard.down('Alt');
   await page.mouse.move(h.x+h.width/2,h.y+h.height/2);await page.mouse.down();
   await page.mouse.move(...await point(310,85),{steps:5});await page.mouse.up();
   if(free)await page.keyboard.up('Alt');
   return (await state()).p.a;
  };
  assert.equal(await drag(false),Math.PI/2);await click('reset');assert.notEqual(await drag(true),Math.PI/2);
  const dl=page.waitForEvent('download');await click('save');const xml=readFileSync(await (await dl).path(),'utf8');
  assert.ok(xml.includes('<svg')&&!/data-control|<script|class="halo"/.test(xml));
  ok('right-angle snap, Alt bypass and clean SVG export');
  await page.setViewportSize({width:375,height:830});
  const overflow=await page.evaluate(async()=>{
   const out=[];
   for(let i=0;i<cases.length;i++){
    go(i);
    if(demo.native)await new Promise(resolve=>setTimeout(resolve,430));
    if(document.documentElement.scrollWidth>375||$('tools').scrollWidth>$('tools').clientWidth+1||eq.scrollWidth>eq.clientWidth+1)out.push(demo.id);
   }
   return out;
  });
  assert.deepEqual(overflow,[]);
  await click('menu');await page.fill('#search','helix');await page.locator('#list button').first().click();assert.equal(await page.evaluate(()=>demo.id),'helix');
  await page.screenshot({path:new URL('mobile-'+engine+'.png',file).pathname});
  ok('phone width, list and search');
  const phone=await b.newPage({viewport:{width:390,height:800},hasTouch:true,offline:true,reducedMotion:'reduce'});
  await phone.goto(file.href+'#unit-wave');const canvas=phone.locator('#canvas');
  await canvas.waitFor();const r=await canvas.boundingBox();await phone.touchscreen.tap(r.x+12,r.y+18);
  assert.equal(await canvas.evaluate(n=>n.classList.contains('reveal')),true);
  await phone.waitForTimeout(1700);assert.equal(await canvas.evaluate(n=>n.classList.contains('reveal')),false);
  await phone.evaluate(()=>go(0));const first=phone.frameLocator('#triangle').locator('#md-object-side-AB');await first.waitFor({state:'attached'});
  const local=await first.evaluate(el=>{const a=el.points[0],b=el.points[1],p=new DOMPoint((a.x+b.x)/2,(a.y+b.y)/2).matrixTransform(el.getScreenCTM());return [p.x,p.y]});
  const outer=await phone.locator('#triangle').boundingBox();
  await phone.touchscreen.tap(outer.x+local[0],outer.y+local[1]);await phone.waitForFunction(()=>player.snapshot().params.side==='AB');
  await phone.waitForTimeout(1600);assert.equal(await phone.frameLocator('#triangle').locator('#md-viewport').getAttribute('data-md-discovery'),'idle');
  ok('touch reveal, first tap, timeout and reduced motion');
  if(engine==='chromium'){
   await phone.evaluate(()=>go(cases.findIndex(c=>c.id==='turn')));
   const box=await phone.locator('#canvas').boundingBox();
   const mobile=await phone.context().newCDPSession(phone);
   for(const [type,gap] of [['touchStart',38],['touchMove',70],['touchMove',103],['touchEnd',0]]){
    await mobile.send('Input.dispatchTouchEvent',{type,touchPoints:gap?[{x:box.x+box.width/2-gap,y:box.y+85,id:1},{x:box.x+box.width/2+gap,y:box.y+85,id:2}]:[]});
   }
   await phone.waitForTimeout(180);assert.ok(await phone.evaluate(()=>player.snapshot().z>2.5));
   ok('two-finger pinch');
  }
  assert.deepEqual(report.errors,[]);assert.deepEqual(report.network,[]);
 }finally{
  console.log(JSON.stringify(report));
  writeFileSync(new URL('checks-'+engine+'.json',file),JSON.stringify(report,null,2));
  await b.close();
 }
}
