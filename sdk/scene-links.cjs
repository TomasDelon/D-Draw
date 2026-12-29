'use strict'
// Draw a spatial network as short depth-sorted segments and round sites.
// Keep the row count fixed so camera changes update existing paths in place.
module.exports=function links(spatial){
 return function(base,data,trig=Math){
  const ops=spatial(base,data,trig)
  const run=(op,args)=>ops(op,args)
  run.layer=(id,gain)=>{
   const l=data.layers[id]
   if(!l.links)return ops.layer(id,gain)
   const points=l.x.map((x,i)=>[0,1,2].map(k=>ops('projection',[x,l.y[i],l.z[i],k])))
   const rows=[]
   const add=(z,d,fill,stroke,width)=>rows.push({z,d,fill,stroke,'stroke-width':width,'stroke-linecap':'round',opacity:1})
   for(let i=0;i<l.from.length;i++){
    const a=points[l.from[i]],b=points[l.to[i]]
    const at=(t,k)=>a[k]+(b[k]-a[k])*t
    for(let n=0;n<12;n++){
     const start=n/12,end=(n+1)/12
     add(at((n+.5)/12,2),'M'+at(start,0)+' '+at(start,1)+'L'+at(end,0)+' '+at(end,1),'none',l.color,l.width)
    }
   }
   points.forEach(([x,y,z],i)=>{
    const r=l.r[i]
    add(z+r/data.camera[0],'M'+(x-r)+' '+y+'a'+r+' '+r+' 0 1 0 '+2*r+' 0a'+r+' '+r+' 0 1 0 '+(-2*r)+' 0Z',l.palette[l.role[i]],'none',0)
   })
   return rows.sort((a,b)=>a.z-b.z)
  }
  return run
 }
}
