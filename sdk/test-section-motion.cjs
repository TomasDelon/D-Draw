const assert=require('node:assert/strict');
const {sampleDrawing,createRevision,shareRevision,recoverRevision}=require('./index.cjs');
const source='cut(sphere(5),plane(2,1,2,9)).linked.radius';
const turn=source+'.orbit(360,0,4).loop';
const path=source+'.orbit(90,120,2).hold(1).sweep(-5,2)';
const at=(s,t)=>sampleDrawing(s,t).observations;
const before=at(path,0);
for(const phase of [.05,.2,.4,.5,.6]){
 const o=at(path,phase);
 assert.equal(o.radius,4);
 assert.deepEqual(o.center,before.center);
}
assert.ok(Math.abs(at(path,.4).camera.elevation-before.camera.elevation-120)<1e-8);
assert.equal(at(path,.8).height,-1);
assert.equal(at(path,1).type,'point');
assert.equal(sampleDrawing(turn,0).svg,sampleDrawing(turn,1).svg);
assert.ok(Math.abs(at(turn,.25).camera.azimuth-at(turn,0).camera.azimuth-90)<1e-8);
assert.throws(()=>at(source+'.orbit(-40,0,2).loop',0),/close/);
assert.throws(()=>at(source+'.sweep(6,1)',0),/range/);
assert.throws(()=>at(source+'.orbit(1,0,0)',0),/duration/);
for(const input of [path,path+".once",turn,'cut(torus(2,.7),.38).linked.sweep(-.7,2)']){
 for(const format of ['static-svg','animated-svg','interactive-svg']){
  const {manifest,artifact}=createRevision(input,{format,theme:'dark'});
  if(format==='animated-svg'){
   assert.doesNotMatch(artifact,/<script/);
   assert.equal(artifact.includes('repeatCount="indefinite"'),!input.endsWith(".once"));
   assert.ok(artifact.length<2000000);
   console.log(input,artifact.length);
  }
  assert.equal(recoverRevision(shareRevision(manifest,artifact)).manifest.revisionId,manifest.revisionId);
 }
}
