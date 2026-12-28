'use strict'
const {expr}=require('./lab-api.cjs')('light')
// Cell-centred elevation with face velocities. Every internal flux is
// subtracted from one cell and added to its neighbour in the same step.
module.exports=function basin(a,{bounds,resolution:n,number}){
 if(a.length!==5)throw TypeError('Use basin(elevation,wetMask,depth,viscosity,time)')
 const [H,nu,time]=a.slice(2).map(number)
 if(H<=0||nu<0||time<0)throw RangeError('Use positive depth and nonnegative viscosity and time')
 const [x0,x1,y0,y1]=bounds,dx=(x1-x0)/n,dy=(y1-y0)/n,g=9.81
 const k2=1/dx**2+1/dy**2
 const steps=Math.ceil(time*(3*Math.sqrt(g*H*k2)+6*nu*k2))
 if(!Number.isFinite(steps)||steps>1536||steps*n*n>500000)throw RangeError('Basin step budget exceeded. Reduce time, viscosity or resolution.')
 const dt=time/(steps||1),s=n+2,N=s*s
 const eta=new Float64Array(N),wet=new Uint8Array(N),cells=[]
 const [initial,mask]=a.slice(0,2).map(v=>expr(v,['x','y']))
 for(let j=1;j<=n;j++)for(let i=1;i<=n;i++){
  const p=j*s+i,x=x0+dx*(i-.5),y=y0+dy*(j-.5),m=mask(x,y)
  if(!Number.isFinite(m))throw RangeError('Undefined wet mask')
  if(m<=0)continue
  wet[p]=1;cells.push(p);eta[p]=initial(x,y)
  if(!(Math.abs(eta[p])<=H*.25))throw RangeError('Use small elevations within a quarter of the depth')
 }
 if(!cells.length)throw RangeError('Wet mask excludes every cell')
 function faces(offset,spacing){
  const edges=cells.filter(p=>wet[p+offset])
  let v=new Float64Array(N),next=v.slice()
  return {
   velocity:p=>v[p],
   accelerate(){
    for(const p of edges){
     const lap=(v[p-1]+v[p+1]-2*v[p])/(dx*dx)+(v[p-s]+v[p+s]-2*v[p])/(dy*dy)
     next[p]=v[p]+dt*(nu*lap-g*(eta[p+offset]-eta[p])/spacing)
    }
    const tmp=v;v=next;next=tmp
   },
   transport(){
    for(const p of edges){
     const flux=dt*H*v[p]/spacing
     eta[p]-=flux;eta[p+offset]+=flux
    }
   }
  }
 }
 const u=faces(1,dx),v=faces(s,dy)
 for(let t=0;t<steps;t++){
  u.accelerate();v.accelerate()
  u.transport();v.transport()
  for(const p of cells)if(!(Math.abs(eta[p])<.5*H))throw RangeError('Wave outside linear regime. Reduce initial elevation.')
 }
 let volume=0,energy=0,maxPressure=0
 const surface=[],samples=[]
 for(const p of cells){
  const i=p%s,j=(p-i)/s,x=x0+(i-1)*dx,y=y0+(j-1)*dy
  const corner=(a,b)=>{
   const ids=[p]
   if(wet[p+a])ids.push(p+a)
   if(wet[p+b])ids.push(p+b)
   if(ids.length>1&&wet[p+a+b])ids.push(p+a+b)
   return ids.reduce((z,q)=>z+eta[q],0)/ids.length
  }
  surface.push([[x,y,corner(-1,-s)],[x+dx,y,corner(1,-s)],[x+dx,y+dy,corner(1,s)],[x,y+dy,corner(-1,s)]])
  const pressure=1000*g*(H+eta[p])
  maxPressure=Math.max(maxPressure,pressure)
  volume+=dx*dy*(H+eta[p])
  energy+=500*dx*dy*(g*eta[p]**2+H*(u.velocity(p)**2+v.velocity(p)**2))
  samples.push([x+dx/2,y+dy/2,eta[p],pressure,(u.velocity(p)+u.velocity(p-1))/2,(v.velocity(p)+v.velocity(p-s))/2])
 }
 if(![volume,energy,maxPressure].every(Number.isFinite))throw RangeError('Basin outside numeric range')
 return {faces:surface,samples,steps,volume,energy,maxPressure}
}
