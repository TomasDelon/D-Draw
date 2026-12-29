'use strict'
exports.formatScene=source=>require('./scene.cjs').formatScene(source)
// Compile once. No artwork is emitted or evaluated by a numeric query.
exports.composeScene=(main,libs)=>require('./scene.cjs').composeScene(main,libs)
exports.compileProgram=function compileProgram(source){
 if(typeof source!=='string'||source.length>8192)throw TypeError('Expected D Draw source up to 8192 characters')
 const scene=require('./scene.cjs')
 const {spec}=scene.parse(source,true)
 const code=require('./scene-plan.cjs').queryCode(spec)
 const {query}=scene.renderer({...spec,code,queryOnly:true})
 const inputs=Object.fromEntries(spec.controls.filter(c=>c.id).map(({id,initial,lo,hi,region,other,discrete})=>
  [id,{initial,min:lo,max:hi,...discrete?{step:1}:{},...region?{pairedWith:spec.controls[other].id,disk:region.slice(0,3),gap:region[3]||0}:{}}]))
 return Object.assign(query,{inputs,seconds:spec.seconds,outputs:Object.keys(spec.signals)})
}
exports.programTable=function programTable(source,options={}){
 const run=exports.compileProgram(source)
 if(!run.outputs.length)throw Error('Use observe(name,value) to select table columns')
 const range=require('./scene-range.cjs')(run,options)
 const axis=options.sweep?'input.'+options.sweep:'time'
 const columns=[axis],rows=[]
 for(let i=0;i<range.samples;i++){
  const {coordinate,observations}=range.at(i/(range.samples-1))
  const row=[coordinate]
  function append(name,value){
   if(Array.isArray(value)){
    for(let j=0;j<value.length;j++)append(name+'.'+j,value[j])
    return
   }
   if(!Number.isFinite(value))throw TypeError('Expected finite numeric data for '+name)
   if(row.length>=256)throw RangeError('Table width exceeds 256 columns. Observe a smaller selection.')
   if(i===0)columns.push(name)
   else if(columns[row.length]!==name)throw RangeError('Variable table columns at sample '+i)
   row.push(value)
  }
  for(const name of run.outputs)append(name===axis?'signal.'+name:name,observations[name])
  if(row.length!==columns.length)throw RangeError('Variable table width at sample '+i)
  rows.push(row)
 }
 return {columns,rows}
}
