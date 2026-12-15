'use strict'
const assert=require('node:assert/strict')
const {inspectDrawing,expandDrawing}=require('../sdk')
const {read}=require('./language.cjs')
let models=0,variables=0
for(const {id,folder} of require('./sources.json')){
 const source=read(id,folder)
 if(expandDrawing(source).spec.kind!=='model')continue
 const {motion}=inspectDrawing(source,{details:true})
 models++
 for(const {name,handle} of motion.variables){
  variables++
  if(!handle)continue
  assert(motion.panels[name]?.length,id+' missing affected panel for '+name)
  assert(motion.dependents[name].includes(handle),id+' missing handle '+handle)
 }
}
console.log(models+' models inspected, '+variables+' variables')
