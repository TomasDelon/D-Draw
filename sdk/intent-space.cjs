'use strict'
// Preserve authored names even when the spatial renderer folds a point or
// stores only numeric endpoints. Camera changes never move world coordinates.
function space(input,spec,parseStatement){
 const declarations=new Map(),objects=[]
 let moving,controller=spec.slide,shift=spec.adjust
 for(const part of require('./authored-statements.cjs')(input)){
  if(part.text==='space()')continue
  const {id,op,args,mods}=parseStatement(part.text)
  if(op==='slide')moving=args[0]
  if(op==='cut'){
   moving=args[1]
   controller=spec.parts.find(p=>p.type==='cut')
  }
  if(op==='show'||op==='hide')declarations.get(args[0]).object.visible=op==='show'
  if(!id)continue
  const parents=[...new Set(args.filter(arg=>declarations.has(arg)))]
  const world=spec.observations.points[id]
  const object={id,role:op,kind:world?'point':op,parents,args,visible:!mods.includes('hide'),...(world?{world}:{})}
  declarations.set(id,{part,object})
  objects.push(object)
 }
 const motion={variables:[],constraints:{},dependents:{},camera:true}
 if(controller||shift){
  const target=shift?.target??moving
  const name=target+(shift?'.shift':'.offset')
  const bounds=shift?.bounds??controller.bounds??[-controller.r,controller.r]
  const initial=shift?0:controller.plane.offset
  const handle=declarations.get(target).object.visible?target:null
  motion.variables.push({name,initial,bounds,handle})
  motion.constraints[target]={direction:shift?.direction??controller.plane.n}
  const reached=new Set([target])
  for(const item of objects)if(item.parents.some(x=>reached.has(x)))reached.add(item.id)
  reached.delete(target)
  motion.dependents[name]=[...reached]
 }
 return {objects,declarations,motion}
}
function section(spec,objects){
 const variable={name:'plane.offset',initial:spec.h,bounds:[spec.lo,spec.hi],handle:'plane'}
 const name=variable.name
 return {variables:[variable],camera:true,constraints:{plane:{direction:spec.normal}},
  dependents:{[name]:objects.filter(o=>o.parents.includes('plane')).map(o=>o.id)},
  panels:{[name]:spec.linked?[0,1]:[0]}}
}
module.exports={space,section}
