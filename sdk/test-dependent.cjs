const assert=require('node:assert/strict')
const sdk=require('./index.cjs')
const base='O=(0,0);H=(0,-4);I=(0,4);A=slide(H,I,.5);B=shift(A,1,0).hide;circle(O,3);line(A,B);L=intersectLine(A,B,O,3,-1);R=intersectLine(A,B,O,3,1);move(A,0,4);view(-5,5,-5,5)'
const source=base+';M=mid(L,R).optional;F=foot(M,H,I).optional;Q=shift(F,1,0).optional;segment(Q,M);names(M,Q)'
const at=sdk.compileSampler(source)
for(const phase of [0,.5,.1,.25,.5,.9,1]){
 const {observations:{points:p},svg}=at(phase)
 if(p.L){
  assert.deepEqual(p.M,[0,p.L[1]])
  assert.ok(Math.abs(p.F[1]-p.M[1])<1e-10)
  assert.deepEqual(p.Q,[1,p.F[1]])
 }else for(const id of ['M','F','Q'])assert.equal(p[id],null)
 assert.ok(!svg.includes('NaN'))
}
for(const format of ['static-svg','interactive-svg','animated-svg']){
 const rev=sdk.createRevision(source,{format})
 sdk.rebuildRevision(rev.manifest)
}
assert.throws(()=>sdk.expandDrawing(base+';M=mid(L,R)'),/optional/)
assert.throws(()=>sdk.createRevision(source+';x(Q)',{format:'interactive-svg'}),/readout/)
