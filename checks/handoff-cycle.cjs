const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(process.argv[2]||'output/cycle');
const pack=path.join(root,'extracted/sdk');
const {drawingSampler}=require(path.join(pack,'motion.cjs'));
const {recoverRevision,shareRevision,verifyRevision}=require(pack);
const read=name=>fs.readFileSync(path.join(root,name),'utf8');
const readJSON=name=>JSON.parse(read(name+'.json'));
const original=recoverRevision(read('extracted/drawings/light/cycle-space-perpendicular-animated.svg'));
const samplers=['handoff-sol/cycle-space-perpendicular-sol','handoff-terra/revised'].map(name=>{
 const manifest=readJSON(name),svg=read(name+'.svg');
 verifyRevision(manifest,svg);
 assert.throws(()=>verifyRevision(manifest,svg.replace('<svg','<svg opacity=".9"')),/integrity/);
 const shared=shareRevision(manifest,svg);
 assert.deepEqual(recoverRevision(shared).manifest,manifest);
 assert.throws(()=>recoverRevision(shared.replace('<svg','<svg opacity=".9"')));
 assert.match(manifest.source.input,/view\(65,24\.064227/);
 if(name.includes('terra')){
  const middle=readJSON('handoff-terra/point');
  assert.equal(middle.parentRevisionId,original.manifest.revisionId);
  assert.equal(manifest.parentRevisionId,middle.revisionId);
 }
 return drawingSampler(manifest.source.input);
});
for(let i=0;i<=96;i++){
 const [a,b]=samplers.map(s=>s.sample(i/96));
 assert.deepEqual(a.observations,b.observations);
 assert.equal(a.svg,b.svg);
 const {normal,offset,radius,points:{P,F}}=a.observations;
 assert.deepEqual(P,[2,1,-1]);
 const dot=v=>normal.reduce((sum,k,j)=>sum+k*v[j],0);
 assert(Math.abs(dot(F)-offset)<1e-8);
 assert(Math.abs(radius**2+offset**2-25)<1e-8);
 normal.forEach((v,j)=>assert(Math.abs(P[j]-F[j]-(dot(P)-offset)*v)<1e-8));
}
console.log('PASS source and editable SVG handoffs, ancestry, tamper detection and 97 identical projected frames');
const submissions=readJSON('new-terra/first'),edits=readJSON('new-terra/edits');
for(const id of ['R35','R40']){
 const [,oldValue,newValue]=edits[id];
 const [initial,edited]=[submissions[id],submissions[id].replace(oldValue,newValue)].map(input=>drawingSampler(input).sample(0).observations);
 if(id==='R35'){
  assert.deepEqual(initial.rows,[[1,3],[2,5],[3,4],[4,8]]);
  assert.deepEqual(edited.rows,[[1,3],[2,5],[3,7],[4,8]]);
 }else{
  for(const obs of [initial,edited]){
   assert.equal(obs.median,4);
   assert.equal(obs.total,5);
   assert.equal(new Map(obs.frequencies).get(4),2);
  }
  assert.equal(edited.mean,3.8);
 }
 console.log('PASS release replay only',id);
}
