'use strict'
const assert=require('node:assert/strict')
const {sampleDrawing}=require('../sdk')
const {read}=require('./language.cjs')
const sample=(id,t,edits={})=>{
 let src=read(id,'atlas')
 for(const [a,b] of Object.entries(edits)){assert(src.includes(a),a);src=src.replace(a,b)}
 return sampleDrawing(src,t).observations
}
const at=(id,i,count,edits)=>sample(id,i/(2*count),edits)
const near=(x,y)=>assert(Math.abs(x-y)<1e-8,x+' differs from '+y)
for(const [width,height,count] of [[8,5,5],[5,8,5],[7,3,5],[12,8,3],[6,2,3],[9,4,6]]){
 const edits={'w=calc(8)':'w=calc('+width+')','h=calc(5)':'h=calc('+height+')','list(0,0,0,0,0)':'list('+Array(count).fill(0)+')'}
 const {cuts,xs,ys}=sample('M08-A',.5,edits).values
 const covered=new Set()
 for(const [i,s] of cuts.entries()){
  assert(Number.isInteger(s)&&s>0)
  for(let x=xs[i]-s/2;x<xs[i]+s/2;x++)for(let y=ys[i]-s/2;y<ys[i]+s/2;y++){
   assert(Number.isInteger(x)&&Number.isInteger(y)&&x>=0&&y>=0&&x<width&&y<height)
   assert(!covered.has(x+','+y))
   covered.add(x+','+y)
  }
 }
 assert.equal(covered.size,width*height)
}
assert.throws(()=>sample('M08-A',0,{'w=calc(8)':'w=calc(25)','h=calc(5)':'h=calc(2)'}),/Condition failed/)
for(const [i,id] of [0,1,2,0,3,4,3].entries())assert.equal(at('M07-C',i,6).values.cur,id)
for(const [i,id] of [0,2,1,0,3,4,3].entries())assert.equal(at('M07-C',i,6,{'1,2,0,4,3':'2,0,1,4,3'}).values.cur,id)
for(const direction of [0,1,2,3]){
 const {objects:o}=at('M19-B',direction,4)
 assert.equal(o.K.points.length,2)
 const [u,v]=o.P.points[0]
 for(const name of ['L','Q','R']){
  const [x,y]=o[name].points[0]
  near(u*x+v*y,o.K.value)
 }
}
for(const margin of [.8,.9,1.1]){
 const {values:v}=sample('M16-B',0,{'margin=calc(.9)':'margin=calc('+margin+')'})
 for(const [i,m] of v.means.entries())assert.equal(Boolean(v['hit_'+i]),m-margin<=0&&m+margin>=0)
}
for(const w of [[1,-1,1,-1],[1,1,-1,-1],[1,1,1,-1,-1,-1]]){
 const stack=[]
 for(const [i,s] of w.entries()){
  const {depth,match}=at('C03-B',i,w.length-1,{'word=list(1,1,-1,-1)':'word=list('+w+')'}).values
  if(s>0)stack.push(i)
  else assert.equal(match,stack.pop())
  assert.equal(depth,stack.length)
 }
}
for(let n=0;n<=4;n++){
 const {links,prev,cur}=at('C03-C',n,4).values
 const visit=head=>{
  const result=[]
  for(let i=head;i!==-1;i=links[i]){assert(!result.includes(i));result.push(i)}
  return result
 }
 assert.deepEqual(visit(prev).reverse().concat(visit(cur)),[0,1,2,3])
}
for(const stream of [[1,2,1,3,2,2,1],[2,2,3,4,3,5,1]]){
 const cache=[]
 for(const [i,x] of stream.entries()){
  if(cache.includes(x))cache.splice(cache.indexOf(x),1)
  cache.unshift(x)
  const removed=cache.length>2?cache.pop():-1
  const {a,b,evicted}=at('C13-B',i,6,{'1,2,1,3,2,2,1':stream.join()}).values
  assert.deepEqual([a,b,evicted],[cache[0],cache[1]??-1,removed])
 }
}
for(const weights of [[1,2,3,4,5],[4,2,5,1,3],[2,2,2,2,2],[8,1,3,5,2]]){
 const edges=[[0,1],[0,2],[1,2],[2,3],[1,3]]
 const {chosen,cost}=at('C05-C',4,4,{'weights=list(1,2,3,4,5)':'weights=list('+weights+')'}).values
 function tree(mask){
  if(mask.reduce((a,b)=>a+b)!==3)return false
  const reach=new Set([0])
  for(let pass=0;pass<3;pass++)edges.forEach(([u,v],j)=>{if(mask[j]&&(reach.has(u)||reach.has(v))){reach.add(u);reach.add(v)}})
  return reach.size===4
 }
 assert(tree(chosen))
 let best=Infinity
 for(let k=0;k<32;k++){
  const mask=edges.map((_,j)=>(k>>j)&1)
  if(tree(mask))best=Math.min(best,weights.reduce((sum,w,j)=>sum+w*mask[j],0))
 }
 assert.equal(cost,best)
}
for(const s of [[0,1,2,3],[1,1,1,1],[3,2,1,0],[1,1,0,2]]){
 const t=[1,0,2,3]
 const {table,match}=sample('C08-C',.5,{'first=list(0,1,2,3)':'first=list('+s+')'}).values
 const subseqs=w=>Array.from({length:16},(_,m)=>w.filter((_,i)=>m&(1<<i)).join(''))
 const best=Math.max(...subseqs(s).filter(a=>subseqs(t).includes(a)).map(a=>a.length))
 assert.equal(table[24],best)
 assert.equal(match.filter(j=>j>=0).length,best)
 let previous=-1
 match.forEach((j,i)=>{if(j>=0){assert(j>previous);assert.equal(s[i],t[j]);previous=j}})
}
for(const key of [1,3,5,8]){
 const {objects:o,values:v}=at('C04-C',2,2,{'key=calc(8)':'key=calc('+key+')'})
 assert.equal(v.mid,4)
 const xs=['A','B','C','D'].map(k=>o[k].points[0][0])
 const keys=[2,4,6,key]
 assert.deepEqual(keys.slice().sort((a,b)=>xs[keys.indexOf(a)]-xs[keys.indexOf(b)]),keys.slice().sort((a,b)=>a-b))
}
for(const [i,y] of [-1,-1,-1,1,1,1,1,-1,-1].entries())assert.equal(at('I06-C',i,8).values.state,y)
console.log('Edited traces, independent spanning trees, subsequences, occupancy, ties and boundary cases passed')
