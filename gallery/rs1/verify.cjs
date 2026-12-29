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
const live=require('./live.cjs')
const sample=(src,value)=>sdk.sampleDrawing(src.replace(/drag\(\d+,/,'drag('+value+','),0).observations.signals
for(let bits=0;bits<=32;bits++){
 const {networkAddress,host}=sample(live.prefix,bits)
 const ip=0x0a0000d9
 const network=bits===0?0:(ip & (-1<<(32-bits)))>>>0
 assert.equal(networkAddress,network)
 assert.equal(host,ip-network)
}
for(let bytes=1;bytes<=24;bytes++)
 assert.equal(sample(live.fragment,bytes).wireBytes,bytes+Math.ceil(bytes/8))
for(let ack=0;ack<=7;ack++)
 assert.deepEqual(sample(live.window,ack),{confirmed:ack,inflight:3})
assert.deepEqual([0,1,2].map(j=>signals(11,j).saved),[50,75,0])
assert.deepEqual([0,1].map(j=>signals(34,j).buffered),[4,0])
assert.deepEqual([0,1].map(j=>signals(50,j).delivered),[0,1])
assert.deepEqual([0,1,2,3].map(j=>signals(89,j)),[
 {trusted:1,nameMatch:1,inTime:1},{trusted:1,nameMatch:0,inTime:1},
 {trusted:1,nameMatch:1,inTime:0},{trusted:0,nameMatch:1,inTime:1}
])
assert.deepEqual([0,1,2].map(j=>signals(120,j)),[
 {rpoMet:1,rtoMet:1},{rpoMet:0,rtoMet:1},{rpoMet:1,rtoMet:0}
])
for(const [j,occupancies] of [
 [0,[0,2,3,4,5,6,6,6,5,4,3,2,1,0]],
 [1,[0,1,1,1,1,1,1,1,0,0,0,0,0,0]],
 [2,[0,3,5,6,6,6,6,6,5,4,3,2,1,0]]
]){
 const queue=atlas(18,j,n,measure,credentials).source
 occupancies.forEach((value,k)=>assert.equal(sample(queue,k).occupancy,value))
}
for(const id of [21,24]){
 const intervals=[[0,14],[14,34],[34,42],[42,50],[50,60]]
 const run=sdk.compileProgram(atlas(id,0,n,measure,credentials).source)
 intervals.forEach(([first,excluded],selected)=>{
  const expected={first,excluded,bytes:excluded-first}
  assert.deepEqual(run(0,{selected}),expected)
  assert.deepEqual(signals(id,selected),expected)
 })
}
