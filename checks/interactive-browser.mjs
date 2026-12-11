// Browser acceptance check for the actual standalone SVG document format.
// Run after npm run build. A local Chromium is sufficient, no test dependencies.
import assert from 'node:assert/strict';
import {existsSync,mkdtempSync,readFileSync,writeFileSync,mkdirSync,rmSync} from 'node:fs';
import {spawn} from 'node:child_process';
import {createServer} from 'node:http';
import {once} from 'node:events';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {setTimeout as wait} from 'node:timers/promises';
import {pathToFileURL,fileURLToPath} from 'node:url';
import {interactiveSVG} from '../interactive/node.mjs';
import {reveal} from '../examples/declarative-reveal.mjs';
const exe=[process.env.CHROMIUM,'/usr/bin/google-chrome','/usr/bin/brave-browser','/usr/bin/chromium'].find(p=>p&&existsSync(p));
if(!exe)throw Error('Set CHROMIUM to an installed Chromium executable');
const dir=fileURLToPath(new URL('../output/interactive-check/',import.meta.url));
mkdirSync(dir,{recursive:true});
for(const [id,p] of [['tangent',{a:.8}],['helix',{}],['sphere-section',{}],['torus-cycles',{}],['lens',{}],['riemann-study',{}],['normal-area',{}]])for(const theme of ['light','dark'])writeFileSync(join(dir,id+'-'+theme+'.svg'),interactiveSVG(id,p,{theme,interaction:'toolbar'}));
writeFileSync(join(dir,'reveal-light.svg'),reveal('light'));
writeFileSync(join(dir,'embeds.html'),'<html><body style="margin:0"><img id="image" src="tangent-light.svg" width="520"><object id="one" data="tangent-light.svg" type="image/svg+xml" width="520" height="400"></object><object id="two" data="tangent-dark.svg" type="image/svg+xml" width="520" height="400"></object></body></html>');
const server=createServer((req,res)=>{
  const name=req.url.slice(1);
  if(!/^[a-z-]+\.(?:html|svg)$/.test(name)||!existsSync(join(dir,name))){res.writeHead(404);res.end();return}
  res.writeHead(200,{'Content-Type':name.endsWith('.svg')?'image/svg+xml':'text/html'});res.end(readFileSync(join(dir,name)));
});
server.listen(0,'127.0.0.1');await once(server,'listening');
const base='http://127.0.0.1:'+server.address().port+'/';
const profile=mkdtempSync(join(tmpdir(),'md-svg-test-'));
const browser=spawn(exe,['--headless=new','--disable-gpu','--disable-dev-shm-usage','--no-first-run','--no-default-browser-check','--disable-extensions','--remote-debugging-port=0','--user-data-dir='+profile,'about:blank'],{stdio:['ignore','ignore','pipe']});
let socket,serial=0,stderr='';
browser.stderr.on('data',d=>stderr=(stderr+d.toString()).slice(-4000));
const pending=new Map(),errors=[],requests=[],results=[],performanceSamples={};
async function until(fn,timeout=20000){const t=Date.now();while(Date.now()-t<timeout){const result=await fn();if(result)return result;await wait(60)}throw Error('Timed out waiting for expected browser state')}
function pass(label){results.push(label);console.log('PASS',label)}
try {
  const active=join(profile,'DevToolsActivePort');
  await until(()=>existsSync(active));
  const port=readFileSync(active,'utf8').split('\n')[0];
  const targets=await(await fetch('http://127.0.0.1:'+port+'/json/list')).json();
  socket=new WebSocket(targets.find(t=>t.type==='page').webSocketDebuggerUrl);
  await once(socket,'open');
  socket.addEventListener('message',e=>{const m=JSON.parse(e.data);
    if(m.id){const p=pending.get(m.id);if(!p)return;pending.delete(m.id);clearTimeout(p.timer);m.error?p.reject(Error(m.error.message)):p.resolve(m.result)}
    else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.exception?.description??m.params.exceptionDetails.text);
    else if(m.method==='Network.requestWillBeSent')requests.push(m.params.request.url);
  });
  const send=(method,params={})=>new Promise((resolve,reject)=>{const id=++serial,timer=setTimeout(()=>reject(Error(method+' timeout')),20000);pending.set(id,{resolve,reject,timer});socket.send(JSON.stringify({id,method,params}))});
  async function ev(expression){const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description??r.exceptionDetails.text);return r.result?.value}
  const viewport=(width,height)=>send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
  async function open(id,theme='light'){
    const url=pathToFileURL(join(dir,id+'-'+theme+'.svg')).href;
    const r=await send('Page.navigate',{url});assert.ok(!r.errorText,r.errorText);
    await until(async()=>{try{return await ev('location.href==='+JSON.stringify(url)+' && document.documentElement.hasAttribute("data-md-ready")')}catch{return false}});
    assert.equal(await ev('document.documentElement.getAttribute("data-md-error")'),null);
  }
  const state=()=>ev('document.documentElement.mathDiagrams.snapshot()');
  async function location(selector,x=.5,y=.5){return ev('(()=>{const r=document.querySelector('+JSON.stringify(selector)+').getBoundingClientRect();return {x:r.x+r.width*'+x+',y:r.y+r.height*'+y+'}})()')}
  async function world(x,y){return ev('(()=>{const p=new DOMPoint('+x+','+y+').matrixTransform(document.querySelector("#md-viewport").getScreenCTM());return {x:p.x,y:p.y}})()')}
  async function click(s){const p=await location(s);await send('Input.dispatchMouseEvent',{type:'mousePressed',...p,button:'left',clickCount:1});await send('Input.dispatchMouseEvent',{type:'mouseReleased',...p,button:'left',clickCount:1});await wait(100)}
  async function drag(from,to,steps=8){await send('Input.dispatchMouseEvent',{type:'mouseMoved',...from});await send('Input.dispatchMouseEvent',{type:'mousePressed',...from,button:'left',buttons:1,clickCount:1});for(let i=1;i<=steps;i++){await send('Input.dispatchMouseEvent',{type:'mouseMoved',button:'left',buttons:1,x:from.x+(to.x-from.x)*i/steps,y:from.y+(to.y-from.y)*i/steps});await wait(35)}await send('Input.dispatchMouseEvent',{type:'mouseReleased',...to,button:'left',clickCount:1});await wait(150)}
  async function key(key){const code={ArrowRight:39,ArrowLeft:37,Enter:13,Escape:27}[key]??0;await send('Input.dispatchKeyEvent',{type:'keyDown',key,windowsVirtualKeyCode:code});await send('Input.dispatchKeyEvent',{type:'keyUp',key,windowsVirtualKeyCode:code});await wait(80)}
  async function screenshot(name){const {data}=await send('Page.captureScreenshot',{format:'png'});writeFileSync(join(dir,name+'.png'),Buffer.from(data,'base64'))}
  await send('Page.enable');await send('Runtime.enable');await send('Network.enable');await viewport(780,600);
  async function measure(id,key,values){const js='(()=>{const api=document.documentElement.mathDiagrams;const values='+JSON.stringify(values)+',times=[];for(const value of values){const start=performance.now();if(!api.set({'+JSON.stringify(key)+':value},false))throw Error("Benchmark update failed");times.push(performance.now()-start)}api.reset();return times.sort((a,b)=>a-b)})()';const times=await ev(js);performanceSamples[id]={median:times[Math.floor(times.length/2)],p95:times[Math.ceil(times.length*.95)-1],samples:times.length};console.log('TIMING',id,JSON.stringify(performanceSamples[id]))}
  await open('tangent');
  await measure('tangent','a',Array.from({length:20},(_,i)=>+(-1.5+i*.15).toFixed(2)));
  assert.equal((await state()).params.a,.8);
  await drag(await location('#md-handle-a'),await world(172,180));
  assert.equal((await state()).params.a,-1);
  assert.equal(+(await ev('document.querySelector("#md-handle-a").getAttribute("cy")')),180);
  pass('real mouse drag constrained to parabola');
  await screenshot('tangent-drag-desktop');
  await click('#md-undo');assert.equal((await state()).params.a,.8);
  await click('#md-redo');assert.equal((await state()).params.a,-1);pass('one undo/redo entry per gesture');
  await ev('document.querySelector("#md-handle-a").focus()');await key('ArrowRight');assert.equal((await state()).params.a,-.95);pass('keyboard nudge');
  await click('#md-plus');assert.equal((await state()).zoom,1.25);
  const saved=await state();
  await click('#md-reset');assert.equal((await state()).zoom,1);assert.equal((await state()).params.a,.8);pass('zoom and reset');
  assert.equal(await ev('document.documentElement.mathDiagrams.restore('+JSON.stringify(saved)+')'),true);assert.deepEqual(await state(),saved);
  await click('#md-reset');pass('snapshot restores camera and mathematical state');
  assert.equal(await ev('document.documentElement.mathDiagrams.set({a:8})'),false);assert.equal((await state()).params.a,.8);pass('invalid update preserves last valid state');
  await open('helix','dark');
  await measure('helix','azimuth',Array.from({length:20},(_,i)=>-1+i*.1));
  const before=await state(),markup=await ev('document.querySelector("#md-art").innerHTML');
  const a=await location('#md-viewport',.45,.42),b={x:a.x+70,y:a.y+48};
  await drag(a,b);const after=await state();assert.notEqual(after.params.azimuth,before.params.azimuth);assert.notEqual(after.params.elevation,before.params.elevation);assert.notEqual(await ev('document.querySelector("#md-art").innerHTML'),markup);
  pass('continuous 3D orbit recomputes geometry');
  await screenshot('helix-orbit-desktop');
  await open('sphere-section');
  await measure('sphere-section','azimuth',Array.from({length:12},(_,i)=>-1+i*.1));
  assert.equal(await ev('document.documentElement.mathDiagrams.set({height:.8})'),true);
  assert.equal((await state()).params.height,.8);pass('surface section updates its actual parameter');
  await screenshot('sphere-section-desktop');
  // Real pointer events, not synthetic DOM calls. Observe the preview/full handoff.
  async function checkDense(id){
    const before=await state();
    await ev(`(()=>{window.qualityTrace=[];let start=0;
      document.addEventListener('pointermove',()=>{start=performance.now()},true);
      new MutationObserver(()=>{qualityTrace.push({quality:document.documentElement.getAttribute('data-md-quality'),ms:performance.now()-start})}).observe(document.documentElement,{attributes:true,attributeFilter:['data-md-state']});
    })()`);
    const from=await location('#md-viewport',.45,.42);
    await drag(from,{x:from.x+110,y:from.y+40},32);
    const after=await state(),trace=await ev('qualityTrace');
    assert.notEqual(after.params.azimuth,before.params.azimuth);
    assert.ok(trace.some(s=>s.quality==='preview'),JSON.stringify(trace));
    assert.equal(await ev('document.documentElement.getAttribute("data-md-quality")'),'full');
    const times=trace.filter(s=>s.quality==='preview').map(s=>s.ms).sort((a,b)=>a-b);
    performanceSamples[id+'-gesture']={samples:times.length,median:times[Math.floor(times.length/2)],p95:times[Math.ceil(times.length*.95)-1]};
    console.log('GESTURE',id,JSON.stringify(performanceSamples[id+'-gesture']));
    await screenshot(id+'-orbit-full');
    await click('#md-undo');assert.deepEqual(await state(),before);
    await click('#md-redo');assert.deepEqual(await state(),after);
    pass(id+' uses preview while dragging and restores full detail on release');
  }
  await checkDense('sphere-section');
  await click('#md-plus');
  const expectedView=await ev('document.querySelector("#md-viewport").getAttribute("viewBox")');
  const exported=await ev('document.documentElement.mathDiagrams.exportSVG()');
  writeFileSync(join(dir,'sphere-export.svg'),exported);
  assert.equal(await ev(`(()=>{const d=new DOMParser().parseFromString(${JSON.stringify(exported)},'image/svg+xml');return d.querySelector('parsererror,script,#md-controls,#md-handles')===null && d.documentElement.getAttribute('viewBox')===${JSON.stringify(expectedView)}})()`),true);
  pass('static export captures camera and zoom without script or controls');
  await open('torus-cycles','dark');await checkDense('torus-cycles');
  await viewport(390,520);await open('lens','dark');
  await drag(await location('#md-handle-d'),await world(350,161));assert.equal((await state()).params.d,2);pass('symmetric lens drag reaches exact tangency on narrow screen');
  await screenshot('lens-mobile');
  const buttonSize=await ev('(()=>{const r=document.querySelector("#md-plus rect").getBoundingClientRect();return Math.min(r.width,r.height)})()');assert.ok(buttonSize>=44,'touch control too small: '+buttonSize);
  await ev('window.touchEvents=[]; for(const t of ["pointerdown","pointermove","pointerup","pointercancel","gotpointercapture","lostpointercapture"]) document.addEventListener(t,e=>touchEvents.push([t,e.pointerId,e.pointerType,e.target.id||e.target.tagName]),true)');
  await send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:2});
  const middle=await location('#md-viewport',.5,.5);
  const touch=(type,pts)=>send('Input.dispatchTouchEvent',{type,touchPoints:pts});
  const pts=d=>[{id:1,x:middle.x-d,y:middle.y},{id:2,x:middle.x+d,y:middle.y}];
  await touch('touchStart',pts(35));await touch('touchMove',pts(65));await wait(150);await touch('touchEnd',[]);await wait(150);
  assert.ok((await state()).zoom>1.5,'pinch should zoom: '+JSON.stringify(await ev('touchEvents')));pass('actual two-finger pinch and mobile touch target');
  await send('Emulation.setTouchEmulationEnabled',{enabled:false});
  await open('riemann-study');await click('#md-slider');assert.notEqual((await state()).params.n,8);pass('generic recipe slider');
  await screenshot('riemann-mobile');
  await open('normal-area');const prev=await state();assert.equal(await ev('document.documentElement.mathDiagrams.set({lo:2,hi:1})'),false);assert.deepEqual(await state(),prev);pass('invalid linked parameters rejected atomically');
  await viewport(780,600);
  const revealUrl=pathToFileURL(join(dir,'reveal-light.svg')).href;
  await send('Page.navigate',{url:revealUrl});
  await until(async()=>{try{return await ev('location.href.startsWith('+JSON.stringify(revealUrl)+') && !!document.querySelector("#md-show")')}catch{return false}});
  const visible=()=>ev('getComputedStyle(document.querySelector("#area")).visibility');
  assert.equal(await visible(),'hidden');
  await click('#md-show');assert.equal(await visible(),'visible');
  await screenshot('declarative-reveal-open');
  await click('#md-hide');assert.equal(await visible(),'hidden');
  await ev('document.querySelector("#md-show").focus()');await key('Enter');
  assert.equal(await visible(),'visible');
  await ev('document.querySelector("#md-hide").focus()');await key('Enter');
  assert.equal(await visible(),'hidden');
  pass('script-free SVG fragment links reveal and hide area with mouse and Enter');
  await viewport(1280,950);
  const html=base+'embeds.html';await send('Page.navigate',{url:html});
  await until(async()=>{try{return await ev('document.querySelector("#one")?.contentDocument?.documentElement?.hasAttribute("data-md-ready") && document.querySelector("#two")?.contentDocument?.documentElement?.hasAttribute("data-md-ready") && document.querySelector("#image").complete')}catch{return false}});
  assert.equal(await ev('document.querySelector("#image").naturalWidth'),520);
  assert.equal(await ev('document.querySelector("#one").contentDocument.documentElement.mathDiagrams.set({a:-1})'),true);
  assert.equal(await ev('document.querySelector("#two").contentDocument.documentElement.mathDiagrams.snapshot().params.a'),.8);
  pass('ordinary image fallback and independent embedded SVG documents');
  await screenshot('embed-modes');
  assert.deepEqual(errors,[]);
  assert.deepEqual(requests.filter(u=>/^https?:/.test(u)&&!u.startsWith(base)),[]);
  pass('no browser exceptions and no external network requests');
  writeFileSync(join(dir,'report.json'),JSON.stringify({browser:exe,results,errors,requests,performanceSamples},null,2));
} catch(e){console.error(stderr.slice(-1000));throw e}
finally{server.close();try{socket?.close();browser.kill();await Promise.race([once(browser,'exit'),wait(1500)])}finally{for(const p of pending.values())clearTimeout(p.timer);try{rmSync(profile,{recursive:true,force:true,maxRetries:3,retryDelay:200})}catch{}}}
