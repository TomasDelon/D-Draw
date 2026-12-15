'use strict'
const point=(x,y)=>[x,y,0]
function vector(origin,force){
 const end=origin.map((v,i)=>v+force[i])
 if(!end.every(Number.isFinite))throw RangeError('Vector exceeds numeric range')
 const arrow=force.some(Boolean)
 return {flat:origin[2]===0&&end[2]===0,force,end,arrow,lines:arrow?[[origin,end]]:[]}
}
module.exports=function mechanics(op,a,{get,number}){
 function count(n){if(a.length!==n)throw TypeError(op+' expects '+n+' arguments')}
 if(op==='torque'){
  count(1)
  const r=get(a[0])
  if(!r.moment||!r.sum)throw TypeError('Expected a resultant')
  return vector(r.end.map((v,i)=>v-r.sum[i]),r.moment)
 }
 if(op==='component'||op==='remainder'){
  count(2)
  const F=get(a[0]),axis=get(a[1])
  if(!F.arrow||F.lines.length!==1||F.lines[0].length!==2)throw TypeError('Expected one vector')
  if(axis.lines?.length!==1||axis.lines[0].length!==2)throw TypeError('Expected a segment or vector axis')
  const [A,B]=F.lines[0],[P,Q]=axis.lines[0]
  const v=B.map((x,i)=>x-A[i]),d=Q.map((x,i)=>x-P[i]),length=Math.hypot(...d)
  if(!length||!Number.isFinite(length))throw RangeError('Choose a nonzero finite axis')
  const unit=d.map(x=>x/length),along=unit.reduce((s,x,i)=>s+x*v[i],0)
  const projection=unit.map(x=>x*along)
  if(op==='component')return vector(A,projection)
  return vector(A.map((x,i)=>x+projection[i]),v.map((x,i)=>x-projection[i]))
 }
 if(op==='disc'){
  count(2)
  const collision=get(a[0]),index=number(a[1])-1
  if(!collision.centers||!collision.velocities||![0,1].includes(index))throw TypeError('Choose disc 1 or 2 from a discCollision')
  return {flat:true,dots:true,points:[collision.points[2+index]],lines:[collision.lines[2+index]],velocity:collision.velocities[index]}
 }
 if(op==='binary'){
  count(5)
  const [axis,e,m,n,t]=a.map(number),total=m+n
  if(!(axis>0&&e>=0&&e<1&&m>0&&n>0))throw RangeError('Use positive masses and semimajor axis, eccentricity in [0,1)')
  const turn=2*Math.PI,period=turn*Math.sqrt(axis**3/total)
  if(!(period>0&&Number.isFinite(period)&&Math.abs(t/period)<1e10))throw RangeError('Check period and time scale')
  const mean=turn*((t%period)/period)
  // Kepler's equation is monotone across the entire elliptic range.
  let lo=mean-e,hi=mean+e
  for(let i=0;i<56;i++){
   const u=(lo+hi)/2
   if(u-e*Math.sin(u)<mean)lo=u
   else hi=u
  }
  const b=axis*Math.sqrt(1-e*e)
  const at=(u,scale)=>point(scale*axis*(Math.cos(u)-e),scale*b*Math.sin(u))
  const weights=[-n/total,m/total]
  return {flat:true,period,time:t,points:weights.map(w=>at((lo+hi)/2,w)),dots:true,
   lines:weights.map(w=>Array.from({length:193},(_,i)=>at(turn*i/192,w)))}
 }
 if(op==='controlVolume'){
  count(2)
  const [A,B]=a.map(get)
  if([A,B].some(p=>p.points?.length!==1||p.points[0][2]!==0))throw TypeError('Supply two planar corners')
  const [[x,y],[u,v]]=[A.points[0],B.points[0]]
  const area=(u-x)*(v-y)
  if(!(x<u&&y<v&&area>0&&Number.isFinite(area)))throw RangeError('Use lower left and upper right corners')
  return {flat:true,volumeBox:[x,y,u,v],area,lines:[[point(x,y),point(u,y),point(u,v),point(x,v),point(x,y)]]}
 }
 if(op==='ports'){
  if(a.length<5||a.length>50||(a.length-2)%3)throw TypeError('Supply a control volume, scale and 1 to 16 side, fraction, rate triples')
  const box=get(a[0]).volumeBox,scale=number(a[1])
  if(!box||scale<=0)throw TypeError('Supply a control volume and a positive display scale')
  const [x,y,u,v]=box,lines=[]
  let inlet=0,outlet=0
  for(let i=2;i<a.length;i+=3){
   const side=a[i],f=number(a[i+1]),rate=number(a[i+2])
   if(f<0||f>1)throw RangeError('Use a side fraction between zero and one')
   const X=x+(u-x)*f,Y=y+(v-y)*f
   const sides={left:[x,Y,-1,0],right:[u,Y,1,0],top:[X,v,0,1],bottom:[X,y,0,-1]}
   if(!Object.hasOwn(sides,side))throw TypeError('Choose left, right, top or bottom')
   const [px,py,nx,ny]=sides[side],h=rate*scale/2
   if(rate<0)inlet-=rate
   else outlet+=rate
   if(rate)lines.push([point(px-h*nx,py-h*ny),point(px+h*nx,py+h*ny)])
  }
  if(!Number.isFinite(inlet+outlet)||!lines.flat(2).every(Number.isFinite))throw RangeError('Flux exceeds numeric range')
  return {flat:true,arrow:true,lines,inlet,outlet,accumulation:inlet-outlet}
 }
 if(op==='flowTrace'){
  count(8)
  const [vx,vy]=a,[x,y,start,end]=a.slice(2,6).map(number),kind=a[6],n=number(a[7])
  if(!['path','stream','streak'].includes(kind))throw TypeError('Choose path, stream or streak')
  if(!(end>start&&Number.isInteger(n)&&n>=2&&n<=128))throw RangeError('Use increasing time and 2 to 128 steps')
  const {solve}=require('./ode.cjs')
  let maxError=0
  function integrate(t,steps){
   const result=solve([vx,vy,'0'],point(x,y),t,end,steps,kind==='stream'?end:undefined)
   if(result.diagnostic)throw RangeError(result.diagnostic)
   maxError=Math.max(maxError,result.maxError)
   return result.points
  }
  // Release particles at the same seed at distinct times. The last is new.
  const path=kind==='streak'?Array.from({length:n+1},(_,i)=>i===n?point(x,y):integrate(start+(end-start)*i/n,n-i).at(-1)):integrate(start,n)
  return {flat:true,lines:[path],kind,maxError}
 }
}
