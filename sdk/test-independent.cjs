const sdk=require('./index.cjs'),assert=require('node:assert/strict')
const source='model();a=parameter(0,-pi/2,pi/2);r=parameter(2,1,3);O=dot(0,0);P=polarPoint(O,r,a);Q=polarPoint(O,4,a);V=vector(O,P);L=segment(P,Q);show(L,V,O,P,Q);handle(Q,a);handle(P,r)'
if(require.main===module){
 for(const t of [0,.25,.5,.75,1]){
  const {P,Q}=sdk.sampleDrawing(source,t).observations.objects
  const u=1-Math.abs(1-2*t)
  assert.ok(Math.abs(Math.hypot(...P.points[0])-1-2*u)<1e-8)
  assert.ok(Math.abs(Q.points[0][1]-4*Math.sin(Math.PI*(u-.5)))<1e-8)
 }
 for(const format of ['static-svg','interactive-svg','animated-svg']){
  const r=sdk.createRevision(source,{format})
  assert.equal(sdk.recoverRevision(sdk.shareRevision(r.manifest,r.artifact)).manifest.source.input,source)
  if(format==='interactive-svg')assert.equal((r.artifact.match(/data-control="[01]"/g)||[]).length,2)
  if(format==='animated-svg')assert.doesNotMatch(r.artifact,/<script/)
 }
 assert.throws(()=>sdk.sampleDrawing(source.replace('handle(P,r)','handle(O,r)'),0),/move/)
 assert.throws(()=>sdk.sampleDrawing(source.replace('handle(P,r)','handle(P,a)'),0),/control/)
 console.log('Independent parameters, bounds and playback passed')
}
module.exports=source
