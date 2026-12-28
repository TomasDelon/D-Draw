'use strict'
// Horizontal slabs between successive vertex heights. Nonintersecting
// boundaries preserve their left-to-right order within each open slab.
module.exports=function extrudeProfile(depth,profiles){
 if(!(depth>0)||!profiles.length)throw TypeError('Use extrudeProfile(positiveDepth,outline,...holes)')
 const edges=[],levels=[],faces=[],contours=[]
 const close=([x,y],[u,v])=>Math.hypot(u-x,v-y)<1e-10
 const cross=([x,y],[u,v],[p,q])=>(u-x)*(q-y)-(v-y)*(p-x)
 for(const profile of profiles){
  const line=profile.lines?.length===1?profile.lines[0]:profile.points
  if(!profile.flat||!line||line.length<3||edges.length+line.length>1024)throw TypeError('Use planar contours within 1024 vertices')
  const loop=close(line[0],line.at(-1))?line.slice(0,-1):line
  if(loop.length<3)throw TypeError('Use three distinct contour vertices')
  contours.push(loop.map(([x,y])=>[x,y]))
  loop.forEach((p,i)=>{
   const q=loop[(i+1)%loop.length]
   if(close(p,q))throw TypeError('Coincident contour vertices')
   levels.push(p[1]);edges.push({p,q,loop})
   faces.push([[p[0],p[1],0],[q[0],q[1],0],[q[0],q[1],depth],[p[0],p[1],depth]])
  })
 }
 for(let i=0;i<edges.length;i++){
  const {p,q,loop}=edges[i]
  for(let j=0;j<i;j++){
   const {p:a,q:b,loop:other}=edges[j]
   if(other===loop&&(p===b||q===a))continue
   if([0,1].some(k=>Math.max(p[k],q[k])<Math.min(a[k],b[k])||Math.min(p[k],q[k])>Math.max(a[k],b[k])))continue
   if(cross(p,q,a)*cross(p,q,b)<=0&&cross(a,b,p)*cross(a,b,q)<=0)
    throw TypeError('Contours cannot touch or cross')
  }
 }
 const xAt=({p,q},y)=>p[0]+(q[0]-p[0])*((y-p[1])/(q[1]-p[1]))
 levels.sort((a,b)=>a-b)
 let area=0
 for(let i=1;i<levels.length;i++){
  const y=levels[i-1],z=levels[i],mid=(y+z)/2
  if(z-y<1e-10)continue
  const active=edges.filter(({p,q})=>(p[1]>mid)!==(q[1]>mid)).sort((a,b)=>xAt(a,mid)-xAt(b,mid))
  for(let j=0;j<active.length;j+=2){
   const l=active[j],r=active[j+1]
   const a=xAt(l,y),b=xAt(r,y),c=xAt(r,z),d=xAt(l,z)
   const points=[[a,y],[b,y],[c,z],[d,z]].filter((p,k,list)=>!k||!close(p,list[k-1]))
   if(points.length<3)continue
   area+=(b-a+c-d)*(z-y)/2
   faces.push(points.map(([x,y])=>[x,y,depth]),points.reverse().map(([x,y])=>[x,y,0]))
   if(faces.length>12000)throw RangeError('Too many profile faces')
  }
 }
 if(!Number.isFinite(area*depth)||area<=0)throw RangeError('Expected positive finite profile volume')
 return {faces,area,volume:area*depth,extrusion:{depth,contours}}
}
