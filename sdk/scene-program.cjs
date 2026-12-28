'use strict'
// Compile once. No artwork is emitted or evaluated by a numeric query.
exports.composeScene=(main,libs)=>require('./scene.cjs').composeScene(main,libs)
exports.compileProgram=function compileProgram(source){
 if(typeof source!=='string'||source.length>8192)throw TypeError('Expected D Draw source up to 8192 characters')
 const scene=require('./scene.cjs')
 const {spec}=scene.parse(source,true)
 const code=require('./scene-plan.cjs').queryCode(spec)
 const {query}=scene.renderer({...spec,code,scheduled:true})
 const inputs=Object.fromEntries(spec.controls.filter(c=>c.id).map(({id,initial,lo,hi,region,other})=>
  [id,{initial,min:lo,max:hi,...region?{pairedWith:spec.controls[other].id,disk:region.slice(0,3),gap:region[3]||0}:{}}]))
 return Object.assign(query,{inputs,seconds:spec.seconds,outputs:Object.keys(spec.signals)})
}
