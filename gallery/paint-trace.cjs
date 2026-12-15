'use strict'
const assert=require('node:assert/strict')
// One isolated move per window. Paint events may nest or cover several
// layers. Use the end of the last paint, never the sum of their durations.
module.exports=function measure(events,count){
 const samples=[]
 assert.equal(events.filter(e=>e.name.startsWith('dd-input-')).length,count,'Unexpected input count')
 let previousEnd=-Infinity
 for(let i=0;i<count;i++){
  function mark(kind,required=true){
   const name='dd-'+kind+'-'+i
   const found=events.filter(e=>e.name===name)
   if(required||found.length)assert.equal(found.length,1,'Missing or duplicate '+name)
   return found[0]
  }
  const input=mark('input'),end=mark('end'),change=mark('change',false)
  const same=e=>input.pid===e.pid&&input.tid===e.tid
  assert(same(end)&&end.ts>input.ts)
  assert(input.ts>previousEnd,'Overlapping input windows')
  previousEnd=end.ts
  if(!change)continue
  assert(same(change)&&change.ts>=input.ts&&change.ts<end.ts)
  const paints=events.filter(e=>same(e)&&e.name==='Paint'&&e.ph==='X'&&e.ts>=change.ts&&e.ts<end.ts)
  assert(paints.length,'No paint after change '+i)
  const finish=Math.max(...paints.map(e=>e.ts+e.dur))
  assert(finish<=end.ts,'Paint exceeded sample window')
  samples.push((finish-input.ts)/1000)
 }
 assert(samples.length,'Stationary figure')
 return samples
}
