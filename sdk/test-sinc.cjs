const assert=require('node:assert/strict')
const sdk=require('./index.cjs')
const f=require('./lab-api.cjs')('light').expr('sinc(x)')
for(const x of [0,1e-14,-1,Math.PI,12])assert.equal(f(x),x===0?1:Math.sin(x)/x)
for(const n of [1,2]){
 const source='fn(sinc(x)^2,-10,10).tangent('+n*Math.PI+')'
 const o=sdk.sampleDrawing(source,0).observations
 assert.equal(o.branches,1)
 assert.equal(o.holes.length,0)
 const peak=sdk.sampleDrawing(source.replace(String(n*Math.PI),'0'),0).observations
 assert.equal(peak.y,1)
 assert.ok(Math.abs(peak.slope)<1e-8)
 for(const format of ['static-svg','interactive-svg','animated-svg']){
  const r=sdk.createRevision(source,{format})
  sdk.rebuildRevision(r.manifest)
 }
}
assert.equal(sdk.sampleDrawing('fn((sin(x)/x)^2,-10,10)',0).observations.holes.length,1)
