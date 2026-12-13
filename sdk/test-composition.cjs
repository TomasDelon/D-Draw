const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {spawnSync} = require('node:child_process');
const {generateDiagram,generateBatch,createBuildSession,createRevision,reviseRevision,
       verifyRevision,rebuildRevision,prepareDirect} = require('./index.cjs');
const curve = require('./examples/cubic-tangent.json');
const affine = require('./examples/construction-affine.json');
const doc = {schemaVersion:1,kind:'composition',base:curve,layers:[
  {input:affine,x:8,y:8,width:112,height:78},
  {input:'triangle',x:490,y:8,width:112,height:78}
]};
const patch = (path,value)=>[{op:'replace',path,value}];
const move = patch('/input/layers/0/y',12);
const editBase = patch('/input/base/points/0/x/initial',1.2);
const editLayer = patch('/input/layers/0/input/points/1/initial',[1,0.5]);
const session=createBuildSession();
function counts(hits,misses){
  assert.equal(session.stats().hits,hits);
  assert.equal(session.stats().misses,misses);
}
const first=createRevision(doc,{},session);
counts(0,3);
const moved=reviseRevision(first.manifest,move,session);
counts(3,3);
const edited=reviseRevision(moved.manifest,editBase,session);
counts(5,4);
const changed=reviseRevision(edited.manifest,editLayer,session);
counts(7,5);
const dark=reviseRevision(changed.manifest,[{op:'add',path:'/options/theme',value:'dark'}],session);
counts(7,8);
assert.equal(dark.manifest.artifact.theme,'dark');
for(const v of [first,moved,edited,changed,dark]){
  assert.deepEqual(rebuildRevision(v.manifest),v);
  assert(verifyRevision(v.manifest,v.artifact).artifactVerified);
}
assert.equal(first.artifact,generateDiagram(doc).svg);
assert.notEqual(first.artifact,moved.artifact);
assert.equal(doc.layers[0].y,8);
assert.equal(changed.manifest.parentRevisionId,edited.manifest.revisionId);
assert.throws(()=>generateDiagram({...doc,extra:true}));
assert.throws(()=>generateDiagram(doc,{mode:'compiled'}));
assert.throws(()=>generateDiagram(curve,{mode:'hybrid'}));
assert.throws(()=>session.generateDiagram(doc,{format:'html'}));
assert.throws(()=>session.generateDiagram(doc,{unrecognized:true}));
assert.throws(()=>session.generateDiagram({...doc,base:doc}));
assert.throws(()=>generateDiagram({...doc,layers:[{...doc.layers[0],input:doc}]}));
assert.throws(()=>session.generateDiagram({...doc,layers:[{...doc.layers[0],x:-1}]}));
assert.throws(()=>session.generateDiagram({...doc,layers:[{...doc.layers[0],artifact:{}}]}));
assert.throws(()=>createBuildSession({maxEntries:0}));
assert.throws(()=>createBuildSession({maxBytes:-1}));
const small=createBuildSession({maxEntries:1});
const a=small.generateDiagram('vector');
a.metrics.sha256='mutated';a.svg='mutated';
assert.deepEqual(small.generateDiagram('vector'),generateDiagram('vector'));
small.generateDiagram('triangle');
small.generateDiagram('vector');
assert.equal(small.stats().misses,3);
assert.equal(small.stats().entries,1);
assert.equal(small.stats().hits,1);
assert.equal(small.generateDiagram({kind:'unknown'}).status,'needs-direct-authoring');
assert.equal(small.stats().entries,1);
small.clear();
assert.deepEqual(small.stats(),{hits:0,misses:0,entries:0,bytes:0});
const tiny=createBuildSession({maxBytes:200});
tiny.generateDiagram('triangle');
assert.equal(tiny.stats().entries,0);
const {profileHash,theme}=prepareDirect({format:'static-svg'});
const direct={kind:'direct-svg',id:'legend',format:'static-svg',theme,profileHash,
  svg:'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 18"><title>Derivative</title><text x="1" y="13">dy/dx</text></svg>'};
const mix={...doc,layers:[{...doc.layers[0],input:direct}]};
const live=createRevision(mix,{},session);
const hybridDir=fs.mkdtempSync(path.join(os.tmpdir(),'hybrid-source-'));
try{
 const file=path.join(hybridDir,'manifest.json');
 fs.writeFileSync(file,JSON.stringify(live.manifest));
 const result=spawnSync(process.execPath,[path.join(__dirname,'generate-cli.cjs'),'revision-source',file],{encoding:'utf8'});
 assert.equal(result.status,1);
 assert.equal(result.stdout,'');
 assert.match(result.stderr,/hybrid artwork/);
}finally{fs.rmSync(hybridDir,{recursive:true})}
assert.deepEqual(rebuildRevision(live.manifest),live);
assert.throws(()=>session.generateDiagram(mix,{theme:'dark'}),/attest/);
assert.throws(()=>session.generateDiagram(mix,{profiles:{project:{axes:'never'}}}),/attest/);
const fallback=generateDiagram(mix,{format:'static-svg'});
assert.equal(fallback.mode,'hybrid');
assert.doesNotMatch(fallback.svg,/<script/);
assert(live.artifact.startsWith(fallback.svg.slice(0,-6)));
console.log('PASS selective layer builds, cold equivalence, profile invalidation, static fallback and bounded session isolation');

const unsupported={...doc,layers:[{...doc.layers[0],input:{kind:'unavailable'}}]};
for(const generate of [generateDiagram,session.generateDiagram]){
  assert.equal(generate(unsupported).status,'needs-direct-authoring');
  assert.throws(()=>generate(unsupported,{mode:'hybrid'}),/Unsupported/);
  assert.throws(()=>generate({...doc,layers:[{...doc.layers[0],input:{kind:'curve'}}]}));
}
const technical=createRevision(require('./examples/projection.json'),require('./examples/settings-technical.json'));
assert.equal(technical.manifest.source.options.mode,'compiled');
assert.deepEqual(rebuildRevision(technical.manifest),technical);
for (const fixture of [affine,curve]) {
  const spec=structuredClone(fixture);
  const isGraph=fixture===affine;
  spec.points.push({...spec.points.at(isGraph?1:0),id:'A'});
  spec.presets=[{name:'Paired',points:isGraph?{U:[0,1],A:[0.3,1]}:{P:1,A:-1}}];
  const expected=generateDiagram(spec).svg;
  assert.equal(session.generateDiagram(spec).svg,expected);
  assert.equal(createRevision(spec).artifact,expected);
}
const folder=fs.mkdtempSync(path.join(os.tmpdir(),'md-series-'));
try{
  const cli=(...args)=>{
    const r=spawnSync(process.execPath,[path.resolve(__dirname,'generate-cli.cjs'),...args],{cwd:folder,encoding:'utf8'});
    assert.equal(r.status,0,r.stderr);
    return r.stdout.trim()?JSON.parse(r.stdout):null;
  };
  const save=(file,data)=>fs.writeFileSync(path.join(folder,file),JSON.stringify(data));
  save('doc.json',doc);
  save('patches.json',[move,editBase,editLayer]);
  cli('revision-create','doc.json','original.svg','original.json');
  const r=cli('revision-series','original.json','patches.json','final.svg','final.json');
  assert.equal(r.cache.hits,4);
  assert.equal(r.cache.misses,5);
  assert.deepEqual(r.history,[moved,edited,changed].map(v=>v.manifest.revisionId));
  assert.equal(r.revisionId,changed.manifest.revisionId);
  assert.equal(fs.readFileSync(path.join(folder,'final.svg'),'utf8'),changed.artifact);
  assert(cli('revision-verify','final.json','final.svg').artifactVerified);
  fs.mkdirSync(path.join(folder,'parts'));
  save('affine.json',affine);
  cli('revision-create','affine.json','map.svg','map.json');
  save('select.json',{shapes:['v'],readouts:[2]});
  cli('component-extract','map.json','select.json','parts/one.json');
  save('parts/list.json',[{component:'one.json',prefix:'a',bindings:{O:'Origin'}},
    {component:'one.json',prefix:'b',bindings:{O:'Origin',U:'a_V'}}]);
  save('base.json',{schemaVersion:1,kind:'construction',id:'joined',title:'Successive images',
    viewport:{x:[-5,5],y:[-4,4]},points:[{id:'Origin',type:'fixed',at:[0,0]}]});
  cli('component-compose','base.json','parts/list.json','joined.json');
  assert.equal(cli('generate','joined.json','joined.svg').status,'ready');
  assert.equal(cli('generate','doc.json','composite.svg').mode,'hybrid');
  console.log('PASS CLI composition, source extraction, relative instance paths and revision series');
}finally{fs.rmSync(folder,{recursive:true,force:true})}

(async()=>{
  const outputs = await generateBatch([doc,mix],{parallel:true});
  assert.deepEqual(outputs.map(x=>x.svg),[first.artifact,live.artifact]);
  console.log('PASS parallel compositions match serial output');
})().catch(error=>{console.error(error);process.exitCode=1});
