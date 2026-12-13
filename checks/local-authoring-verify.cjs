// Score first submissions separately. An explicit reference is a control,
// never a successful model response. Run after local-authoring.cjs.
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const sdk=path.resolve(__dirname,'../sdk');
const pw=require(require.resolve('playwright',{paths:[sdk]}));
const {generateDiagram}=require(sdk);
const out=path.join(sdk,'output','local-authors');
const load=name=>JSON.parse(fs.readFileSync(path.join(out,name+'.json'),'utf8'));
const save=(name,v)=>fs.writeFileSync(path.join(out,name+'.json'),JSON.stringify(v,null,2)+'\n');
const references={
 section:{kind:'sphere-section',schemaVersion:1,id:'new-section',title:'Plane sections of a sphere of radius 2',
  radius:2,height:{range:[-2,2],initial:1.2,snap:[-2,0,2]},camera:{azimuth:-.8,elevation:.35},readouts:['height','radius','area']},
 projection:{...require(path.join(sdk,'examples/projection.json')),id:'new-projection',title:'Orthogonal components of a vector',
  vector:{x:[-3,3],y:[-2.5,2.5],initial:[3,1]},direction:{range:[-1.5,1.5],initial:0,snap:[0]}},
 tangent:{kind:'curve',schemaVersion:1,id:'new-tangent',title:'Tangent to a downward parabola',
  curve:{type:'polynomial',coefficients:[1,0,-.5],label:'f(x) = 1 − x²/2'},viewport:{x:[-3,3],y:[-2,2]},
  points:[{id:'P',x:{min:-2,max:2,initial:1},snap:[-2,0,2]}],constructions:[{type:'tangent',at:'P'}],
  readouts:[{kind:'slope',point:'P',label:'m'}]}
};
const rows=load('results');
assert(rows.length && rows.length<=6);
assert.equal(new Set(rows.map(r=>r.model+'/'+r.key)).size,rows.length);
for(const r of rows)assert(['qwen2.5:3b','qwen2.5:1.5b'].includes(r.model)&&Object.hasOwn(references,r.key));
const docs=[];
for(const [key,spec] of Object.entries(references)){
 const control='control-'+key;
 save(control,spec);docs.push({name:control,key,spec});
}
for(const r of rows){
 if(!r.meetsBrief)continue;
 const name=r.model.replace(':','-')+'-'+r.key;
 docs.push({name,key:r.key,spec:JSON.parse(load(name).raw)});
}
for(const doc of docs){
 const svg=generateDiagram(doc.spec,{mode:'compiled'}).svg;
 const file=path.join(out,doc.name+'.svg');
 if(doc.name.startsWith('control-'))fs.writeFileSync(file,svg);
 else assert.equal(fs.readFileSync(file,'utf8'),svg);
 doc.url=pathToFileURL(file).href;
}
function probe(key){
 const api=document.documentElement.mathDiagram;
 const eq=(v,w)=>{if(!(Math.abs(v-w)<1e-8))throw Error(key+': '+v+' != '+w)};
 const initial=api.snapshot().parameters;
 if(key==='section')eq(initial.height,1.2);
 if(key==='projection'){eq(initial.angle,0);eq(initial.x,3);eq(initial.y,1)}
 if(key==='tangent')eq(initial.P,1);
 let states=0;
 for(const x of [-2,-1,0,1,2]){
  const patch=key==='section'?{height:x}:key==='projection'?{x,y:1,angle:x*.5}:{P:x};
  const o=api.setParameters(patch).observations;
  if(key==='section'){
   eq(o.sphereRadius,2);eq(o.radius**2,4-x*x);eq(o.area,Math.PI*(4-x*x));
  }else if(key==='projection'){
   const [a,b]=o.projection,[u,v]=o.residual;
   eq(a+u,x);eq(b+v,1);eq(u*Math.cos(x*.5)+v*Math.sin(x*.5),0);eq(a*Math.sin(x*.5)-b*Math.cos(x*.5),0);
  }else{
   eq(o.points.P[1],1-x*x/2);eq(o.slopes.P,-x);
   const l=document.querySelector('#canvas line[data-link="construction-0"]');
   const [a,b,c,d]=['x1','y1','x2','y2'].map(k=>Number(l.getAttribute(k)));
   eq((b-d)/(c-a),-x);
  }
  states++;
 }
 return states;
}
(async()=>{
 const report={firstAttempts:rows.length,compiled:rows.filter(r=>r.compiled).length,matched:rows.filter(r=>r.meetsBrief).length,
  note:'One example per brief, no retries. Control diagrams are independent solutions. No local server is required by the delivered SDK.',browsers:{}};
 for(const name of ['chromium','firefox','webkit']){
  const browser=await pw[name].launch({headless:true,args:name==='chromium'?['--disable-gpu']:[],executablePath:process.env[name.toUpperCase()+'_PATH']});
  try{
   const page=await browser.newPage({viewport:{width:720,height:460},reducedMotion:'reduce'});
   const errors=[],checks=[];
   await page.route(/^https?:/,r=>{errors.push(r.request().url());return r.abort()});
   page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(5000);
   for(const doc of docs){
    await page.goto(doc.url);await page.waitForFunction(()=>document.documentElement.mathDiagram);
    if(name==='chromium'){
     await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
     await page.screenshot({path:path.join(out,doc.name+'.png')});
    }
    checks.push({name:doc.name,states:await page.evaluate(probe,doc.key)});
   }
   assert.deepEqual(errors,[]);
   report.browsers[name]={version:browser.version(),checks};
   console.log(name,checks);
  }finally{await browser.close()}
 }
 save('verification',report);
})().catch(e=>{console.error(e);process.exitCode=1});
