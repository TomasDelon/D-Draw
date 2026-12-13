// Independent browser audit. Run with PLAYWRIGHT_MODULE=/path/to/playwright-core
// node benchmarks/trials/test.mjs [chromium firefox webkit].
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import assert from 'node:assert/strict';

const require=createRequire(import.meta.url);
const {generateDiagram,prepareDirect,acceptDirect}=require('../../index.cjs');
const pw=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const engines=process.argv.length>2?process.argv.slice(2):['chromium','firefox','webkit'];
for(const name of engines)assert(['chromium','firefox','webkit'].includes(name));
const output=fileURLToPath(new URL('../../output/trials/',import.meta.url));
mkdirSync(output,{recursive:true});
const sha=text=>createHash('sha256').update(text).digest('hex');
const close=(x,y,tol=1e-8)=>assert(Number.isFinite(x)&&Number.isFinite(y)&&Math.abs(x-y)<=tol,`${x} != ${y}`);
const pair=(actual,expected,tol)=>{assert.equal(actual.length,expected.length);expected.forEach((x,i)=>close(actual[i],x,tol))};
const trials=[
  {name:'projection',file:'a/projection.json',id:'orthogonal-components',digest:'b23c8461ddb103a054e14d80a56150754402b14e91d94c702e5922696188bae2',
   target:'#canvas .halo[data-link="vector"]',key:'#canvas [data-control="vector"]',delta:[-80,50],poster:'#md-poster circle',
   edges:[[0,0,0],[0,-2,0],[3,0,0],[-3.25,-2.5,-1.5],[3.25,2.5,1.5],[-2.1,1,.47]]},
  {name:'probability',file:'a/probability.svg',id:'linear-density',digest:'0f9ba6065717d108e923a0544fa540ca22ceec5d737339736d9dc863d36c738c',
   target:'#prob-hit',key:'#prob-threshold',delta:[-112,10],poster:'#prob-area',edges:[-1,0,.001,1/3,.5,.999,1,2].map(t=>[t])},
  {name:'tangent',file:'b/tangent.json',id:'sine-tangent',digest:'c80b8dd9ed52469b3040e28c3bee107fb193c32d427c083c2051c67456aaf503',
   target:'#canvas .halo[data-link="P"]',key:'#canvas [data-control="P"]',delta:[110,-24],poster:'#md-poster polyline',
   edges:[-3,-2,-1,0,1,2,3].map(n=>[n*Math.PI/2]).concat([[.0123],[-3.87]])},
  {name:'conjugate',file:'b/conjugate.svg',id:'complex-conjugate',digest:'665c637f1f58ddd7699d1ec5581370757670155adcc133437734d246f17bb5a3',
   target:'#cj-z',key:'#cj-z',delta:[-108,90],poster:'#cj-z',edges:[[0,0],[3,0],[0,-2],[6,4],[-6,-4],[8,-9],[-3.75,2.25]]}
];
// These submissions attest to the original 48 ms label timing. Run them
// against that exact profile even when the product defaults evolve.
const trialOptions={profile:{animation:{labelMs:48}}};
const profile=prepareDirect(trialOptions);
assert.equal(profile.profileHash,'e11e0a364df55c1690782d693ebc3b2832de41d80090642b2852549f7f081069');
function build(t) {
  const source=readFileSync(new URL(t.file,import.meta.url),'utf8');
  assert.equal(sha(source),t.digest,'Trial source changed: '+t.file);
  const compiled=t.file.endsWith('.json');
  const result=compiled?generateDiagram(JSON.parse(source),{...trialOptions,mode:'compiled'}):acceptDirect({
    kind:'direct-svg',id:t.id,svg:source,profileHash:profile.profileHash,theme:'light',format:'interactive-svg'
  },trialOptions);
  assert.equal(result.status,'ready');assert.equal(result.id,t.id);
  if(!compiled){assert.equal(result.svg,source);assert.deepEqual(result.validation.reviewWarnings,[]);}
  const path=join(output,t.name+'.svg');writeFileSync(path,result.svg);
  return {...t,url:pathToFileURL(path).href,metadata:{id:t.id,mode:result.mode,file:t.file,sourceBytes:Buffer.byteLength(source),
    sourceSha256:t.digest,svgBytes:Buffer.byteLength(result.svg),svgSha256:sha(result.svg)}};
}
const files=trials.map(build);

// Check the actual drawing against independent coordinates in the diagram's
// local coordinate system. SVG matrices affect the input device separately.
function inspect(name) {
  const root=document.documentElement, s=root.mathDiagram.snapshot();
  const get=selector=>root.querySelector(selector);
  const coords=(selector,keys)=>keys.map(k=>{const n=get(selector);if(!n?.hasAttribute(k))throw Error('Missing '+selector+' '+k);return Number(n.getAttribute(k))});
  const circle=selector=>coords(selector,['cx','cy']);
  const line=selector=>coords(selector,['x1','y1','x2','y2']);
  const numbers=text=>text.match(/-?\d+(?:\.\d+)?(?:e[+-]?\d+)?/gi).map(Number);
  switch(name) {
    case 'tangent':return {s,point:circle('#canvas .halo[data-link="P"]'),line:line('#canvas line[data-link="construction-0"]')};
    case 'projection':return {s,tip:circle('#canvas .halo[data-link="vector"]'),foot:circle('#canvas circle[data-link="projection"]:not(.halo),#canvas circle[data-link="vector"]:not(.halo):last-of-type')};
    case 'probability':return {s,triangle:numbers(get('#prob-area').getAttribute('d')),translation:numbers(get('#prob-threshold').getAttribute('transform')),
      height:coords('#prob-limit',['y2'])[0],values:['#prob-t-value','#prob-f-value'].map(id=>Number(get(id).textContent))};
    case 'conjugate':return {s,z:circle('#cj-z'),bar:circle('#cj-bar'),mirror:line('#cj-mirror'),modulus:Number(get('#cj-modulus').textContent)};
  }
}
function check(name,d,expected) {
  const {s}=d,p=s.parameters,o=s.observations;
  let values;
  if(name==='projection'){
    const {x,y,angle}=p, a=Math.cos(angle), b=Math.sin(angle), c=x*a+y*b;
    const [u,v]=[a*c,b*c];
    pair(o.u,[a,b]);pair(o.v,[x,y]);pair(o.projection,[u,v]);pair(o.residual,[x-u,y-v]);
    close(a*o.residual[0]+b*o.residual[1],0);
    close(x*x+y*y,u*u+v*v+(x-u)**2+(y-v)**2);
    pair(d.tip,[320+x*260/9,180-y*260/9],.002);
    pair(d.foot,[320+u*260/9,180-v*260/9],.002);
    values=[x,y,angle];
  }else if(name==='tangent'){
    const x=p.P,y=Math.sin(x),m=Math.cos(x);
    pair(o.points.P,[x,y]);close(o.slopes.P,m);
    pair(d.point,[320+49.6*x,182-49.6*y],.002);
    const [x1,y1,x2,y2]=d.line;
    assert(Math.abs(x2-x1)>1);close((y1-y2)/(x2-x1),m,.0001);
    close(y1-m*(d.point[0]-x1),d.point[1],.005);
    values=[x];
  }else if(name==='probability'){
    const t=s.t;
    assert(t>=0&&t<=1);close(s.probability,t**2);
    pair(d.translation,[80+480*t,300]);close(d.height,-240*t);
    pair(d.triangle,[80,300,80+480*t,300-240*t]);
    close((d.triangle[2]-80)*(300-d.triangle[3])/(2*480*120),s.probability);
    pair(d.values,[t,s.probability],.005000001);values=[t];
  }else{
    const {x,y}=s;
    assert(Math.abs(x)<=6&&Math.abs(y)<=4);
    pair(s.conjugate,[x,-y]);close(s.modulus**2,x*x+y*y);
    close(s.modulus,Math.hypot(...s.conjugate));close(d.modulus,s.modulus,.005000001);
    pair(d.z,[320+38*x,205-38*y]);pair(d.bar,[320+38*x,205+38*y]);pair(d.mirror,[...d.z,...d.bar]);
    values=[x,y];
  }
  if(expected)pair(values,expected);
  return values;
}
function apply([name,args]){
  const api=document.documentElement.mathDiagram;
  switch(name) {
    case 'probability':api.setThreshold(...args);break;
    case 'conjugate':api.setPoint(...args);break;
    case 'projection':api.setParameters({x:args[0],y:args[1],angle:args[2]});break;
    case 'tangent':api.setParameters({P:args[0]});break;
  }
}
async function exercise(page,t,row) {
  await page.goto(t.url);
  await page.waitForFunction(()=>!!document.documentElement.mathDiagram);
  assert.equal(await page.evaluate(()=>document.contentType),'image/svg+xml');
  const sample=async expected=>{
    const values=check(t.name,await page.evaluate(inspect,t.name),expected);
    row.checkedStates++;return values;
  };
  const initial=await sample({projection:[3,2,-Math.atan(.25)],tangent:[0],conjugate:[2,1],probability:[.6]}[t.name]);
  const b=await page.locator(t.target).boundingBox();
  assert(b);
  const x=b.x+b.width/2,y=b.y+b.height/2;
  const samples=new Set();
  await page.mouse.move(x,y);await page.mouse.down();
  try {
    for(let i=1;i<=12;i++){
      await page.mouse.move(x+t.delta[0]*i/12,y+t.delta[1]*i/12);
      await page.evaluate(()=>new Promise(requestAnimationFrame));
      samples.add(JSON.stringify(await sample()));
    }
  }finally{await page.mouse.up();}
  const moved=await sample();
  assert.notDeepEqual(moved,initial);assert(samples.size>=8,'Insufficient distinct pointer positions');
  row.dragSamples=12;row.distinctPositions=samples.size;
  const exportResult=await page.evaluate(name=>{
    const api=document.documentElement.mathDiagram, svg=api.exportSVG();
    const doc=new DOMParser().parseFromString(svg,'image/svg+xml');
    const direct=name==='conjugate'?['#cj-z','#cj-bar','#cj-mirror','#cj-modulus']:
      name==='probability'?['#prob-area','#prob-limit','#prob-t-value','#prob-f-value']:[];
    const same=direct.every(sel=>{
      const a=document.querySelector(sel),b=doc.querySelector(sel);
      return a&&b&&['cx','cy','x1','y1','x2','y2','d'].every(k=>a.getAttribute(k)===b.getAttribute(k))&&a.textContent===b.textContent;
    });
    return doc.documentElement.localName==='svg'&&same&&!doc.querySelector('script,parsererror,[data-control],[tabindex]')&&!/NaN|Infinity/.test(svg);
  },t.name);
  assert(exportResult,'Invalid or stale export');row.scriptFreeExport=true;
  await page.evaluate(()=>document.documentElement.mathDiagram.reset());
  await sample(initial);
  await page.locator(t.key).focus();
  await page.keyboard.press('ArrowLeft');
  const left=await sample();assert(left[0]<initial[0],'Left arrow did not decrease the input');
  await page.keyboard.press('ArrowRight');
  await sample(initial);row.arrowKeys=2;
  for(const args of t.edges) {
    const clamp=(v,a,b)=>Math.max(a,Math.min(v,b));
    const expected=t.name==='probability'?[clamp(args[0],0,1)]:t.name==='conjugate'?[clamp(args[0],-6,6),clamp(args[1],-4,4)]:args;
    await page.evaluate(apply,[t.name,args]);
    await sample(expected);
    if(t.name==='conjugate'){
      const c=await page.evaluate(()=>document.documentElement.mathDiagram.snapshot().conjugate);
      await page.evaluate(apply,[t.name,c]);
      const twice=await page.evaluate(()=>document.documentElement.mathDiagram.snapshot().conjugate);
      pair(twice,expected);await sample(c);row.involutions++;
    }
    row.edgeCases++;
  }
  const bad=[NaN,Infinity,-Infinity,'0',null];
  if(t.metadata.mode==='compiled')bad.push(99);
  const before=await sample();
  for(const value of bad) {
    const args=[...initial];args[0]=value;
    await assert.rejects(page.evaluate(apply,[t.name,args]),/finite|domain|state/i);
    await sample(before);row.rejectedInputs++;
  }
  await page.evaluate(()=>document.documentElement.mathDiagram.reset());await sample(initial);
}
async function run(name) {
  const report={browser:name,passed:false,cases:[],errors:[],network:[]};
  let browser;
  try{
    const executablePath=process.env[name.toUpperCase()+'_PATH'];
    browser=await pw[name].launch({headless:true,...(executablePath?{executablePath}:{})});
    report.version=browser.version();
    const newPage=async javaScriptEnabled=>{
      const p=await browser.newPage({viewport:{width:960,height:660},javaScriptEnabled,offline:name!=='webkit',reducedMotion:'reduce',serviceWorkers:'block'});
      p.setDefaultTimeout(5500);
      if(name==='webkit')await p.context().route(/^https?:/i,route=>route.abort());
      p.on('pageerror',e=>report.errors.push(e.message));
      p.on('request',r=>{if(/^https?:/.test(r.url()))report.network.push(r.url())});return p;
    };
    const poster=await newPage(false), live=await newPage(true);
    for(const t of files){
      const row={...t.metadata,passed:false,checkedStates:0,edgeCases:0,rejectedInputs:0,involutions:0};
      report.cases.push(row);
      try{
        await poster.goto(t.url);
        assert(await poster.locator(t.poster).first().isVisible(),'No visible drawing with scripts disabled');
        assert.equal(await poster.locator('[data-md-direct-ready],[data-md-portable]').count(),0);
        row.staticFallback=true;
        await exercise(live,t,row);
        row.passed=true;
      }catch(e){row.error=(e.stack||e.message).split('\n').slice(0,6).join('\n');console.error(name,t.name,row.error);}
    }
    report.passed=report.cases.every(c=>c.passed)&&!report.errors.length&&!report.network.length;
    console.log(name,report.version,report.cases.map(c=>[c.id,c.passed,c.checkedStates]),report.errors,report.network);
  }catch(e){report.error=e.message.slice(0,1200);console.error(name,report.error);}
  finally{
    await browser?.close().catch(()=>{});
    writeFileSync(join(output,name+'.json'),JSON.stringify(report,null,2)+'\n');
    if(!report.passed)process.exitCode=1;
  }
}
for(const name of engines)await run(name);
