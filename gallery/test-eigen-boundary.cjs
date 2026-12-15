'use strict'
const sdk=require('../sdk')
const {read}=require('./language.cjs')
const assert=require('node:assert/strict')
const source=read('eigen','relations')
const {bounds:[lo,hi]}=sdk.inspectDrawing(source,{details:true}).motion.variables[0]
assert(lo<0&&hi>1,'Include the identity, collapse, and orientation reversal')
const sample=sdk.compileSampler(source)
for(const u of [lo,0,.99,1,1.01,hi]){
 const {objects:o}=sample((u-lo)/(2*(hi-lo))).observations
 const [x,y]=o.Q.points[0]
 assert.equal(x,0)
 assert(Math.abs(y-2.5*(1-u))<1e-8)
 const image=o.Vertical.lines
 if(u===1){
  assert.equal(image.length,0,'A zero image must have no arrowhead')
  assert(o.W.lines.flat().every(p=>Math.abs(p[1])<1e-8))
 }else{
  assert.deepEqual(image[0],[o.O.points[0],o.Q.points[0]])
  assert.deepEqual(image[1][1],o.Q.points[0])
  assert.equal(Math.sign(image[1][1][1]-image[1][0][1]),Math.sign(y))
 }
}
console.log('Eigenvector identity, collapse and reversal passed')
