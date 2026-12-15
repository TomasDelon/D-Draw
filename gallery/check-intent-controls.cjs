'use strict'
const assert=require('node:assert/strict')
const {inspectDrawing,sampleDrawing,expandDrawing}=require('../sdk')
const {read}=require('./language.cjs')
const entries=require('./sources.json')
const counts={}
for(const {id,folder} of entries){
 const source=read(id,folder)
 const {family,motion,objects}=inspectDrawing(source,{details:true})
 counts[family]=(counts[family]||0)+1
 assert(objects.length&&motion&&!motion.unclassified,id)
 for(const {name,bounds,initial} of motion.variables){
  assert(Number.isFinite(initial),id+' '+name)
  if(bounds)assert(bounds.length===2&&bounds.every(Number.isFinite)&&initial>=bounds[0]-1e-10&&initial<=bounds[1]+1e-10,id+' '+name)
 }
 if(family==='graph'){
  const states=motion.constraints.step.states
  for(const [i,state] of states.entries()){
   const o=sampleDrawing(source,(i+.5)/states.length).observations
   assert.equal(o.step,i,id)
   assert.deepEqual(o.activeStates||[o.active],state.states,id)
  }
 }
 if(family==='lab'){
  const keys=new Set(objects.map(o=>o.id))
  for(const names of Object.values(motion.dependents))for(const key of names)assert(keys.has(key),id+' '+key)
 }
 if(family==='space'){
  const {spec}=expandDrawing(source)
  for(const {name} of motion.variables){
   for(const p of spec.parts.filter(p=>p.slope&&p.slope.some(x=>x!==0)))
    assert(motion.dependents[name].includes(p.pointName),id+' missing '+p.pointName)
  }
 }
}
console.log(entries.length,'sources inspected',counts)
