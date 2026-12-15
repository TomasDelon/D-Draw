'use strict'
// Derive read-only controls from normalized compiler data. Keep view motion
// separate from quantities that change the underlying mathematical objects.
module.exports=function inspectStudy({spec,tracks=[],locked}){
 const {kind,...data}=spec
 const objects=[],motion={variables:[],constraints:{},dependents:{}}
 const add=(id,role,parents=[],fields={})=>objects.push({id,role,kind:role,parents,...fields})
 function variable(name,initial,bounds,handle,dependents,unit){
  motion.variables.push({name,initial,bounds,handle,...(unit?{unit}:{})})
  motion.dependents[name]=dependents
 }
 if(kind==='curve'){
  const {points,constructions,curve}=require('./validate.cjs').validateCurveStudy(data,require('./profiles.cjs').defaultProfile())
  add('curve','function',[],{curve})
  const controls=locked?tracks.map(t=>t.id):points.map(p=>p.id)
  for(const {id,x} of points)add(id,'point',['curve'],{interactive:controls.includes(id),x:x.initial})
  for(const c of constructions)add(c.type,c.type,c.at?[c.at]:[c.from,c.to])
  const affected=ids=>[...ids,...objects.filter(o=>o.parents.some(p=>ids.includes(p))).map(o=>o.id)]
  if(locked){
   variable('phase',0,[0,1],controls[0],affected(controls))
   motion.variables[0].handles=controls
   motion.constraints.phase={tracks}
  }else for(const {id,x} of points)variable(id+'.x',x.initial,[x.min,x.max],id,affected([id]))
 }else if(kind==='projection'){
  const {vector,direction}=require('./validate-projection.cjs').validateProjection(data)
  add('vector','vector',[],{world:vector.initial})
  add('direction','direction',[],{angle:direction.initial})
  add('projection','projection',['vector','direction'])
  add('residual','residual',['vector','projection'])
  for(const [i,axis] of ['x','y'].entries())variable('vector.'+axis,vector.initial[i],vector[axis],'vector',['vector','projection','residual'])
  variable('direction',direction.initial,direction.range,'direction',['direction','projection','residual'],'radians')
 }else if(kind==='equation'){
  motion.camera=true
  const g=spec.state.geometry
  const parts=g.kind==='construction'?g.objects:[g]
  parts.forEach((o,i)=>add('geometry'+(i+1),o.kind,[],{coordinates:o.coords,parameters:o.constants,u:o.u,v:o.v}))
  motion.scope='rendered geometry'
 }else{
  const lab=require('./lab.cjs').renderer(spec,require('./profiles.cjs').defaultProfile())
  const {observations:o,handles}=lab.inspect()
  const args=require('./lab-api.cjs')().args(spec.source.slice(spec.source.indexOf('(')+1,-1))
  const names=Object.keys(o)
  const angle=(name,limit,handle,outputs)=>variable(name,o[name],[-limit*Math.PI/180,limit*Math.PI/180],handle,outputs,'radians')
  motion.camera=['frenet','tangentPlane','level3'].includes(spec.name)
  motion.scope='initial observations'
  if(spec.name==='pendulum'){
   angle('angle',175,'bob',names.filter(k=>!['time','length','gravity','damping','smallAnglePeriod','step','loopCloses'].includes(k)))
  }else if(spec.name==='optics'){
   angle('thetaIncident',65,'incident ray',['thetaIncident','thetaReflected','thetaTransmitted','impactX'])
  }else if(spec.name==='region'&&args[0]==='between'){
   for(const name of ['a','b'])variable(name,o[name],name==='a'?[+args[5],o.b]:[o.a,+args[6]],name,[name,'area','signedArea','intervals','undefinedIntervals'])
   motion.constraints={a:{upper:'b'},b:{lower:'a'}}
  }else{
   motion.handles=handles.map(({action,writes,domain,branch})=>({action,writes,domain,branch}))
   for(const h of handles){
    if(h.action==='direction'&&Array.isArray(o.direction)){
     variable('angle',Math.atan2(o.direction[1],o.direction[0]),null,'direction',['direction','directionalSlope','sectionSides'],'radians')
    }
    for(const key of h.writes||[]){
     if(!Number.isFinite(o[key])||motion.dependents[key])continue
     const bounds=Array.isArray(h.domain)?h.domain:h.domain?.[key]
     if(!Array.isArray(bounds))continue
     variable(key,o[key],bounds,h.action,names.filter(n=>!['domain','stage','direction',key==='u'?'v':key==='v'?'u':''].includes(n)))
    }
   }
   if(!motion.variables.length)motion.unclassified=true
  }
  for(const id of names){
   const parents=motion.variables.filter(v=>names.includes(v.name)&&v.name!==id&&motion.dependents[v.name].includes(id)).map(v=>v.name)
   add(id,'observation',parents,{interactive:motion.variables.some(v=>v.name===id)})
  }
 }
 return {objects,motion}
}
