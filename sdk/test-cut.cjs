const assert = require('node:assert/strict');
const {generateDiagram, createRevision, reviseRevision, rebuildRevision} = require('./index.cjs');
const source = 'cut(sphere(2),1)';
const render = (s, format='static-svg', options={}) => generateDiagram(s,{format,...options}).svg;
const still = render(source);
assert.doesNotMatch(still, /<script|<animate|<text|data-radius|NaN|Infinity/);
assert.match(still, /scale\(0.866025/);
assert.match(render(source+'.radius'), /data-radius/);
assert.match(render('cut(sphere(1.5),-1.5)'), /data-point/);
assert.match(render('cut(cylinder(1.5),-1.5)'), /scale\(1\)/);
assert.notEqual(render(source,'static-svg',{theme:'dark'}),still);
for(const s of ['cut(sphere(0),0)','cut(sphere(2),2.01)','cut(sphere(2),-3)','cut(sphere(1),0).foo','cut(sphere(1),0);x()','cut(sphere(1),NaN)'])assert.throws(()=>render(s));
for(const format of ['static-svg','interactive-svg','animated-svg']){
 const a=createRevision(source,{format});
 const b=reviseRevision(a.manifest,[{op:'replace',path:'/input',value:source+'.radius'}]);
 assert.equal(rebuildRevision(b.manifest).artifact,b.artifact);
 assert.equal(b.manifest.parentRevisionId,a.manifest.revisionId);
 assert.match(b.artifact,/data-radius/);
 if(format==='animated-svg'){
  assert.match(b.artifact,/<animateTransform/);
  assert.doesNotMatch(b.artifact,/<script/);
 }
 if(format==='interactive-svg')assert.match(b.artifact,/<script/);
}
console.log('PASS section creation, boundaries, profile, revisions and modes');
const {shareRevision,recoverRevision}=require('./revision.cjs');
for(const format of ['static-svg','interactive-svg','animated-svg']){
 const a=createRevision(source,{format,theme:'dark'});
 const b=reviseRevision(a.manifest,[{op:'replace',path:'/input',value:source+'.radius'}]);
 const shared=shareRevision(b.manifest,b.artifact);
 assert.deepEqual(recoverRevision(shared),b);
 assert.throws(()=>shareRevision(b.manifest,b.artifact+' '),/integrity/);
 assert.throws(()=>recoverRevision(b.artifact),/metadata/);
 assert.throws(()=>recoverRevision(shared.replace('<title>','<title>edited ')),/conflict/);
 assert.throws(()=>recoverRevision(shared.replace(/<metadata.*?<\/metadata>/,'<metadata id="dd-source">bad!</metadata>')),/metadata/);
 const foreign=shared.replace(/(<metadata id="dd-source">)([^<]+)/,(_,tag,data)=>{
  const m=JSON.parse(Buffer.from(data,'base64'));
  m.sdkVersion='future';
  return tag+Buffer.from(JSON.stringify(m)).toString('base64');
 });
 assert.throws(()=>recoverRevision(foreign),/version/);
}
console.log('PASS portable revisions, parent history, integrity and version checks');
const tangent=render('cut(sphere(2),2)','animated-svg');
assert.match(tangent,/<circle data-point=""[^>]*opacity="1"/);
const original=createRevision(source);
const portable=shareRevision(original.manifest,original.artifact);
for(const mutate of [m=>m.source.input='cut(sphere(4),2)',m=>m.parentRevisionId='a'.repeat(64)]){
 const changed=portable.replace(/(<metadata id="dd-source">)([^<]+)/,(_,tag,data)=>{
  const m=JSON.parse(Buffer.from(data,'base64'));
  mutate(m);
  return tag+Buffer.from(require('./json-data.cjs').canonical(m)).toString('base64');
 });
 assert.throws(()=>recoverRevision(changed),/conflict/);
}
for(const [example,key,value] of [['vector','vector',[2,-3]],['parabola','at',-1]]){
 const initial=createRevision(require('./examples/'+example+'-short.json'),{format:'static-svg'});
 const next=reviseRevision(initial.manifest,[{op:'replace',path:'/input/'+key,value}]);
 assert.notEqual(initial.artifact,next.artifact);
 assert.equal(rebuildRevision(next.manifest).artifact,next.artifact);
}
console.log('PASS tangent fallback, same-geometry metadata changes and JSON reuse');
const {sampleDrawing}=require('./index.cjs');
for(const [solid,r] of Object.entries({
 cone:h=>(2-h)/2,bicone:Math.abs,paraboloid:h=>Math.sqrt(2+h),hyperboloid:h=>Math.sqrt(2+h*h/2),
 frustum:h=>1.5-h/4,barrel:h=>2-h*h/4,waist:h=>1+h*h/4,horn:h=>(2-h)**2/8
})){
 for(const h of [-2,-1,0,1,2]){
  const source='cut('+solid+'(2),'+h+').radius';
  const {observations,svg}=sampleDrawing(source,0);
  assert.equal(svg,render(source));
  assert.ok(Math.abs(observations.radius-r(h))<1e-10);
  assert.equal(svg.includes('data-point'),r(h)===0);
  assert.match(render(source,'interactive-svg'),/data-plane/);
  assert.doesNotMatch(render(source,'animated-svg'),/<script|NaN|Infinity/);
 }
}
console.log('PASS analytic radii on eight further surfaces of revolution');
