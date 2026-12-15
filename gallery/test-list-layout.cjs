'use strict'
const {read}=require('./language.cjs')
const assert=require('node:assert/strict')
const sdk=require('../sdk')
const replace=(id,data)=>read(id,'atlas').replace(/data=list\([^)]+\)/,'data=list('+data.join(',')+')')
for(const length of [1,2,4,6,7,8,17]){
 const data=Array.from({length},(_,i)=>i*2+1)
 const count=Math.floor(Math.log2(length))+1
 for(let key=0;key<=2*length;key++){
  const source=replace('C01-A',data).replace('choice(9,0,14)','choice('+key+',0,'+2*length+')')
  let width=Infinity
  for(let n=0;n<=count;n++){
   const {objects,values:{lo,hi,mid}}=sdk.sampleDrawing(source,n/(2*count)).observations
   assert.equal(Object.keys(objects).filter(k=>/^Cell_\d+$/.test(k)).length,length)
   assert(hi-lo<width)
   width=hi-lo
   if(hi<lo||data[mid]===key){
    assert.equal(hi<lo?-1:mid,data.indexOf(key))
    break
   }
   assert(n<count)
  }
 }
}
for(const data of [[8],[9,7],[9,7,2],[9,7,5,2],[9,8,8,7],[9,9,7,9],[9,8,7,6,5],[9,8,7,6,5,4,1]]){
 const count=Math.floor(Math.log2(Math.max(1,data.length-1)))+1
 const src=replace('C02-C',data)
 for(let n=0;n<=count;n++){
  const {objects,values:v}=sdk.sampleDrawing(src,n/(2*count)).observations
  assert.deepEqual(v.order.slice().sort(),data.map((_,i)=>i))
  assert.deepEqual(v.order.map(i=>data[i]),v.data)
  if(n)assert.equal(v.order.at(-1),0)
  for(const [item,mark] of [[0,'Peak'],[data.length-1,'Moving']]){
   if(mark==='Moving'&&data.length===1){assert.equal(v.activeSize,0);continue}
   const i=v.order.indexOf(item)
   assert.deepEqual(objects[mark].points,objects['Node_'+i].points)
   assert.deepEqual(objects[mark+'Slot'].points,objects['Slot_'+i].points)
  }
  for(const [i,x] of v.data.entries()){
   assert.equal(objects['Label_'+i].caption.text,String(x))
   assert.equal(objects['Value_'+i].caption.text,String(x))
   if(n===count&&i>0&&i<data.length-1)assert(x<=v.data[Math.floor((i-1)/2)])
  }
 }
}
for(const data of [[2],[1,8],[1,2,2,3,7],[1,2,4,6,8,11,13,14]]){
 for(const target of [3,4,12,21]){
  const src=replace('C01-B',data).replace('choice(12','choice('+target)
  const {left,right,sum}=sdk.sampleDrawing(src,.5).observations.values
  assert.equal(left<right&&sum===target,data.some((x,i)=>data.slice(i+1).includes(target-x)))
 }
 for(const pivot of [1,3,9]){
  const src=replace('C02-B',data.slice().reverse()).replace('choice(4','choice('+pivot)
  const {lo,hi,scan,data:sorted}=sdk.sampleDrawing(src,.5).observations.values
  assert.equal(hi+1,scan)
  assert.deepEqual(sorted.slice().sort((a,b)=>a-b),data)
  sorted.forEach((v,i)=>assert.equal(Math.sign(v-pivot),i<lo?-1:i<scan?0:1))
 }
}
for(const data of [[1,4,7,3],[1,4,7,4],[1,2,3,4,0],[1,1,1],[9],[1,2,5]]){
 const src=replace('C02-A',data)
 for(let n=0;n<=data.length+1;n++){
  const {values:v}=sdk.sampleDrawing(src,n/(2*(data.length+1))).observations
  assert.deepEqual(v.order.map(i=>data[i]),v.data)
  assert.equal(v.order[v.pos],data.length-1)
  if(n===data.length+1){
   assert.deepEqual(v.data,data.slice().sort((a,b)=>a-b))
   assert.equal(v.pos,v.data.lastIndexOf(data.at(-1)))
  }
 }
}
for(const [id,data] of [['C02-C',[9]],['C02-C',[9,7,2]],['C02-C',[9,8,7,6,5,4,1]],['C01-A',[1,3,5,7,9,11,13,15]],['C02-A',[1,4,7,4]]]){
 const source=replace(id,data)
 for(const format of ['static-svg','interactive-svg','animated-svg']){
  const {manifest,artifact}=sdk.createRevision(source,{format})
  assert(!/NaN|Infinity/.test(artifact.replace(/<script[^>]*>[\s\S]*?<\/script>/g,'')))
  assert.equal(sdk.recoverRevision(sdk.shareRevision(manifest,artifact)).manifest.source.input,source)
 }
}
console.log('Variable-length searches, pair sums, partitions, stable insertion, heap identity and 15 portable variants passed')
