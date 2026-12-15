'use strict'
const assert=require('node:assert/strict')
const measure=require('./paint-trace.cjs')
const event=(name,ms,extra={})=>({name,ts:ms*1000,pid:1,tid:2,...extra})
const paint=(ms,duration,extra)=>event('Paint',ms,{ph:'X',dur:duration*1000,...extra})
const trace=[
 event('dd-input-0',1),paint(2,1),event('dd-change-0',4),
 paint(5,2),paint(5,1),paint(7,2),paint(8,4,{pid:5}),paint(8,6,{tid:5}),
 event('dd-end-0',17),event('dd-input-1',21),paint(22,3),event('dd-end-1',37)
]
assert.deepEqual(measure(trace,2),[8])
assert.throws(()=>measure(trace.filter(e=>e.name!=='Paint'||e.ts===2000),2),/paint/i)
assert.throws(()=>measure(trace.slice(1),2),/input/i)
assert.throws(()=>measure(trace.filter(e=>!e.name.startsWith('dd-change')),2),/stationary/i)
assert.throws(()=>measure(trace,3),/input/i)
assert.throws(()=>measure([...trace,event('dd-input-2',40)],2),/input/i)
assert.throws(()=>measure(trace.map(e=>e.name==='dd-end-0'?event(e.name,21.5):e),2),/overlap/i)
console.log('Paint latency excludes idle poses, unrelated threads and paints preceding geometry changes')

const {before,after}=require('./paint-measurements.json')
assert.deepEqual(before.results.map(r=>r.id),after.results.map(r=>r.id))
assert.equal(after.results.length,5)
assert.equal(before.chromium,after.chromium)
for(const trial of [before,after]){
 for(const {id,rows} of trial.results){
  assert.equal(rows.length,3,id)
  for(const row of rows){
   const {moves,samples,median,p95}=row.pointerToPaint
   assert.equal(moves,24)
   assert(samples.length>=6&&samples.length<=moves)
   assert(samples.every(v=>Number.isFinite(v)&&v>0))
   const sorted=samples.slice().sort((a,b)=>a-b)
   assert.equal(sorted[Math.ceil(sorted.length*.5)-1],median)
   assert.equal(sorted[Math.ceil(sorted.length*.95)-1],p95)
   assert.equal(row.bytes,before.results.find(r=>r.id===id).rows[0].bytes)
  }
 }
}
