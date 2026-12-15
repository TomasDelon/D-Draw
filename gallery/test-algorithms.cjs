const test=require('node:test')
const assert=require('node:assert/strict')
const examples=require('./algorithms.cjs')
const {trace}=examples
const order=frame=>frame.map((_,i)=>i).sort((a,b)=>frame[a][0]-frame[b][0])
test('merge takes the left tie first and preserves both runs',()=>{
 const frames=trace('merge',[1,3,5,7,2,3,4,6],4)
 const expected=[0,4,1,5,6,2,7,3]
 frames.forEach((frame,i)=>assert.deepEqual(order(frame).filter(id=>frame[id][1]===1),expected.slice(0,i)))
 assert.throws(()=>trace('merge',[2,1,3],2))
})
test('shuffle fixes one more suffix position after each exchange',()=>{
 const frames=trace('shuffle',[1,2,3,4,5,6,7,8],0,1234).map(order)
 frames.forEach((ids,i)=>{
  assert.deepEqual(ids.slice(8-i),frames.at(-1).slice(8-i))
  assert.deepEqual(ids.slice().sort(),frames[0])
 })
 assert.notDeepEqual(frames.at(-1),frames[0])
})
test('sources recreate standalone looping animations',()=>{
 for(const {svg,source} of examples){
  let out
  require('node:vm').runInNewContext(source,{process:{stdout:{write(s){out=s}}}})
  assert.equal(out,svg)
  assert.match(svg,/repeatCount="indefinite"/)
  assert.doesNotMatch(svg,/<script|NaN|Infinity/)
 }
})
