'use strict'
const assert=require('node:assert/strict')
const {read}=require('./language.cjs')
const sdk=require('../sdk')
const sample=(id,t,edits=[])=>{
 let s=read(id,'atlas')
 for(const [from,to] of edits){assert(s.includes(from));s=s.replace(from,to)}
 return sdk.sampleDrawing(s,t).observations.values
}
for(let key=0;key<=14;key++){
 const v=sample('C01-A',.5,[['choice(9','choice('+key]])
 assert.equal(v.hi<v.lo?-1:v.mid,v.data.indexOf(key))
}
for(let goal=3;goal<=21;goal++){
 const v=sample('C01-B',.5,[['choice(12','choice('+goal]])
 const found=v.data.some((x,i)=>v.data.slice(i+1).includes(goal-x))
 assert.equal(v.left<v.right&&v.sum===goal,found)
}
for(let pivot=1;pivot<=9;pivot++){
 const v=sample('C02-B',.5,[['choice(4','choice('+pivot]])
 assert.equal(v.scan,v.hi+1)
 assert.deepEqual(v.data.slice().sort(),[1,2,4,4,8,9])
 v.data.forEach((value,i)=>assert.equal(Math.sign(value-pivot),i<v.lo?-1:i<v.scan?0:1))
}
for(let k=0;k<4;k++){
 const v=sample('C05-A',.5,[['choice(0','choice('+k]])
 for(const [i,x] of [v.a,v.b,v.c,v.d].entries())assert.equal(x,i===k?0:i+k===3?2:1)
}
for(const heap of [[9,7,5,2],[9,4,8,1],[9,8,8,7],[9,9,7,9]]){
 const v=sample('C02-C',.5,[['9,7,5,2',heap.join()]])
 assert.equal(v.data[3],Math.max(...heap))
 assert.deepEqual(v.data.slice().sort(),heap.slice().sort())
 assert(v.data[0]>=Math.max(v.data[1],v.data[2]))
}
for(const ecc of [.1,.5,.75])for(const t of [0,.23,.5]){
 const v=sample('F06-A',t,[['ecc=calc(.5)','ecc=calc('+ecc+')']])
 assert(Math.abs(v.far+ecc*Math.sin(v.far)-v.elapsed)<1e-10)
}
console.log('Search, pair sums, partition, traversal, heap and area variants passed')

// Keep the search program identical while varying the length of the input.
// The published row has seven positions, so observe the state before layout.
const lower=require('../sdk/model-values.cjs')
const search=read('C01-A','atlas').split('data=list')[1].split('v0=')[0].split('\n').slice(1).join(';')
for(const length of [1,2,4,6,8,17]){
 const data=Array.from({length},(_,i)=>2*i+1)
 for(let key=0;key<=2*length;key++){
  let previous=Infinity
  for(let n=0;n<=Math.ceil(Math.log2(length+1));n++){
   const {lo,hi,mid}=lower('data=list('+data+');key=calc('+key+');n=calc('+n+');'+search).values
   assert(hi-lo<previous)
   previous=hi-lo
   if(hi<lo||data[mid]===key){
    assert.equal(hi<lo?-1:mid,data.indexOf(key))
    break
   }
   assert(n<Math.ceil(Math.log2(length+1)))
  }
 }
}
for(let n=1;n<8;n++){
 const v=sample('M02-B',0,[['eps=calc(tol)','eps=calc(4/'+n+'+4/'+(n+1)+')']])
 assert.equal(v.n,n+1)
 const term=j=>4*(-1)**j/j
 for(const i of [v.n,v.n+1,100,101])for(const j of [v.n,v.n+1,200,201]){
  assert(Math.abs(term(i)-term(j))<v.eps)
 }
}
for(const t of [0,.23,.5]){
 const error=count=>{
  const src=read('F06-A','atlas').replaceAll(',128)',','+count+')')
  const {objects,values}=sdk.sampleDrawing(src,t).observations
  return Object.values(objects).filter(o=>o.faces).map(o=>{
   const f=o.faces[0]
   const twice=f.reduce((a,[x,y],i)=>a+x*f[(i+1)%f.length][1]-y*f[(i+1)%f.length][0],0)
   return Math.abs(Math.abs(twice)/2-2*Math.sqrt(3)*values.elapsed)
  })
 }
 const coarse=error(64),fine=error(128)
 assert.equal(fine.length,2)
 fine.forEach((v,i)=>assert(v<coarse[i]*.26))
}
console.log('Variable-length searches, strict tail thresholds and sector convergence passed')
