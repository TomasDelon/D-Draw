// Independent evaluator of the unchanged first submissions.
// Node >=20, Playwright installed separately. No catalog or player edits.
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {join} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {compileRecipe} from '../interactive/custom.mjs';
import {checkLabels} from '../index.mjs';
import snell,{solveRefraction} from '../examples/benchmark-snell.mjs';
import bisect,{bisection,timeline} from '../examples/benchmark-bisection.mjs';

const dir=fileURLToPath(new URL('../output/authoring-round01/',import.meta.url));
mkdirSync(dir,{recursive:true});
const critical=Math.asin(2/3)*180/Math.PI;
const near=(a,b,tol=1e-8)=>assert(Math.abs(a-b)<=tol,a+' != '+b);
const checkPoint=(p,q)=>{near(p[0],q[0]);near(p[1],q[1]);};
const flatten=n=>[n,...(n.children??[]).flatMap(flatten)];
const role=(s,k,v)=>flatten(s).filter(n=>n.attrs?.[k]===v);
const lineEnds=n=>{
  assert.equal(n.tag,'line','Tagged ray must be a line in this submitted recipe');
  return [[n.attrs.x1,n.attrs.y1],[n.attrs.x2,n.attrs.y2]];
};
const angleOf=(p,q)=>Math.atan2(Math.abs(q[0]-p[0]),Math.abs(q[1]-p[1]))*180/Math.PI;
const bounds=(p)=>assert(p[0]>=0&&p[0]<=520&&p[1]>=0&&p[1]<=300);
const angles=[...Array.from({length:131},(_,i)=>i/2),critical-1e-6,critical,critical+1e-6,12.345,40.123];
const steps=Array.from({length:7},(_,i)=>i);
const report={baseline:'33c09ec7c5bae1442a16aba235a9e2e0d0f8216a',fixtures:{},browsers:{}};
const defs=[
  {name:'snell',def:snell,file:'benchmark-snell',values:angles,key:'angle',motion:undefined,
   browserValues:[0,12.345,25,critical-1e-6,critical,critical+1e-6,65],initial:25},
  {name:'bisection',def:bisect,file:'benchmark-bisection',values:steps,key:'step',motion:timeline,
   browserValues:steps,initial:0}
];
const expectedBracket=k=>{
  const root=Math.SQRT2,n=2**k,lo=1+Math.floor((root-1)*n)/n,hi=lo+1/n;
  return {lo,hi,mid:(lo+hi)/2};
};
function checkSnell(scene,a){
  const expectedTIR=a>critical;
  const r=solveRefraction(a);
  near(r.incidentDegrees,a);
  assert.equal(r.totalInternalReflection,expectedTIR);
  const [inc,ref]=['incident','reflected'].map(k=>{
    const nodes=role(scene,'data-ray',k);assert.equal(nodes.length,1);return lineEnds(nodes[0]);
  });
  const pivot=inc[1];checkPoint(ref[0],pivot);
  const from=inc[0],to=ref[1];
  assert(from[1]>pivot[1]&&to[1]>pivot[1]);
  assert(from[0]<=pivot[0]&&to[0]>=pivot[0]);
  near(angleOf(from,pivot),a);near(angleOf(pivot,to),a);
  const tr=role(scene,'data-ray','transmitted');
  assert.equal(tr.length,expectedTIR?0:1);
  if(expectedTIR)assert.equal(r.transmittedDegrees,null);
  else{
    const t=Math.asin(Math.min(1,1.5*Math.sin(a*Math.PI/180)))*180/Math.PI;
    near(r.transmittedDegrees,a===critical?90:t,1e-6);
    const [p,q]=lineEnds(tr[0]);checkPoint(p,pivot);
    assert(q[0]>=p[0]&&q[1]<=p[1]);near(angleOf(p,q),r.transmittedDegrees,1e-6);
    if(a===critical)near(q[1],p[1]);
    bounds(q);
  }
  [from,pivot,to].forEach(bounds);
  assert.equal(scene.handles.length,1);
  checkPoint(scene.handles[0].at,from);
  near(scene.handles[0].fromPoint(from),a);
}
function checkBisection(scene,k){
  const e=expectedBracket(k);assert.deepEqual(bisection(k),e);
  const brackets=role(scene,'data-role','bracket'),mids=role(scene,'data-role','midpoint');
  assert.equal(brackets.length,1);assert.equal(mids.length,1);
  const [lo,hi]=lineEnds(brackets[0]),mid=mids[0].attrs;
  near(hi[0]-lo[0],350*(e.hi-e.lo));
  near(lo[0],54+350*(e.lo-.85));near(hi[0],54+350*(e.hi-.85));
  near(mid.cx,(lo[0]+hi[0])/2);
  near(mid.cy,137-35*(e.mid**2-2));
  assert(e.lo<Math.SQRT2&&e.hi>Math.SQRT2);
  const green=flatten(scene).find(n=>n.tag==='line'&&n.attrs?.['stroke-linecap']==='butt');
  assert(green,'Expected the surviving half');
  const [start,end]=lineEnds(green),left=e.mid**2>2;
  near(start[0],left?lo[0]:mid.cx);near(end[0],left?mid.cx:hi[0]);
}
for(const f of defs){
  const file=new URL('../examples/'+f.file+'.mjs',import.meta.url);
  const bytes=readFileSync(file),start=performance.now(),compiled=await compileRecipe(file);
  const item=report.fixtures[f.name]={
    sourceBytes:bytes.length,sourceLines:bytes.toString().trimEnd().split('\n').length,
    sha256:createHash('sha256').update(bytes).digest('hex'),
    compileMs:performance.now()-start,labelMode:compiled.describe().labelMode,
    states:f.values.length,themeRenders:0,maximumBytes:0,labelIssueStates:[]
  };
  for(const v of f.values)for(const theme of ['light','dark']){
    const params={[f.key]:v},scene=compiled.scene(params,{theme});
    assert.deepEqual(scene.viewBox,[0,0,520,300]);
    (f.name==='snell'?checkSnell:checkBisection)(scene,v);
    const issues=checkLabels(scene).issues;
    if(issues.length)item.labelIssueStates.push({value:v,theme,issues});
    const xml=compiled.svg(params,{theme,timeline:f.motion});
    assert(xml.includes('id="md-poster"')&&xml.includes('<script'));
    assert.doesNotMatch(xml.slice(0,xml.indexOf('<script')),/(?:NaN|Infinity|merror)/);
    item.maximumBytes=Math.max(item.maximumBytes,Buffer.byteLength(xml));
    item.themeRenders++;
  }
  item.sizeTargetMet=item.maximumBytes<=120000;
  for(const theme of ['light','dark'])writeFileSync(join(dir,f.name+'-'+theme+'.svg'),compiled.svg({}, {theme,timeline:f.motion,interaction:'toolbar'}));
  console.log('STATIC',f.name,JSON.stringify({...item,labelIssueStates:item.labelIssueStates.length}));
}
const pw=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright');
const engines=process.argv.slice(2);if(!engines.length)engines.push('chromium','firefox');
for(const engine of engines){
  const browser=await pw[engine].launch({headless:true});
  const result=report.browsers[engine]={version:browser.version(),fixtures:{}};
  try{
    for(const f of defs){
      let updates=0,gestures=0;
      const errors=[],network=[];
      for(const theme of ['light','dark']){
        const page=await browser.newPage({viewport:{width:780,height:660}});
        page.on('pageerror',e=>errors.push(e.message));
        page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
        page.on('request',r=>{if(/^https?:/.test(r.url()))network.push(r.url())});
        const get=()=>page.evaluate(k=>document.documentElement.mathDiagrams.snapshot().params[k],f.key);
        const set=v=>page.evaluate(({key,value})=>document.documentElement.mathDiagrams.set({[key]:value},false),{key:f.key,value:v});
        try{
          await page.goto(pathToFileURL(join(dir,f.name+'-'+theme+'.svg')).href);
          await page.waitForFunction(()=>document.documentElement.matches('[data-md-ready],[data-md-error]'));
          assert.equal(await page.evaluate(()=>document.documentElement.getAttribute('data-md-error')),null);
          near(await get(),f.initial);
          await page.screenshot({path:join(dir,engine+'-'+f.name+'-'+theme+'-initial.png')});
          for(const value of f.browserValues){
            assert(await set(value),'set rejected '+f.name+' '+value);
            near(await get(),value);
            const art=await page.locator('#md-art').innerHTML();
            if(f.name==='snell'){
              assert.equal(await page.locator('#md-art [data-ray="transmitted"]').count(),value>critical?0:1);
              assert.equal(await page.locator('#md-art [data-ray="incident"]').count(),1);
            }else{
              assert.equal(await page.locator('#md-art [data-role="bracket"]').count(),1);
              const expected=expectedBracket(value);
              const m=await page.locator('#md-art [data-role="midpoint"]').getAttribute('cx');
              near(Number(m),54+350*(expected.mid-.85),1e-3);
            }
            assert(art.includes('data-tex'));
            const exported=await page.evaluate(()=>document.documentElement.mathDiagrams.exportSVG({view:false}));
            assert(!exported.includes('<script'));
            updates++;
          }
          await page.screenshot({path:join(dir,engine+'-'+f.name+'-'+theme+'-end.png')});
          if(f.name==='snell'){
            // Real pointer movement from the handle to a physically meaningful point.
            await set(25);
            const point=await page.locator('#md-handle-angle').evaluate(el=>{
              const m=el.getScreenCTM(),c=new DOMPoint(+el.getAttribute('cx'),+el.getAttribute('cy')).matrixTransform(m);
              const target=new DOMPoint(174-98*Math.sin(Math.PI/6),159+98*Math.cos(Math.PI/6)).matrixTransform(m);
              return {x:c.x,y:c.y,tx:target.x,ty:target.y};
            });
            await page.mouse.move(point.x,point.y);await page.mouse.down();
            await page.mouse.move(point.tx,point.ty,{steps:6});await page.mouse.up();
            near(await get(),30,.5);gestures++;
          }else{
            for(let i=0;i<7;i++){
              assert(await page.evaluate(t=>document.documentElement.mathDiagrams.timeline.seek(t),i/6));
              near(await get(),i);updates++;
            }
            // Keyboard action on the actual discrete slider, not an API call.
            await set(2);
            const slider=page.locator('#md-controls [role="slider"]').first();
            await slider.focus();
            await page.keyboard.press('ArrowRight');
            near(await get(),3);gestures++;
          }
          await page.locator('#md-reset').click();near(await get(),f.initial);gestures++;
          if(theme==='light'){
            await page.setViewportSize({width:390,height:580});
            await set(f.name==='snell'?critical:6);
            await page.screenshot({path:join(dir,engine+'-'+f.name+'-phone.png')});
          }
        }finally{await page.close()}
      }
      assert.deepEqual(errors,[]);assert.deepEqual(network,[]);
      result.fixtures[f.name]={updates,gestures,errors:errors.length,externalRequests:network.length};
      console.log('BROWSER',engine,f.name,JSON.stringify(result.fixtures[f.name]));
    }
  }finally{await browser.close()}
}
writeFileSync(join(dir,'report.json'),JSON.stringify(report,null,2)+'\n');
console.log('PASS independent authoring evaluation');
