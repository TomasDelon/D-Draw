'use strict'
const assert=require('node:assert/strict')
const sdk=require('./index.cjs')
const sample='scene(480,360,1);camera(.3,.55,76,0,0,0);links3(list(-1,1,0),list(0,0,1),list(0,0,1),list(12,12,16),list(0,0,1),list(0,1,2),list(1,2,0),4,#94abc0,#87cfff,#ffd181)'
for(const input of [sample,sample.replace('list(1,2,0)','list(2,0,1)').replace('12,12,16','9,9,10')]){
 for(const format of ['static-svg','interactive-svg','animated-svg']){
  const r=sdk.createRevision(input,{format})
  assert.equal((r.artifact.split('<script')[0].match(/<path /g)||[]).length,39)
  assert.equal(sdk.recoverRevision(sdk.shareRevision(r.manifest,r.artifact)).manifest.source.input,input)
 }
}
for(const bad of ['list(1,2,3)','list(1,2,2)','list(0,1,0)'])assert.throws(()=>sdk.sampleDrawing(sample.replace('list(1,2,0)',bad),0),/links3/)
assert.throws(()=>sdk.sampleDrawing(sample.replace('12,12,16','12,-1,16'),0),/radius/)
