'use strict'
const assert=require('node:assert/strict')
const {sampleDrawing}=require('../sdk')
const entries=require('../gallery/full.cjs').inventory()
const get=id=>entries.find(r=>r.id===id).source
const machine=get('ends-01')
const segment=get('segment-projection')
let words=0,poses=0
for(let n=0;n<=6;n++)for(let v=0;v<2**n;v++){
 const word=n?v.toString(2).padStart(n,'0'):''
 const src=machine.replace('run("101101")','run("'+word+'")')
 const {observations:{walk}}=sampleDrawing(src,.9999)
 assert.equal(walk.accepted,word.endsWith('01'),word)
 assert.equal(walk.steps.length,n+1)
 walk.steps.forEach(({cursor,states},i)=>{
  assert.equal(cursor,i)
  const prefix=word.slice(0,i)
  assert.deepEqual(states,[prefix.endsWith('01')?'C':prefix.endsWith('0')?'B':'A'])
 })
 words++
}
for(const x of [-2.5,-1.001,-1,-.999,0,.999,1,1.001,2.5])for(const y of [-1.8,0,1.8]){
 const {observations:{points:{Q}}}=sampleDrawing(segment.replace('drag(1.6,1.2,','drag('+x+','+y+','),0)
 assert.ok(Math.abs(Q[0]-Math.max(-1,Math.min(x,1)))<1e-10)
 assert.equal(Q[1],0)
 poses++
}
console.log(words,'binary words and all prefixes,',poses,'projection poses')
