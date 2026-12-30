'use strict'
const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const sdk=require('./index.cjs')
const source=name=>fs.readFileSync(__dirname+'/examples/tl/semantics/'+name+'.dd','utf8')
const model=name=>sdk.compileProgram(source(name))

test('semantic studies produce offline SVG outlines',()=>{
 for(const id of ['compiler','descent','attributes','dependency-cycle','live-variables']){
  const input=source(id)
  const {svg}=sdk.compileSampler(input)(0)
  assert.match(svg,/<path/)
  assert.doesNotMatch(svg,/NaN|Infinity|<text/)
  if(input.includes('drag('))assert.match(sdk.generateDiagram(input,{format:'interactive-svg'}).svg,/<script/)
 }
})
test('recursive descent skips a bad token and returns through both callers',()=>{
 const run=model('descent')
 for(let k=0;k<10;k++){
  const step=run(0,{d:80+k*72})
  assert.equal(step.stackDepth,[1,1,2,2,3,3,2,2,1,0][k])
  assert.equal(step.position,[0,1,1,2,2,3,3,4,4,5][k])
  assert.equal(step.errors,Number(k>=5))
 }
})
test('an inherited accumulator preserves the sum and feedback closes the dependency cycle',()=>{
 const run=model('attributes'),feedback=model('dependency-cycle')
 for(let k=0;k<=6;k++){
  const state=run(0,{d:100+105*k})
  assert.equal(state.accumulator,[2,2,5,9,9,9,9][k])
  assert.equal(state.left,9)
  assert.equal(state.right,state.left)
 }
 assert.deepEqual(feedback(0,{d:180}),{cyclic:0,schedulable:1})
 assert.deepEqual(feedback(0,{d:520}),{cyclic:1,schedulable:0})
})
test('liveness at a branch joins both successors and stabilizes at iteration three',()=>{
 const run=model('live-variables')
 for(let k=0;k<=5;k++){
  const {inA,inB,inC,join}=run(0,{cursor:360+80*k})
  assert.equal(join,inB|inC)
  assert.equal(inA,[0,1,3,3,3,3][k])
  assert.equal(inB,[0,1,1,3,3,3][k])
  assert.equal(inC,k===0?0:2)
 }
})
