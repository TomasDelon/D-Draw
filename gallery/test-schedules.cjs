'use strict'
const assert=require('node:assert/strict')
const {sampleDrawing}=require('../sdk')
const {read}=require('./language.cjs')
function sample(id,t,edits={}){
 let source=read(id,'atlas')
 for(const [from,to] of Object.entries(edits)){
  assert(source.includes(from),from)
  source=source.replace(from,to)
 }
 return sampleDrawing(source,t).observations
}
for(const n of [0,1]){
 for(const keys of [[1,1],[1,2],[2,2],[3,4]]){
  const {values:v,objects:o}=sample('C11-B',n/2,{'list(1,1)':'list('+keys+')'})
  const rows=[['A','U'],['A','V'],['B','W'],['B','X']]
  for(const [i,[start,end]] of rows.entries()){
   const other=i%2?'D':'C'
   const matches=keys[Math.floor(i/2)]===(i%2?2-n:1)
   assert.deepEqual(o[end].points,o[matches?other:start].points)
  }
  assert.equal(v.ac+v.ad+v.bc+v.bd,keys.flatMap(k=>[1,2-n].filter(x=>x===k)).length)
 }
 for(const initial of [0,10,27]){
  const {values:v,objects:o}=sample('C11-C',n/2,{'start=calc(10)':'start=calc('+initial+')'})
  const events=['A','B','C','D'].sort((a,b)=>o[b].points[0][1]-o[a].points[0][1])
  let balance=initial,r1,r2
  for(const event of events){
   if(event==='A')r1=balance
   if(event==='B')balance=r1+4
   if(event==='C')r2=balance
   if(event==='D')balance=r2-3
  }
  assert.equal(v.last,balance)
  assert.equal(v.read,r2)
  assert.equal(v.last,initial+1-4*n)
  const race=sample('C14-B',n/2,{'start=calc(0)':'start=calc('+initial+')'})
  const stale=race.objects.P.points[0][0]<race.objects.B.points[0][0]
  assert.equal(race.values.b,initial+Number(!stale))
  assert.equal(race.values.result,initial+2-n)
 }
}
for(const n of [0,1,2])for(const send of [2,3,7]){
 const {values:v,objects:o}=sample('C14-C',n/4,{'send=calc(2)':'send=calc('+send+')'})
 assert(o.P.points[0][0]>o.S.points[0][0])
 assert.equal(v.receive,Math.max(send,n+1)+1)
 assert.equal(v.next,v.receive+1)
}
console.log('Join multiplicities, serial and overlapping writes, increments and Lamport events passed')
