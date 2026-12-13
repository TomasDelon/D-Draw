const assert=require('node:assert/strict');
const {createRevision,shareRevision,recoverRevision}=require('./revision.cjs');
const options={format:'animated-svg'};
const orbit='space();A=(1,1,1);B=(-1,0,1);segment(A,B);names()';
const cut='space();S=sphere(3);H=plane(1,1,1,1);cut(S,H).radius';
for(const source of [orbit,cut]){
 const r=createRevision(source,options);
 assert.deepEqual(recoverRevision(shareRevision(r.manifest,r.artifact)),r);
 assert.doesNotMatch(r.artifact,/<script|NaN|Infinity/);
 if(source===orbit){
  assert.match(r.artifact,/<animate attributeName="x"/);
  assert.match(r.artifact,/<animate attributeName="y"/);
 }else{
  assert.ok(r.artifact.length<35000,r.artifact.length+' bytes');
  assert.match(r.artifact,/vector-effect="non-scaling-stroke"/);
 }
}
console.log('PASS rotating labels and compact section playback');
