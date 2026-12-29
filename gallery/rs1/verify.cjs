const {conventions,series}=require('./series.cjs'),measure=require('../../sdk/typeset.cjs'),sdk=require('../../sdk'),atlas=require('./atlas.cjs')
const assert=require('node:assert/strict')
let count=0,failed=0
for(const n of conventions){
 const credentials=series(n,measure)
 for(let id=1;id<=+(process.argv[2]||120);id++){
  try{
   let max=1
   for(let j=0;j<max;j++){
    const row=atlas(id,j,n,measure,credentials)
    max=row.count
    const {svg}=sdk.generateDiagram(row.source,{theme:'dark',format:'static-svg'})
    assert.ok(!/NaN|undefined|<text|<script/.test(svg))
    count++
   }
  }catch(e){if(failed++<24)console.log(id,e.message)}
 }
}
console.log({count,failed});if(failed)process.exitCode=1
const n=conventions[0],credentials=series(n,measure)
const signals=(id,j=0)=>sdk.sampleDrawing(atlas(id,j,n,measure,credentials).source,0).observations.signals
assert.equal(signals(8,2).lastByte,222)
assert.equal(signals(13).wireBytes,20)
assert.equal(signals(13,1).wireBytes,18)
assert.deepEqual([0,1,2].map(j=>signals(18,j).drops),[2,0,9])
for(let j of [0,1]){
 const {mass,idle}=signals(19,j)
 assert.ok(Math.abs(mass-1)<1e-8)
 assert.ok(Math.abs(idle-[.55,.2][j])<.05)
}
assert.equal(signals(34).ack,104)
assert.equal(signals(34,1).ack,112)
assert.equal(signals(36).network,192)
assert.deepEqual([0,1,2,3].map(j=>signals(43,j).interface),[2,1,0,0])
assert.equal(signals(44,2).interface,-1)
assert.equal(signals(61).delivered,2)
assert.equal(signals(62).delivered,1)
assert.equal(signals(63).delivered,1)
assert.deepEqual(signals(64),{delivered:2,sender:0,receiver:0})
assert.equal(signals(89,2).inTime,0)
assert.equal(signals(119).latency,48)
