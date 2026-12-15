const assert=require('node:assert/strict')
const path=require('node:path')
const sdk=require(process.env.DDRAW_SDK||'../sdk')
const before=require(path.resolve(process.argv[2]))
const {arrows,crossing}=require('../sdk/test-depth-runs.cjs')
const {Field,Spiral}=require('../sdk/examples/verification/composition.json')
const {truss,divider}=require('../sdk/examples/verification/connected.json')
const sources=[arrows,crossing,Field,Spiral,truss,divider,require('../sdk/test-independent.cjs'),
 'model();P=graph(0,-2,2);A=dot(-.4,0,-.3);B=dot(.4,0,.3);L=vector(A,B);show(P,L,A,B)',
 'model();box(-2,2,-2,2,-1,1,4);C=curve((1+t/2000)*cos(t),(1+t/2000)*sin(t),0,0,96*pi);show(C);orbitCamera(0,360,90)',
 'model();O=dot(0,0);P=dot(1,1);V=vector(O,P);show(O,V)']
let n=0
for(const source of sources)for(const format of ['static-svg','interactive-svg','animated-svg']){
 const old=before.createRevision(source,{format})
 try{
  const fresh=sdk.rebuildRevision(old.manifest)
  assert.ok(fresh.artifact===old.artifact)
  assert.equal(sdk.recoverRevision(before.shareRevision(old.manifest,old.artifact)).manifest.revisionId,old.manifest.revisionId)
  n++
 }catch(e){console.error(source.slice(0,44),format,e.message.slice(0,100));process.exitCode=1}
}
console.log(n,'prior control, camera and vector revisions recovered and reproduced')
