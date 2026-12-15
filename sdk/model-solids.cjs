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
 if(gap<=eps)return {points:[p],dots:true,type:'point',contact:'tangent'}
 const r=Math.sqrt(gap*(radius+Math.abs(distance))),m=Math.max(96,8*resolution)
 const ring=Array.from({length:m},(_,i)=>{
  const a=2*Math.PI*i/m
  return add(add(p,u,r*Math.cos(a)),v,r*Math.sin(a))
 })
 return {lines:[[...ring,ring[0]]],type:'circle',center:p,radius:r,basis:[u,v]}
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

const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0)
const sub=(a,b)=>add(a,b,-1)
function single(obj){
 if(obj.points?.length!==1)throw TypeError('Expected a single point')
 return obj.points[0]
}
function straight(p,u,extent){
 if(!(extent>0))throw RangeError('Line half-length must be positive')
 return {line:{p,u},lines:[[add(p,u,-extent),add(p,u,extent)]]}
}
module.exports.line=(a,get,number)=>{
 if(![2,3].includes(a.length))throw TypeError('Use line(A,B[,halfLength])')
 const A=single(get(a[0])),B=single(get(a[1])),d=sub(B,A),length=Math.hypot(...d)
 if(!length)throw RangeError('Line needs distinct points')
 return straight(add(A,d,.5),unit(d),a.length===3?number(a[2]):Math.max(2.3,length*.75))
}
function locatedPlane(p,n,extent){
 const o=plane([...n,dot(n,p),extent])
 const offset=sub(p,o.points[0])
 o.faces=o.faces.map(face=>face.map(q=>add(q,offset)))
 o.points=[p]
 o.dots=false
 return o
}
module.exports.fromPoints=(a,get,number)=>{
 if(!/^[A-Z]\w*$/.test(a[0]))return plane(a.map(number))
 if(![3,4].includes(a.length))throw TypeError('Use plane(A,B,C[,halfWidth])')
 const pts=a.slice(0,3).map(k=>single(get(k))),[A,B,C]=pts
 const n=cross(sub(B,A),sub(C,A))
 if(!Math.hypot(...n))throw RangeError('Plane requires three noncollinear points')
 const p=add(add(A,sub(B,A),1/3),sub(C,A),1/3)
 return locatedPlane(p,unit(n),a.length===4?number(a[3]):Math.max(2.3,...pts.map(q=>Math.hypot(...sub(q,p))*1.1)))
}
const point=p=>({points:[p],dots:true,type:'point'})
module.exports.projection=(source,target)=>{
 const q=single(source),{plane,line}=target
 if(plane)return point(add(q,plane.n,plane.d-dot(q,plane.n)))
 if(line)return point(add(line.p,line.u,dot(sub(q,line.p),line.u)))
 throw TypeError('Expected a line or plane')
}
module.exports.reflect=(source,target)=>{
 const foot=single(module.exports.projection(source,target))
 return point(add(foot,sub(foot,single(source))))
}
module.exports.tangent=({center,radius},P)=>{
 const p=single(P),v=sub(p,center)
 if(Math.abs(Math.hypot(...v)-radius)>1e-9*radius)throw RangeError('Point must be on the sphere')
 return locatedPlane(p,unit(v),radius*.85)
}
const empty=()=>({lines:[],type:'empty'})
function linePlane(L,{n,d}){
 const {p,u}=L.line,k=dot(u,n),offset=d-dot(p,n)
 if(Math.abs(k)<1e-14)return Math.abs(offset)<=64*Number.EPSILON*Math.max(Math.abs(d),Math.hypot(...p))?{...L,type:'line'}:empty()
 return point(add(p,u,offset/k))
}
module.exports.intersection=(A,B,resolution)=>{
 if(B.line&&!A.line)[A,B]=[B,A]
 if(A.line&&B.plane)return linePlane(A,B.plane)
 if(A.line&&B.ball)return lineBall(A.line,B.ball)
 if(A.plane&&B.plane)return planePlane(A.plane,B.plane)
 if(A.ball&&B.ball)return ballBall(A.ball,B.ball,resolution)
 if((A.cylinder&&B.plane)||(B.cylinder&&A.plane))return cylinderPlane(A.cylinder||B.cylinder,A.plane||B.plane,resolution)
}
function lineBall({p,u},{center,radius}){
 const foot=add(p,u,dot(sub(center,p),u))
 const h=Math.hypot(...sub(foot,center)),gap=radius-h,eps=64*Number.EPSILON*radius
 if(gap < -eps)return empty()
 if(gap<=eps)return {...point(foot),contact:'tangent'}
 const t=Math.sqrt(gap*(radius+h))
 return {points:[add(foot,u,-t),add(foot,u,t)],dots:true,type:'pair'}
}
function planePlane(A,B){
 const axis=cross(A.n,B.n),length=Math.hypot(...axis)
 if(length<1e-14){
  const gap=A.d-Math.sign(dot(A.n,B.n))*B.d
  return Math.abs(gap)<=64*Number.EPSILON*Math.max(Math.abs(A.d),Math.abs(B.d))?{lines:[],type:'coincident'}:empty()
 }
 const u=unit(axis)
 const origin=add(cross(B.n,u).map(x=>x*A.d/length),cross(u,A.n),B.d/length)
 return {...straight(origin,u,2.3),type:'line'}
}
function ballBall(A,B,resolution){
 const delta=sub(B.center,A.center),distance=Math.hypot(...delta)
 if(!distance)return A.radius===B.radius?{type:'coincident',lines:[]}:empty()
 const n=unit(delta),[u,v]=frame(n)
 const offset=(distance+(A.radius-B.radius)*(A.radius+B.radius)/distance)/2
 return section(A,{n,u,v,d:dot(n,A.center)+offset},resolution)
}
// On the lateral wall, after a rotation about z, the plane equation is
// R cos(t) + c z = k. Invert the height limits before sampling the arcs.
function cylinderPlane({x,y,r,lo,hi},{n:[a,b,c],d},resolution){
 const R=r*Math.hypot(a,b),k=d-a*x-b*y,phi=Math.atan2(b,a)
 const xy=t=>[x+r*Math.cos(phi+t),y+r*Math.sin(phi+t)]
 const tau=2*Math.PI,m=Math.max(96,8*resolution)
 const arc=(start,end,at)=>{
  const steps=Math.max(2,Math.ceil(m*(end-start)/tau))
  return Array.from({length:steps+1},(_,i)=>at(start+i*(end-start)/steps))
 }
 if(!R){
  const z=k/c
  if(z<lo||z>hi)return empty()
  const ring=arc(0,tau,t=>[...xy(t),z])
  ring[m]=ring[0]
  return {type:'circle',basis:[[1,0,0],[0,1,0]],lines:[ring],center:[x,y,z],radius:r}
 }
 const q=(k-c*lo)/R,s=(k-c*hi)/R
 const lower=Math.min(q,s),upper=Math.max(q,s)
 if(lower>1+1e-13||upper< -1-1e-13)return empty()
 const angle=v=>Math.acos(Math.abs(v)>=1-1e-14?Math.sign(v):v)
 const l=angle(upper),h=angle(lower)
 if(!c){
  const lines=(l===0||l===Math.PI?[l]:[l,-l]).map(t=>[lo,hi].map(z=>[...xy(t),z]))
  return {lines,type:'generators'}
 }
 // Near vertical, solving for height amplifies tiny angular errors.
 if(lower> -1&&upper<1&&upper-lower<1e-5){
  const lines=[1,-1].map(side=>Array.from({length:17},(_,i)=>{
   const z=i===16?hi:lo+(hi-lo)*i/16
   return [...xy(side*Math.acos(Math.max(-1,Math.min(1,(k-c*z)/R)))),z]
  }))
  return {lines,type:'arcs'}
 }
 const at=t=>[...xy(t),Math.min(hi,Math.max(lo,(k-R*Math.cos(t))/c))]
 if(l===h)return point(at(l))
 if(!l&&h===Math.PI){
  const ring=arc(0,tau,at)
  ring[m]=ring[0]
  return {lines:[ring],type:'ellipse'}
 }
 const lines=!l?[arc(-h,h,at)]:h===Math.PI?[arc(l,tau-l,at)]:[arc(l,h,at),arc(-h,-l,at)]
 return {lines,type:'arcs'}
}

// A section has an oriented basis, independent of how finely it is drawn.
module.exports.member=(obj,name,t)=>{
 if(obj.domain&&obj.expression)return require('./model-functions.cjs')('at',[name,t],{get:()=>obj,number:Number})
 if(obj.line)return {...point(add(obj.line.p,obj.line.u,t)),parent:name}
 if(obj.type==='empty')return {points:[],dots:true,parent:name}
 if(obj.type==='point')return {...point(single(obj)),parent:name}
 if(obj.type!=='circle')throw TypeError('Expected a circle, line or plot')
 const [u,v]=obj.basis
 const p=add(add(obj.center,u,obj.radius*Math.cos(t)),v,obj.radius*Math.sin(t))
 return {...point(p),parent:name,direction:add(u.map(x=>-x*Math.sin(t)),v,Math.cos(t)),flat:obj.flat}
}
module.exports.circleTangent=(C,P,name)=>{
 if(P.parent!==name)throw TypeError('Use a point on the same circle')
 if(C.type!=='circle')return {lines:[]}
 return {...straight(single(P),P.direction,C.radius*.85),flat:C.flat}
}
