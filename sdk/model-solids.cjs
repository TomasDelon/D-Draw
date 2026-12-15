const add=(a,b,t=1)=>a.map((x,i)=>x+t*b[i])
const cross=([x,y,z],[u,v,w])=>[y*w-z*v,z*u-x*w,x*v-y*u]
function unit(v){
 const n=Math.hypot(...v)
 if(!n||!Number.isFinite(n))throw RangeError('Expected a finite nonzero direction')
 return v.map(x=>x/n)
}
function frame(n){
 const u=unit(cross(Math.abs(n[2])>.9?[0,1,0]:[0,0,1],n))
 return [u,cross(n,u)]
}
function mesh(m,n,at){
 const faces=[]
 let row
 for(let i=0;i<=m;i++){
  const prev=row
  row=Array.from({length:n+1},(_,j)=>at(i/m,j/n))
  if(i)for(let j=1;j<=n;j++)faces.push([prev[j-1],row[j-1],row[j],prev[j]])
 }
 return faces
}
function plane(values){
 const [a,b,c,k,extent=2.3]=values
 if(![4,5].includes(values.length)||!(extent>0))throw TypeError('Use plane(nx,ny,nz,offset[,halfWidth])')
 const n=unit([a,b,c]),d=k/Math.hypot(a,b,c),p=n.map(x=>x*d),[u,v]=frame(n)
 const faces=mesh(1,1,(s,t)=>add(add(p,u,(2*s-1)*extent),v,(2*t-1)*extent))
 return {plane:{n,d,u,v},faces,points:[p],dots:true}
}
function globe(values,resolution){
 const [radius,x=0,y=0,z=0]=values
 if(![1,4].includes(values.length)||radius<=0)throw RangeError('Expected sphere(radius[,x,y,z]) with positive radius')
 const faces=mesh(2*resolution,resolution,(s,t)=>{
  const a=2*Math.PI*s,b=Math.PI*(t-.5),r=radius*Math.cos(b)
  return [x+r*Math.cos(a),y+r*Math.sin(a),z+radius*Math.sin(b)]
 })
 return {ball:{center:[x,y,z],radius},faces,cost:1,field:(u,v,w)=>(u-x)**2+(v-y)**2+(w-z)**2-radius*radius}
}
function section({center,radius},{n,d,u,v},resolution){
 const distance=d-center.reduce((s,x,i)=>s+x*n[i],0),p=add(center,n,distance)
 const gap=radius-Math.abs(distance),eps=32*Number.EPSILON*Math.max(radius,Math.abs(d),...center.map(Math.abs))
 if(gap < -eps)return {lines:[],type:'empty'}
 if(gap<=eps)return {points:[p],dots:true,type:'point'}
 const r=Math.sqrt(gap*(radius+Math.abs(distance))),m=Math.max(96,8*resolution)
 const ring=Array.from({length:m},(_,i)=>{
  const a=2*Math.PI*i/m
  return add(add(p,u,r*Math.cos(a)),v,r*Math.sin(a))
 })
 return {lines:[[...ring,ring[0]]],type:'circle',center:p,radius:r}
}
module.exports={globe,plane,section}

function cylinder(values,resolution){
 const [r,lo,hi,x=0,y=0]=values
 if(![3,5].includes(values.length)||!(r>0&&lo<hi))throw RangeError('Use cylinder(radius,zMin,zMax[,x,y])')
 const faces=mesh(2*resolution,Math.ceil(resolution/3),(u,v)=>[x+r*Math.cos(2*Math.PI*u),y+r*Math.sin(2*Math.PI*u),lo+v*(hi-lo)])
 return {cylinder:{r,lo,hi,x,y},faces}
}
// Parameterize the lateral wall about the direction toward the sphere center.
// Split at real-domain endpoints and both finite height limits.
function wall({center:[a,b,h],radius:R},{x,y,r,lo,hi},resolution){
 const d=Math.hypot(a-x,b-y),theta=Math.atan2(b-y,a-x)
 const peak=R*R-(d-r)**2,span=2*d*r,eps=1e-12*Math.max(R*R,r*r,d*d)
 const at=(t,sign)=>[x+r*Math.cos(theta+t),y+r*Math.sin(theta+t),h+sign*Math.sqrt(Math.max(0,peak-span*(1-Math.cos(t))))]
 const lines=[],points=[]
 if(peak < -eps)return {lines}
 if(Math.abs(peak)<=eps&&span>0)return h>=lo&&h<=hi?{points:[at(0,0)],dots:true}:{lines}
 const cuts=[0,Math.PI]
 if(span)for(const z of [h,lo,hi]){
  const q=1-(peak-(z-h)**2)/span
  if(q>-1&&q<1)cuts.push(Math.acos(q))
 }
 const stops=Array.from(new Set(cuts)).sort((a,b)=>a-b)
 const same=(p,q)=>Math.hypot(...p.map((v,i)=>v-q[i]))<1e-7*R
 for(const sign of span===0&&Math.abs(peak)<=eps?[0]:[-1,1]){
  const valid=t=>peak>=span*(1-Math.cos(t))-eps&&at(t,sign)[2]>=lo&&at(t,sign)[2]<=hi
  for(let i=1;i<stops.length;i++){
   const l=stops[i-1],u=stops[i]
   if(!valid((l+u)/2))continue
   const n=Math.max(24,Math.ceil((u-l)*resolution*2))
   for(const side of [1,-1]){
    const path=Array.from({length:n+1},(_,j)=>at(side*(l+(u-l)*(.5-.5*Math.cos(Math.PI*j/n))),sign))
    for(let k=lines.length-1;k>=0;k--){
     const line=lines[k]
     if(same(line[0],line.at(-1)))continue
     if(same(path[0],line[0])||same(path.at(-1),line.at(-1)))line.reverse()
     if(same(path[0],line.at(-1)))path.unshift(...line.slice(0,-1))
     else if(same(path.at(-1),line[0]))path.push(...line.slice(1))
     else continue
     lines.splice(k,1)
    }
    if(same(path[0],path.at(-1)))path[path.length-1]=path[0]
    lines.push(path)
   }
  }
  for(const t of stops)if(valid(t))for(const p of [at(t,sign),at(-t,sign)])
   if(!points.some(q=>same(q,p)))points.push(p)
 }
 const isolated=points.filter(p=>!lines.some(line=>line.some(q=>same(q,p))))
 return isolated.length?{lines,points:isolated,dots:true}:{lines}
}
module.exports.cylinder=cylinder
module.exports.wall=wall
