'use strict'
const {expr}=require('./lab-api.cjs')('light')
module.exports=function(op,a,{get,number}){
 const known=['fan','waypoint','phasePath','statePoint','trajectory','position','velocity','acceleration','rolling','spring','displacement','coupled']
 if(!known.includes(op))return
 const count=n=>{if(a.length!==n)throw TypeError(op+' expects '+n+' arguments')}
 const val=x=>{const n=number(x);if(!Number.isFinite(n))throw RangeError('Expected finite number');return n}
 const finite=x=>{if(!Number.isFinite(x))throw RangeError('Non-finite kinematics result');return x}
 const dot=p=>({points:[[...p,0]],dots:true,flat:true})
 // A finite, authored sequence of planar positions, with zero-based indexing.
 if(op==='fan'){
  count(2)
  const [center,path]=a.map(get)
  if(center.points?.length!==1||!center.flat||!path.flat||path.lines?.length!==1||path.lines[0].length<2)throw TypeError('Use fan(center,planarPath)')
  return {flat:true,fanPath:path.kinematics?a[1]:undefined,faces:[[center.points[0],...path.lines[0]]]}
 }
 if(op==='waypoint'){
  const index=val(a[0]),n=(a.length-1)/2
  if(!Number.isInteger(n)||n<1||n>257||!Number.isInteger(index)||index<0||index>=n)throw RangeError('Choose an integer index in 1 to 257 coordinate pairs, starting at zero')
  const coords=a.slice(1).map(val)
  return dot(coords.slice(index*2,index*2+2))
 }
 // Two second-order equations. Precompute once for all drawing samples.
 if(op==='phasePath'){
  count(8)
  const [x,y,v,w,duration,n]=a.slice(2).map(val)
  if(!(duration>0&&Number.isInteger(n)&&n>=2&&n<=2048))throw RangeError('Use positive duration and 2 to 2048 integration steps')
  const [f,g]=a.slice(0,2).map(s=>expr(s,['x','y','v','w','t']))
  const rate=([x,y,v,w],t)=>[v,w,finite(f(x,y,v,w,t)),finite(g(x,y,v,w,t))]
  let q=[x,y,v,w]
  const states=[q],h=duration/n
  const advance=(k,s)=>q.map((x,j)=>finite(x+s*k[j]))
  for(let i=0;i<n;i++){
   const t=i*h,k=rate(q,t),l=rate(advance(k,h/2),t+h/2)
   const m=rate(advance(l,h/2),t+h/2),r=rate(advance(m,h),t+h)
   q=advance(k.map((x,j)=>x+2*l[j]+2*m[j]+r[j]),h/6)
   states.push(q)
  }
  return {states,duration}
 }
 if(op==='statePoint'){
  count(4)
  const {states,duration}=get(a[0]),t=val(a[1])
  if(!states||t<0||t>duration)throw RangeError('Sample a phasePath within its time domain')
  const u=t/duration*(states.length-1),i=Math.min(Math.floor(u),states.length-2)
  const q=states[i].map((x,j)=>x+(u-i)*(states[i+1][j]-x))
  return dot(a.slice(2).map(s=>finite(expr(s,['x','y','v','w','t'])(...q,t))))
 }
 if(op==='trajectory'){
  count(5);const x=expr(a[0],['t']),y=expr(a[1],['t']),lo=val(a[2]),hi=val(a[3]),n=val(a[4]);if(!(hi>lo)||!Number.isInteger(n)||n<2||n>4096)throw RangeError('Expected increasing interval and 2 to 4096 samples')
  const lines=[Array.from({length:n+1},(_,i)=>{const t=lo+(hi-lo)*i/n;return [finite(x(t)),finite(y(t)),0]})]
  return {flat:true,lines,kinematics:{x:a[0],y:a[1],domain:[lo,hi]}}
 }
 if(['position','velocity','acceleration'].includes(op)){
  count(2);const object=get(a[0]),k=object&&object.kinematics;if(!k)throw TypeError('Expected a trajectory');const t=val(a[1]),[lo,hi]=k.domain;if(t<lo||t>hi)throw RangeError('Time outside trajectory domain')
  const fs=[expr(k.x,['t']),expr(k.y,['t'])],h=(hi-lo)*1e-4
  const evaluate=(f,u)=>finite(finite(f(u)))
  const p=fs.map(f=>evaluate(f,t))
  if(op==='position')return dot(p)
  // One-sided differences at the ends avoid evaluating outside the declared domain.
  const start=Math.max(lo,Math.min(t-h,hi-2*h)),u=(t-start)/h
  const d=fs.map(f=>{const f0=evaluate(f,start),f1=evaluate(f,start+h),f2=evaluate(f,start+2*h);return finite(op==='velocity'?((2*u-3)*f0+(4-4*u)*f1+(2*u-1)*f2)/(2*h):(f0-2*f1+f2)/(h*h))})
  return {flat:true,arrow:true,lines:[[[...p,0],[finite(p[0]+d[0]),finite(p[1]+d[1]),0]]],vector:d,origin:p}
 }
 if(op==='rolling'){
  count(3)
  const [r,speed,t]=['length','speed','time'].map((dimension,i)=>{
   if(!/^[A-Z]\w*$/.test(a[i]))return val(a[i])
   const q=get(a[i])
   if(q.dimension!==dimension)throw TypeError('Expected '+dimension+' for rolling argument '+(i+1))
   return finite(q.si)
  })
  if(!(r>0))throw RangeError('Expected positive radius')
  const angle=speed*t/r,cx=finite(speed*t),x=finite(cx-r*Math.sin(angle)),y=finite(r-r*Math.cos(angle))
  const rim=Array.from({length:97},(_,i)=>[cx+r*Math.cos(i*Math.PI/48),r+r*Math.sin(i*Math.PI/48),0])
  const omega=-speed/r
  const contactVelocity=[finite(speed+omega*r),0]
  return {...dot([x,y]),center:[cx,r],contact:[cx,0],angle,contactVelocity,lines:[rim,[[cx,r,0],[x,y,0]]]}
 }
 if(op==='displacement'){
  if(a.length===4){
   const s=get(a[0]),lo=val(a[1]),hi=val(a[2]),n=val(a[3])
   if(!s.spring||lo<0||hi<=lo||!Number.isInteger(n)||n<2||n>4096)
    throw RangeError('Use displacement(spring,start,end,steps) with increasing nonnegative times and 2–4096 steps')
   return {flat:true,lines:[Array.from({length:n+1},(_,i)=>{
    const t=lo+(hi-lo)*i/n
    return [t,s.evaluate(t).position,0]
   })]}
  }
  count(2)
  const s=get(a[0]),t=val(a[1])
  if(!s.spring)throw TypeError('Expected spring parameters')
  const state=s.evaluate(t)
  return {...dot([t,state.position]),...state,reading:true}
 }
 if(op==='coupled'){
  count(5)
  const s=get(a[0]).spring
  if(!s)throw TypeError('Expected spring parameters')
  const [link,x2,v2,t]=a.slice(1).map(val)
  if(link<0)throw RangeError('Use nonnegative coupling stiffness')
  const {mass:m,damping:c,stiffness:k,initialPosition:x1,initialVelocity:v1}=s
  // Symmetric and antisymmetric normal coordinates diagonalize the system.
  const plus=spring(m,c,k,(x1+x2)/2,(v1+v2)/2).evaluate(t)
  const minus=spring(m,c,finite(k+2*link),(x1-x2)/2,(v1-v2)/2).evaluate(t)
  const combine=key=>[finite(plus[key]+minus[key]),finite(plus[key]-minus[key])]
  const positions=combine('position'),velocities=combine('velocity'),accelerations=combine('acceleration')
  const energy=finite((m*(velocities[0]**2+velocities[1]**2)+k*(positions[0]**2+positions[1]**2)+link*(positions[0]-positions[1])**2)/2)
  const points=positions.map((x,i)=>[x,1-i,0])
  return {flat:true,positions,velocities,accelerations,energy,points,dots:true,lines:points.map(p=>[[0,p[1],0],p])}
 }
 count(5);const m=val(a[0]),c=val(a[1]),k=val(a[2]),x0=val(a[3]),v0=val(a[4]);if(!(m>0&&k>0&&c>=0))throw RangeError('Expected positive mass and stiffness and nonnegative damping')
 return spring(m,c,k,x0,v0)
 function spring(m,c,k,x0,v0){
  const gamma=c/(2*m),disc=gamma*gamma-k/m
  return {spring:{mass:m,damping:c,stiffness:k,initialPosition:x0,initialVelocity:v0},evaluate(t){
   if(!Number.isFinite(t)||t<0)throw RangeError('Expected nonnegative finite time')
   let x,v
   if(Math.abs(disc)<1e-12*Math.max(gamma*gamma,k/m)){const b=v0+gamma*x0,e=Math.exp(-gamma*t);x=e*(x0+b*t);v=e*(b-gamma*(x0+b*t))}
   else if(disc<0){const w=Math.sqrt(-disc),b=(v0+gamma*x0)/w,e=Math.exp(-gamma*t),s=Math.sin(w*t),co=Math.cos(w*t);x=e*(x0*co+b*s);v=e*((-x0*w*s+b*w*co)-gamma*(x0*co+b*s))}
   else{const q=Math.sqrt(disc),r2=-gamma-q,r1=(k/m)/r2,b=(v0-r1*x0)/(r2-r1),aa=x0-b;x=aa*Math.exp(r1*t)+b*Math.exp(r2*t);v=aa*r1*Math.exp(r1*t)+b*r2*Math.exp(r2*t)}
   return {position:finite(x),velocity:finite(v),acceleration:finite((-c*v-k*x)/m)}
  }}
 }
}
