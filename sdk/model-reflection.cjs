'use strict'
// Transport the reference gradient as a scalar field on a horizontal plane.
// Rotate its covector, accounting for foreshortening. Close to edge-on,
// smoothly bound the inverse projection instead of dividing by zero.
function endpoints(data,camera,solid){
 const [a,b]=camera,[u,v]=data.lightView
 const {cx,center,scale}=data.views[0]
 if(a===u&&b===v)return [185,31,434,360]
 const z=((solid?data.solid.depth:0)-center[2])*scale
 const c=Math.cos(a-u),s=Math.sin(a-u)
 const dx=249,dy=329,l=dx*dx+dy*dy
 const t=Math.sin(b),h=Math.sin(v)
 const x=c*dx-s*h*dy
 const e=Math.min(.18,Math.abs(h))
 const inverse=Math.abs(t)>=e&&t!==0?1/t:e?t*(2-(t/e)**2)/(e*e):0
 const y=inverse*(s*dx+c*h*dy)+(e?0:c*dy)
 const k=l/Math.max(1,x*x+y*y)
 const offset=((cx-185)*dx+(190-Math.cos(v)*z-31)*dy)/l
 const left=cx-offset*x*k,top=190-Math.cos(b)*z-offset*y*k
 return [left,top,left+x*k,top+y*k].map(n=>+n.toFixed(5))
}
exports.endpoints=endpoints
exports.apply=function(data,cameras,seconds){
 const names=['x1','y1','x2','y2']
 const cache=new Map()
 data.defs=data.defs.replace(/<linearGradient id="finish-(\w+)-\d+" gradientUnits="userSpaceOnUse" [^>]+>/g,(tag,name)=>{
  const solid=name===data.solid?.name
  if(!cache.has(solid)){
   const samples=cameras.map(c=>endpoints(data,c,solid))
   const text=names.map((key,i)=>samples.length===1?key+'="'+samples[0][i]+'"':
    '<animate attributeName="'+key+'" values="'+samples.map(p=>p[i]).join(';')+'" calcMode="discrete" dur="'+seconds+'s" repeatCount="indefinite"/>').join(samples.length===1?' ':'')
   cache.set(solid,text)
  }
  return cameras.length===1?tag.replace(/x1=.*>/,cache.get(solid)+'>'):tag+cache.get(solid)
 })
}
