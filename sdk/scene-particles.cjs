'use strict'
// Project the basis once per camera change. Batch equal-weight samples into
// a fixed number of SVG paths so time updates never rebuild the SVG tree.
module.exports=function layers(spatial){
 return function(base,data,trig=Math){
  data={...data,layers:data.layers.map(l=>l.world?{...l,style:l.style.slice()}:l)}
  const ops=spatial(base,data,trig),lights=data.layers.map(l=>l.world?l.style.slice(0,3):null)
  let origin,x,y,z
  function run(op,args){
   const value=ops(op,args)
   if(op==='camera'){
    const project=p=>[0,1,2].map(k=>ops('projection',[...p,k]))
    origin=project([0,0,0])
    const axis=p=>project(p).map((v,i)=>v-origin[i])
    x=axis([1,0,0]);y=axis([0,1,0]);z=axis([0,0,1])
    lights.forEach((v,i)=>{
     if(!v)return
     const style=data.layers[i].style
     for(let k=0;k<3;k++)style[k]=(v[0]*x[k]+v[1]*y[k]+v[2]*z[k])/(k===2?1:data.camera[0])
    })
   }
   return value
  }
  run.layer=(id,gain)=>{
   const l=data.layers[id]
   if(!l.particles)return ops.layer(id,gain)
   const paths=Array.from({length:8},()=>[])
   for(let i=0;i<l.x.length;i++){
    const weight=l.weight[i]
    if(!weight)continue
    const a=gain*l.rate[i],c=trig.cos(a),s=trig.sin(a)
    const u=l.x[i]*c-l.y[i]*s,v=l.x[i]*s+l.y[i]*c
    const px=origin[0]+u*x[0]+v*y[0]+l.h[i]*z[0],py=origin[1]+u*x[1]+v*y[1]+l.h[i]*z[1]
    if(!Number.isFinite(px+py))throw RangeError('Non-finite particle projection')
    paths[Math.min(7,Math.floor(weight*8))].push('M'+Math.round(px*10)/10+' '+Math.round(py*10)/10+'h.01')
   }
   return paths.map((row,i)=>({z:i,d:row.join(''),fill:'none',stroke:l.color,
    'stroke-width':l.radius*(.65+i*.2),'stroke-linecap':'round',opacity:(i+1)/8}))
  }
  return run
 }
}
