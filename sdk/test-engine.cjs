// These hashes were captured from alpha.17 static SVGs. Only the sphere's
// nonprinting mesh attributes were normalized before recording the hashes.
const {generateDiagram:g,listDiagrams,generateBatch}=require('./index.cjs');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const vm=require('node:vm'),crypto=require('node:crypto'),zlib=require('node:zlib');
const sha=s=>crypto.createHash('sha256').update(s).digest('hex');
const baseline={
 triangle:['f39a7c5aef7c360f0b0e901e2ad53b57101ec744d3db3e080588782cf3c4df96','32029ff6d38f97485980eaded9e2e890ef353865c5b4ce336930f6d0c37c9267',97496,22],
 vector:['01de6bd868ec3912ce7043dd21133fa0bbcb8364bdd493ed1e09d28a10cc8fb6','068a13f32d29519a7c96249ceeb4c9d7650eb09758ee56dd366ea80c80cd5a24',104759,23],
 secant:['ad0bcb769f306622405bebd1fd87528e89fe228cfdc6d1a849c52024f5032a8a','912eff9ca6505939ad0f10e59a070d55aa18acc6ee306afa92884094a8b62ec4',113750,18],
 sphere:['9f3d740a3626914fb1fb4ff5692d8c15fba9c4f9d076fc7923b13fb510369a6d','d7b298fdce12166e3951f7b8cab2d812b03e5cfa92ea6d09ad724f02f71858fb',834641,20]
};
const dir=path.resolve(__dirname,'output/engine');
fs.mkdirSync(dir,{recursive:true});
const report={staticComparisons:0,presetComparisons:0,light:{},profileChecks:0};
const profile={
 palette:{light:{primary:'#8d193c',secondary:'#0c5c4b',tertiary:'#975214',paper:'#fffdf9',ink:'#121912'},dark:{primary:'#fbace2',secondary:'#7af9c5',tertiary:'#fe9922',paper:'#1b1921',ink:'#fffaf9'}},
 typography:{math:'mono',text:'sans',scale:1.07},geometry:{strokeScale:1.25,pointScale:1.1,dashScale:1.4},
 animation:{reducedMotion:'always'},interaction:{snapping:'never',zoom:false,hover:false}
};
const onlyGeometry=s=>[...s.matchAll(/\b(?:d|x|y|cx|cy|x1|x2|y1|y2|viewBox|points|transform)="[^"]+"/g)].map(m=>m[0]);
const art=s=>{const start=s.indexOf('<svg x="0"'),end=s.lastIndexOf('</svg><text ');assert(start>0&&end>start);return s.slice(start,end+6)};
for(const {id,presets} of listDiagrams().filter(d=>d.native)){
 const data=baseline[id];assert(data);
 for(const [i,theme] of ['light','dark'].entries()){
  const a=g(id,{theme,mode:'compiled'}),b=g(id,{theme,format:'static-svg'}),c=g(id,{theme,format:'inline-svg'});
  assert.equal(sha(b.svg),data[i],id+'-'+theme+' poster');
  assert.equal(c.svg,b.svg);assert(a.svg.startsWith(b.svg.slice(0,-6)));
  assert.equal(b.metrics.nativeFactories,0);
  assert(a.metrics.nativeFactories<data[3]);assert(a.metrics.bytes<data[2]);
  const live=zlib.gunzipSync(Buffer.from(a.svg.match(/atob\('([A-Za-z0-9+/=]+)'\)/)[1],'base64')).toString();
  assert.doesNotMatch(live,/function (?:TorusCycles|Helix|RiemannStudy|ParaboloidSectionStudy|normalizeTimeline|sampleTimeline|boot)\(/);
  if(id!=='sphere')assert.doesNotMatch(live,/class Scene3D|function SphereSection/);
  new vm.Script(live);new vm.Script(c.initializer);report.staticComparisons++;
  if(!i)report.light[id]={alpha17Bytes:data[2],bytes:a.metrics.bytes,modules:a.metrics.nativeFactories,removedBytes:data[2]-a.metrics.bytes};
  const recolored=g(id,{mode:'compiled',theme,profile,format:'static-svg'});
  assert.deepEqual(onlyGeometry(art(recolored.svg)),onlyGeometry(art(b.svg)),id+' original framing after styling');
  const irrelevant=g(id,{mode:'compiled',theme,profile:{palette:{light:{warning:'#ff00ff'}}},format:'static-svg'});
  assert.equal(sha(irrelevant.svg),data[i],id+' unrelated settings preserve poster');
  for(const preset of presets){
   const opts={preset,mode:'compiled',theme,posterQuality:'preview',format:'static-svg'};
   const ref=g(id,opts),styled=g(id,{...opts,profile});
   assert.equal(styled.id,id);assert.deepEqual(styled.profileCoverage.unsupported,[]);
   assert(styled.svg.includes(profile.palette[theme].paper));assert(styled.svg.includes(profile.palette[theme].ink));
   assert(styled.svg.includes('ui-monospace'));assert.doesNotMatch(styled.svg,/NaN|undefined|Infinity|<script/);
   assert.deepEqual(onlyGeometry(art(styled.svg)),onlyGeometry(art(ref.svg)),id+' '+preset+' geometry');
   report.presetComparisons++;
  }
 }
 const a=g(id,{profile,format:'inline-svg'});new vm.Script(a.initializer);
 assert.equal(a.status,'ready');
 assert(a.initializer.includes('function mountOriginal('));
 assert(a.initializer.includes('function setParameters('));
 assert.equal(g(id,{profile:{precision:{lengths:1}}}).status,'needs-direct-authoring');
 report.profileChecks++;
}
const svg=(id,profile)=>g(id,{mode:'compiled',profile,format:'static-svg'}).svg;
const noAxes=svg('secant',{grid:'never',axes:'never'});
assert.doesNotMatch(noAxes,/stroke-opacity="0.18"|data-tex="[xy]"/);
assert.match(noAxes,/data-tex="Q"/);
assert.match(svg('secant',{palette:{light:{grid:'#a67b88'}}}),/stroke="#a67b88"/);
assert.doesNotMatch(svg('vector',{vectors:{arrowhead:'none'}}),/marker-end="/);
assert.match(svg('vector',{vectors:{arrowSize:13}}),/markerHeight="6.5"/);
assert.match(svg('vector',profile),/stroke-dasharray="5.6 4.199999999999999"|stroke-dasharray="5.6 4.2"/);
assert.equal(g('triangle',{profile:{grid:'always'}}).status,'needs-direct-authoring');
assert.equal(g('triangle',{profile:{grid:'always'},variant:'configured'}).status,'ready');
(async()=>{
 const ids=Object.keys(baseline),opts={mode:'compiled',profile,posterQuality:'preview'};
 const seq=await generateBatch(ids,opts),par=await generateBatch(ids,{...opts,parallel:true});
 assert.deepEqual(seq.map(r=>r.metrics.sha256),par.map(r=>r.metrics.sha256));
 report.batchEquivalent=true;
 fs.writeFileSync(path.join(dir,'engine.json'),JSON.stringify(report,null,2)+'\n');
 console.log(JSON.stringify(report,null,2));
})().catch(error=>{console.error(error);process.exitCode=1});
