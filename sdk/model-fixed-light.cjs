'use strict'
// Shaders take normals in projected coordinates. Interpret the authored
// direction in the opening view, then express the same light in each view.
module.exports=function fixedLight(project){
 return function render(data,state,camera,phase,depth){
  const [a,b]=camera,[u,v]=data.lightView
  if(a===u&&b===v)return project(data,state,camera,phase,depth)
  const [x,y,z]=data.light||[-.36,-.48,.8]
  const horizontal=y*Math.sin(v)+z*Math.cos(v)
  const vertical=z*Math.sin(v)-y*Math.cos(v)
  const c=Math.cos(a-u),s=Math.sin(a-u)
  const along=c*horizontal+s*x
  const light=[c*x-s*horizontal,Math.sin(b)*along-Math.cos(b)*vertical,
   Math.cos(b)*along+Math.sin(b)*vertical]
  return project({...data,light},state,camera,phase,depth)
 }
}
