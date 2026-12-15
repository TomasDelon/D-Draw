const test=require('node:test'),assert=require('node:assert/strict'),sdk=require('./index.cjs')
const s='u=drag(1,-2,2);F=plot(x^2,-3,3);P=at(F,u);T=tangent(F,P);show(F,T,P);handle(P);inset(P,.7,F,T,P)'
test('a zoomed region follows the same point without a second driver',()=>{
 const frame=sdk.compileSampler(s)
 for(const t of [0,.125,.25,.375,.5]){
  const {svg,observations:o}=frame(t)
  assert.equal(o.objects.P.points[0][0],8*t-2)
  assert.equal((svg.match(/data-handle="/g)||[]).length,1)
  assert.match(svg,/<circle data-object="P" cx="600" cy="190"[^>]*clip-path=/)
 }
 assert.throws(()=>sdk.sampleDrawing(s.replace('.7,','0,'),0),/radius/)
 assert.throws(()=>sdk.sampleDrawing(s.replace('inset(P','inset(T'),0),/point/)
 for(const format of ['static-svg','interactive-svg','animated-svg']){
  const r=sdk.createRevision(s,{format})
  assert.equal(sdk.rebuildRevision(r.manifest).artifact,r.artifact)
 }
})
