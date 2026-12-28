'use strict'
// Project a continuous studio reflection across the whole object. Each
// illumination band keeps its own gradient in the same screen coordinates.
exports.prepare=function(data){
 let enabled=false
 for(const [name,style] of Object.entries(data.styles)){
  if(!style.finish)continue
  enabled=true
  const rgb=style.color.slice(1).match(/../g).map(s=>parseInt(s,16))
  const metal=style.finish==='metal'
  const stops=metal?[[0,.44],[.28,.72],[.44,1],[.55,.88],[.76,.54],[1,.78]]:[[0,.32],[.27,.7],[.52,.98],[.7,.74],[1,.34]]
  style.ramp=Array.from({length:16},(_,i)=>{
   const id='finish-'+name+'-'+i
   const color=t=>'#'+rgb.map((v,k)=>{
    const tint=metal?[.76,.88,1][k]:[.5,1.12,1.15][k]
    return Math.min(255,Math.round(v*tint*t*(.46+.05*i))).toString(16).padStart(2,'0')
   }).join('')
   data.defs+='<linearGradient id="'+id+'" gradientUnits="userSpaceOnUse" x1="185" y1="31" x2="434" y2="360">'+
    stops.map(([offset,t])=>'<stop offset="'+offset+'" stop-color="'+color(t)+'"/>').join('')+'</linearGradient>'
   return 'url(#'+id+')'
  })
 }
 return enabled
}
exports.project=function finish(project){
 return function render(data,state,camera,phase,depth){
  const shapes=project(data,state,camera,phase,depth)
  for(const {attrs} of shapes){
   const style=data.styles[attrs['data-object']]
   if(!style?.ramp||attrs['data-shade']===undefined)continue
   const level=data.profile ? Math.round(Math.max(0,parseInt(attrs.fill.slice(5,7),16)/parseInt(style.color.slice(5,7),16)-.4)/.044) : attrs['data-shade']
   attrs.fill=attrs.stroke=style.ramp[Math.min(15,level)]
   attrs['stroke-width']=data.profile ? .7 : 1.15
  }
  return shapes
 }
}
