// Offline verification of the built package, including trusted direct artwork.
// PLAYWRIGHT_MODULE=/path/to/playwright-core node test-engines.mjs [--smoke] [chromium firefox webkit]
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

const require = createRequire(import.meta.url);
const {generateDiagram, listDiagrams, renderInlinePage} = require('./index.cjs');
const pw = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const smoke = process.argv.includes('--smoke');
const engines = process.argv.slice(2).filter(s => s !== '--smoke');
if (!engines.length) engines.push('chromium','firefox','webkit');
for (const name of engines) assert(['chromium','firefox','webkit'].includes(name), `Unknown browser ${name}`);
const directory = fileURLToPath(new URL('./output/engines/', import.meta.url));
mkdirSync(directory,{recursive:true});
const histogram = values => {
  const data = [...values].sort((a,b) => a-b);
  const percentile = q => data.length ? +data[Math.ceil(q*data.length)-1].toFixed(2) : null;
  return {samples:data.length, median:percentile(.5), p95:percentile(.95), max:percentile(1)};
};
const sha = text => createHash('sha256').update(text).digest('hex');
const load = file => require('./examples/'+file+'.json');
const gestures = {
  'cubic-tangent':['P',-70,0], 'sine-secant':['Q',-64,0], 'construction-inversion':['P',-42,31],
  'construction-altitudes':['C',-32,-25], 'construction-affine':['U',-48,28], 'sphere-section':['height',0,47],
  'secant-configured':['Q',-34,0], 'projection-configured':['vector',-55,31]
};
const data = Object.keys(gestures).map(key => ({input:load(key), key}));
const catalog = listDiagrams();
assert.equal(catalog.length,28);
const policy = `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; frame-src 'none'; object-src 'none'; connect-src 'none'; img-src 'none'; base-uri 'none'">`;
function fixtures(folder) {
  const save = (file,text) => {
    const path = join(folder,file);
    writeFileSync(path,text);
    return {url:pathToFileURL(path).href, bytes:Buffer.byteLength(text), sha256:sha(text)};
  };
  const docs = [];
  function add(input,id,key,presets,theme,profile) {
    const artifact = generateDiagram(input,{mode:'compiled',theme,profile:profile==='default'?{}:load('profile-'+profile)});
    assert.equal(artifact.status,'ready');
    docs.push({id,key,presets,theme,profile,...save(`${key}-${theme}-${profile}.svg`,artifact.svg)});
  }
  for(const theme of ['light','dark']) {
    for(const item of catalog) {
      if(smoke && !['vector','intersections'].includes(item.id)) continue;
      add(item.id,item.id,item.id,item.presets,theme,'default');
    }
    for(const {input,key} of data) {
      if(smoke && !['construction-altitudes','cubic-tangent','projection-configured'].includes(key)) continue;
      for(const profile of smoke?['default']:['default','technical','monochrome']) {
        add(input,input.id,key,(input.presets??[]).map(p=>p.name),theme,profile);
      }
    }
  }
  const directSVG = readFileSync(new URL('./benchmarks/varignon/artifact.svg',import.meta.url),'utf8');
  assert.equal(sha(directSVG),'8df8826e2d8b8a59a701ce253e3f6b76681e796fb501da9fb153f5a8c148b2b9');
  const direct = save('varignon.svg',directSVG);
  const inline = save('inline.html',renderInlinePage([load('cubic-tangent'),load('cubic-tangent'),'vector']).html.replace('<head>','<head>'+policy));
  return {docs,direct,inline};
}

const close = (a,b) => assert(Math.abs(a-b)<1e-8,`${a} != ${b}`);
const sub = (a,b) => a.map((v,i)=>v-b[i]);
const dot = (a,b) => a.reduce((n,x,i)=>n+x*b[i],0);
function verify({id,parameters:p,observations:o,points,area}) {
  switch(id) {
    case 'varignon-direct': {
      const polygon = keys=>Array.from(keys,(k,i)=>{
        const [x,y]=points[k], [u,v]=points[keys[(i+1)%4]];
        return x*v-y*u;
      }).reduce((a,b)=>a+b)/2;
      close(area,polygon('ABCD')); close(area,2*polygon('EFGH')); break;
    }
    case 'cubic-tangent': close(o.points.P[1],(p.P**3-4*p.P)/12); close(o.slopes.P,(3*p.P*p.P-4)/12); break;
    case 'sine-secant': for(const k of ['P','Q']){close(o.points[k][1],Math.sin(p[k]));close(o.slopes[k],Math.cos(p[k]));} break;
    case 'secant-configured': for(const k of ['P','Q']){close(o.points[k][1],p[k]**2);close(o.slopes[k],2*p[k]);} break;
    case 'sphere-section-configured': close(o.radius**2+p.height**2,o.sphereRadius**2); close(o.area,Math.PI*o.radius**2);break;
    case 'orthogonal-projection-configured': close(dot(o.u,o.residual),0);close(dot(o.v,o.v),dot(o.projection,o.projection)+dot(o.residual,o.residual));break;
    case 'circle-inversion': close(Math.hypot(...o.points.P)*Math.hypot(...o.points.Q),4);close(dot(o.points.P,o.points.Q),4);break;
    case 'triangle-altitudes-configured': {
      const {A,B,C,Ha,Hb,Hc}=o.points;
      close(dot(sub(A,Ha),sub(B,C)),0);close(dot(sub(B,Hb),sub(A,C)),0);close(dot(sub(C,Hc),sub(A,B)),0);break;
    }
    case 'affine-map-configured': {
      const {U:[x,y],V:[u,v]}=o.points;
      close(u,1.2*x+.5*y);close(v,-.4*x+1.1*y);break;
    }
    default: return false;
  }
  return true;
}
const snapshot = p=>p.evaluate(()=>document.documentElement.mathDiagram.snapshot());
async function openSVG(page,url,row) {
  const t=performance.now();
  await page.goto(url,{waitUntil:'load'});
  await page.waitForFunction(()=>document.documentElement.mathDiagram || document.documentElement.hasAttribute('data-md-error'));
  row.loadMs=+(performance.now()-t).toFixed(1);
  const {mime,error}=await page.evaluate(()=>({mime:document.contentType,error:document.documentElement.getAttribute('data-md-error')}));
  assert.equal(mime,'image/svg+xml'); assert.equal(error,null);
}
async function exportCheck(page) {
  const result = await page.evaluate(()=>{
    const svg=document.documentElement.mathDiagram.exportSVG();
    const doc=new DOMParser().parseFromString(svg,'image/svg+xml');
    return {svg:doc.documentElement.localName, invalid:!!doc.querySelector('script,parsererror,[data-md-exiting],[data-term]')||/NaN|Infinity/.test(svg)};
  });
  assert.deepEqual(result,{svg:'svg',invalid:false});
}
async function matrix(page,doc,row) {
  await openSVG(page,doc.url,row);
  const states=await page.evaluate(presets=>{
    const root=document.documentElement, api=root.mathDiagram;
    if(root.querySelector('#md-poster')?.getAttribute('display')!=='none') throw Error('Poster did not yield to live artwork');
    function check() {
      const readout=root.querySelector('#md-readout');
      if(!readout || /NaN|Infinity/.test(readout.textContent)||root.getAttribute('data-md-status')) throw Error('Invalid diagram readout');
      const captions=[...root.querySelectorAll('#canvas [data-md-caption]')];
      if(new Set(captions.map(n=>n.dataset.labelId)).size!==captions.length) throw Error('Overlapping caption copies');
      const boxes=captions.map(n=>n.getBoundingClientRect());
      for(const [i,a] of boxes.entries())for(const b of boxes.slice(i+1)) {
        if(Math.min(a.right,b.right)-Math.max(a.left,b.left)>1 && Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1) throw Error('Caption collision');
      }
      return api.snapshot();
    }
    const results=[check()];
    for(const name of presets) {api.applyPreset(name);results.push(check());}
    api.reset();
    if(api.zoomIn().viewport.zoom<=1 || api.fit().viewport.zoom!==1)throw Error('Zoom or fit failed');
    api.reset();return results;
  },doc.presets);
  row.presets=states.length-1;
  row.mathStates=0;
  for(const s of states){assert.equal(s.theme,doc.theme);assert.equal(s.id,doc.id);assert.equal(s.viewport.zoom,1);if(verify(s))row.mathStates++;}
  assert.deepEqual((await snapshot(page)).parameters,states[0].parameters);
  await exportCheck(page);
  if(doc.profile==='default' && gestures[doc.key]) await drag(page,row,...gestures[doc.key]);
  if(doc.key==='vector')await nativeVector(page,row);
}

// The duration starts on the trusted pointer event and ends when the handle's
// coordinates change in the DOM. It excludes the compositor and actual display.
async function drag(page,row,key,dx,dy,direct=false) {
  await page.mouse.move(1,1);
  const before=await snapshot(page);
  const target=direct?'#D':`#canvas .halo[data-link="${key}"]`;
  const [x,y]=await page.evaluate(({target,direct})=>{
    const n=document.querySelector(target);
    if(!n)throw Error('Missing handle '+target);
    const q=new DOMPoint(+n.getAttribute('cx'),+n.getAttribute('cy')).matrixTransform(n.getScreenCTM());
    const staticGroup=document.querySelector('#canvas [data-md-static]');
    const first=staticGroup?.firstElementChild;
    const fixed=[...document.querySelectorAll('#canvas [data-label-fixed]')].map(el=>[el,el.getAttribute('transform')]);
    const slots=()=>[...document.querySelectorAll('#md-readout g text')].map(n=>n.firstElementChild?.getAttribute('x'));
    const positions=slots();
    const cue=()=>direct?getComputedStyle(document.querySelector('#halo')).visibility==='visible':Number(getComputedStyle(n).opacity)>.25;
    if(cue())throw Error('Handle visible before hover');
    let t;
    const times=[];
    window.addEventListener('pointermove',e=>{if(e.isTrusted&&e.buttons===1)t=performance.now()},true);
    new MutationObserver(()=>{if(t!==undefined){times.push(performance.now()-t);t=undefined;}}).observe(n,{attributes:true,attributeFilter:['cx','cy']});
    window.probe={times,cue,check:()=>{
      if(!direct && (staticGroup!==document.querySelector('#canvas [data-md-static]')||first!==staticGroup.firstElementChild))throw Error('Static layer replaced');
      if(fixed.some(([el,pos])=>!el.isConnected||el.getAttribute('transform')!==pos))throw Error('Fixed label moved');
      if(document.querySelector('#canvas .subdued,#canvas .context-dim'))throw Error('Dimmed during drag');
      if(slots().some((x,i)=>Math.abs(+x-positions[i])>.5))throw Error('Readout columns shifted');
    }};
    return [q.x,q.y];
  },{target,direct});
  await page.mouse.move(x,y);
  await page.waitForFunction(()=>window.probe.cue());
  row.hover=true;
  const count=smoke?6:12;
  const samples=new Set();
  await page.mouse.down();
  try {
    for(let i=1;i<=count;i++) {
      await page.mouse.move(x+dx*i/count,y+dy*i/count);
      const s=await page.evaluate(async()=>{
        await new Promise(requestAnimationFrame);
        window.probe.check();
        return document.documentElement.mathDiagram.snapshot();
      });
      assert(verify(s));row.mathStates++;
      samples.add(JSON.stringify(s.parameters));
    }
  }finally{await page.mouse.up();}
  row.pointerToDomMs=await page.evaluate(()=>window.probe.times);
  row.distinct=samples.size;
  assert(row.distinct>=Math.ceil(count*.5),`Few distinct positions (${row.distinct}/${count})`);
  assert(row.pointerToDomMs.length>=Math.ceil(count*.4),'Too few timed pointer updates');
  assert.notDeepEqual((await snapshot(page)).parameters,before.parameters);
  await exportCheck(page);
  await page.mouse.move(1,1);
  if(direct) {
    // A keyboard focus ring legitimately stays up while the handle owns focus.
    row.focusRingAfterPointerExit=await page.evaluate(()=>{
      const handle=document.getElementById('D');
      const visible=handle.matches(':focus-visible');
      if(visible)handle.blur();
      return visible;
    });
  }
  await page.waitForFunction(()=>!window.probe.cue());
  await page.evaluate(()=>document.documentElement.mathDiagram.undo());
  assert.deepEqual((await snapshot(page)).parameters,before.parameters);
  row.drag=true;
}
async function nativeVector(page,row) {
  const before=await snapshot(page);
  const handle=page.locator('#md-handle-vectorX');
  const b=await handle.boundingBox();assert(b,'Vector handle missing');
  const x=b.x+b.width/2, y=b.y+b.height/2;
  await page.mouse.move(x,y);await page.mouse.down();
  try{await page.mouse.move(x-42,y+26,{steps:8});}finally{await page.mouse.up();}
  await page.waitForFunction(p=>document.documentElement.mathDiagram.snapshot().parameters.vectorX<p,before.parameters.vectorX);
  const v=(await snapshot(page)).parameters;
  assert(v.vectorY<before.parameters.vectorY);
  row.drag=true;
  await handle.focus();await page.keyboard.press('ArrowRight');
  await page.waitForFunction(p=>document.documentElement.mathDiagram.snapshot().parameters.vectorX>p,v.vectorX);
  row.keyboard=true;
  await page.evaluate(()=>document.documentElement.mathDiagram.reset());
  assert.deepEqual((await snapshot(page)).parameters,before.parameters);
}
async function captions(page,url,row) {
  await openSVG(page,url,row);
  await page.evaluate(()=>{window.caption=document.querySelector('#canvas [data-label-id="circle-status"]')});
  for(const preset of ['Inside','Internal touch','Separate','External touch','Two crossings']){
    const same=await page.evaluate(name=>{
      document.documentElement.mathDiagram.applyPreset(name);
      const nodes=document.querySelectorAll('#canvas [data-label-id="circle-status"]');
      return nodes.length===1&&nodes[0]===window.caption;
    },preset);
    assert(same,'Caption disappeared or duplicated');await page.waitForTimeout(35);
  }
  await page.waitForFunction(()=>window.caption.textContent==='Two intersections' && +getComputedStyle(window.caption).fillOpacity>.95);
  const latest=await page.evaluate(()=>{
    const api=document.documentElement.mathDiagram;
    api.applyPreset('Separate');
    const xml=api.exportSVG();
    return xml.includes('Disjoint circles')&&!xml.includes('Two intersections');
  });
  assert(latest,'Export contains stale caption');row.captionChanges=6;
}
async function mobile(page,url,row) {
  await page.goto(url);
  const states=await page.evaluate(()=>{
    if(document.querySelector('iframe,object,embed'))throw Error('Nested document');
    if(document.documentElement.scrollWidth>innerWidth)throw Error('Unexpected horizontal overflow');
    if(window.diagrams?.length!==3||window.diagrams.some(d=>d.mode!=='interactive'||!(d.element.getRootNode() instanceof ShadowRoot)))throw Error('Inline mount failed');
    return window.diagrams.map(d=>d.api.snapshot());
  });
  const n=page.locator('#diagram-0 [data-control="P"]');
  await n.focus();await page.keyboard.press('ArrowLeft');
  const after=await page.evaluate(()=>window.diagrams.map(d=>d.api.snapshot()));
  assert(after[0].parameters.P<states[0].parameters.P);
  assert.deepEqual(after.slice(1),states.slice(1));
  await page.evaluate(()=>window.diagrams[0].destroy());
  assert.equal(await page.locator('#diagram-0').getAttribute('data-md-inline-mode'),'static');
  assert(await page.locator('#diagram-0 svg').first().isVisible());
  assert.deepEqual(await page.evaluate(()=>window.diagrams[1].api.snapshot()),states[1]);
  row.isolatedInstances=3;
}
async function noScript(page,url,row) {
  await page.goto(url);
  const posters=await page.locator('.diagram>svg').all();assert.equal(posters.length,3);
  for(const item of posters)assert(await item.isVisible());
  row.visiblePosters=posters.length;
}
async function touch(page,url,row,name) {
  await openSVG(page,url,row);
  const [x,y]=await page.evaluate(()=>{
    window.taps=0;
    window.addEventListener('pointerdown',e=>{if(e.isTrusted&&e.pointerType==='touch')window.taps++},true);
    const n=document.querySelector('#canvas line[data-link="BC"]');
    const q=n.getPointAtLength(n.getTotalLength()/2).matrixTransform(n.getScreenCTM());
    return [q.x,q.y];
  });
  for(const expected of ['BC','none']) {
    await page.touchscreen.tap(x,y);
    await page.waitForFunction(v=>document.documentElement.mathDiagram.snapshot().parameters.reveal===v,expected);
  }
  row.touchTaps=await page.evaluate(()=>window.taps);assert.equal(row.touchTaps,2);
  if(name!=='chromium')return;
  const cdp=await page.context().newCDPSession(page);
  await page.reload();
  await page.waitForFunction(()=>!!document.documentElement.mathDiagram);
  const point=await page.evaluate(()=>{
    window.events=[];
    for(const event of ['pointerdown','pointermove','pointerup','pointercancel'])
      window.addEventListener(event,e=>window.events.push([e.type,e.pointerType,e.clientX,e.clientY]),true);
    const n=document.querySelector('#canvas .halo[data-link="C"]');
    const q=new DOMPoint(+n.getAttribute('cx'),+n.getAttribute('cy')).matrixTransform(n.getScreenCTM());
    return [q.x,q.y];
  });
  const start=await snapshot(page);
  try {
    for(let i=0;i<=8;i++){
      await cdp.send('Input.dispatchTouchEvent',{type:i?'touchMove':'touchStart',touchPoints:[{x:point[0]+i*3,y:point[1]+i*2,id:1,force:1,radiusX:1,radiusY:1}]});
      await page.evaluate(()=>new Promise(requestAnimationFrame));
    }
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  }finally{await cdp.detach();}
  const end=await snapshot(page);
  const events=await page.evaluate(()=>window.events);
  assert(end.parameters.CX>start.parameters.CX&&end.parameters.CY<start.parameters.CY,JSON.stringify({point,events,start:start.parameters,end:end.parameters}));
  assert(events.length>=3&&events.every(e=>e[1]==='touch')&&events.at(-1)[0]==='pointerup');
  assert(verify(end));row.touchDrag=true;
}

async function run(name,{docs,direct,inline}) {
  const budget=Number(process.env.MD_MAX_P95_MS??100);
  assert(Number.isFinite(budget)&&budget>0);
  const report={engine:name,transport:'file',smoke,pointerToDomBudgetMs:budget,passed:false,cases:[]};
  let browser;
  const pages=new Map();
  const phone={width:390,height:760}, desktop={width:960,height:660};
  async function test(id,options,fn,meta={}) {
    const row={id,...meta,passed:false,errors:[],network:[]};report.cases.push(row);
    const key=JSON.stringify(options);
    let page=pages.get(key);
    const error=e=>row.errors.push(e.message);
    const request=r=>{if(/^https?:/.test(r.url()))row.network.push(r.url())};
    try {
      if(!page){
        // WebKit also blocks local file URLs when Playwright's offline switch
        // is enabled. Reject every HTTP(S) request before it can leave.
        page=await browser.newPage({offline:name!=='webkit',reducedMotion:'reduce',serviceWorkers:'block',...options});
        if(name==='webkit')await page.context().route(/^https?:/i,route=>route.abort());
        page.setDefaultTimeout(4500);pages.set(key,page);
      }
      page.on('pageerror',error);page.on('request',request);
      await fn(page,row);
      assert.deepEqual(row.errors,[]);assert.deepEqual(row.network,[]);
      row.passed=true;
    }catch(e){
      row.failure=(e.stack||e.message).split('\n').slice(0,5).join('\n');
      console.error('FAIL',name,id,row.failure);
      await page?.close().catch(()=>{});pages.delete(key);
    }finally{page?.off('pageerror',error);page?.off('request',request);}
  }
  try {
    const executablePath=process.env[name.toUpperCase()+'_PATH'];
    browser=await pw[name].launch({headless:true,...(executablePath?{executablePath}:{})});
    report.version=browser.version();
    console.log('Testing',name,report.version);
    for(const doc of docs) {
      const {key,theme,profile,bytes,sha256}=doc;
      await test([key,theme,profile].join('/'),{viewport:theme==='light'?desktop:phone},(page,row)=>matrix(page,doc,row),{kind:'compiled',theme,profile,bytes,sha256});
    }
    const find=key=>docs.find(d=>d.key===key&&d.profile==='default'&&d.theme==='light').url;
    await test('direct-varignon',{viewport:desktop},async(page,row)=>{
      await openSVG(page,direct.url,row);
      assert(verify(await snapshot(page)));row.mathStates=1;
      await drag(page,row,'D',40,28,true);
    },{kind:'direct',sha256:direct.sha256,bytes:direct.bytes});
    await test('animated-captions',{viewport:desktop,reducedMotion:'no-preference'},(page,row)=>captions(page,find('intersections'),row));
    await test('inline-mobile-csp',{viewport:phone},(page,row)=>mobile(page,inline.url,row));
    await test('inline-no-script',{viewport:phone,javaScriptEnabled:false},(page,row)=>noScript(page,inline.url,row));
    await test('touch-input',{viewport:phone,hasTouch:true},(page,row)=>touch(page,find('construction-altitudes'),row,name));
    const all=report.cases;
    const sum=key=>all.reduce((n,item)=>n+Number(item[key]??0),0);
    const timings=histogram(all.flatMap(r=>r.pointerToDomMs??[]));
    report.summary={passed:sum('passed'),total:all.length,compiledSVGs:all.filter(c=>c.kind==='compiled'&&c.passed).length,
      mathStates:sum('mathStates'),presets:sum('presets'),mouseDrags:sum('drag'),touchTaps:sum('touchTaps'),touchDrags:sum('touchDrag'),
      loadMs:histogram(all.filter(r=>r.kind==='compiled'&&Number.isFinite(r.loadMs)).map(r=>r.loadMs)),pointerToDomMs:timings};
    console.log(name,JSON.stringify(report.summary));
    assert(timings.samples&&timings.p95<=budget,`Pointer to DOM p95 ${timings.p95} ms exceeds ${budget} ms or no samples`);
    report.passed=all.every(r=>r.passed);
  }catch(e){report.error=String(e.message||e).slice(0,1600);console.error(name,report.error);}
  finally {
    await browser?.close().catch(()=>{});
    writeFileSync(join(directory,name+(smoke?'-smoke':'')+'.json'),JSON.stringify(report,null,2)+'\n');
    if(!report.passed)process.exitCode=1;
  }
}
const folder=mkdtempSync(join(tmpdir(),'math-diagrams-'));
try {
  const files=fixtures(folder);
  for(const name of engines)await run(name,files);
}finally{rmSync(folder,{recursive:true,force:true});}
