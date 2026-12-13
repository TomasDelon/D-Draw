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
