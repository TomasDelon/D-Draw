'use strict'
const assert=require('node:assert/strict')
const {sampleDrawing}=require('../sdk')
const {read}=require('./language.cjs')
const sample=(id,t,edit=s=>s)=>sampleDrawing(edit(read(id,'atlas')),t).observations
const labels=(o,text)=>Object.values(o).filter(x=>x.caption?.text===text).map(x=>x.caption.point)
for(let step=0;step<5;step++){
 for(let i=0;i<6;i++){
  const {objects:o,values:v}=sample('M02-B',step/8,s=>s.replace('choice(1,','choice('+i+',').replace('choice(4,','choice('+i+','))
  const y=k=>o[k].points[0][1]
  assert(y('G')<=Math.min(y('A'),y('B'))+1e-10&&y('E')>Math.max(y('A'),y('B')),'Tolerance must span the whole tail')
  assert(Math.abs(labels(o,'u_p')[0][0]-labels(o,'u_q')[0][0])>=1,'Coincident indices need independent labels')
  assert.equal(o.C.points[0][0],v.n+i)
 }
}
const changed=sample('M02-B',0,s=>s.replace('eps=calc(tol)','eps=calc(1.1)'))
assert.equal(changed.values.n,7)
assert(changed.objects.A.points[0][1]<-1.1/2)
assert(Math.abs(changed.objects.G.points[0][1]+4/7)<1e-10)
assert(changed.objects.E.points[0][1]>.5)
for(const t of [0,.25,.5]){
 const orbit=sample('F06-A',t).objects
 assert.equal(labels(orbit,'tau').length,2)
}
for(let key=0;key<=14;key+=2){
 const {objects:o}=sample('C01-A',.5,s=>s.replace('choice(9','choice('+key))
 assert(labels(o,'l')[0][0]-labels(o,'r')[0][0]>.6)
}
console.log('Pilot reading checks passed')
