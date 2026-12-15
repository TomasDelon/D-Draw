const {expr}=require('./lab-api.cjs')('light')
module.exports=function(op,a,{number,get,resolution,mesh}){
 // Driver substitutions are rounded to 12 decimal places.
 const bounded=(x,lo,hi)=>{
  if(x<lo-5.1e-13||x>hi+5.1e-13)throw RangeError('Parameters outside patch')
  return Math.max(lo,Math.min(hi,x))
 }
 const count=n=>{if(a.length!==n)throw TypeError(op+' expects '+n+' arguments')}
 const finite=p=>{if(!p.every(Number.isFinite))throw RangeError('Undefined surface coordinate');return p}
 if(op==='explode'){
  count(2);const faces=mesh(get(a[0])),distance=number(a[1])
  return {faces:faces.map(face=>{const [p,q,r]=face,u=q.map((v,i)=>v-p[i]),v=r.map((v,i)=>v-p[i]),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],length=Math.hypot(...n);return face.map(p=>finite(p.map((x,i)=>x+(length?distance*n[i]/length:0))))})}
 }
 if(op==='patch'){
  if(![7,9].includes(a.length))throw TypeError('Use patch(x,y,z,u0,u1,v0,v1[,nu,nv])')
  const [nu=resolution,nv=resolution]=a.slice(7).map(number)
  if(![nu,nv].every(n=>Number.isInteger(n)&&n>=1&&n<=192)||nu*nv>8000)throw RangeError('Patch resolution must be 1–192 per axis and at most 8000 faces')
  const fs=a.slice(0,3).map(s=>expr(s,['u','v'])),[u0,u1,v0,v1]=a.slice(3).map(number)
  if(!(u1>u0&&v1>v0))throw RangeError('Expected increasing parameter ranges')
  const point=(u,v)=>finite(fs.map(f=>f(u,v))),faces=[]
  const rows=Array.from({length:nu+1},(_,i)=>Array.from({length:nv+1},(_,j)=>point(u0+(u1-u0)*i/nu,v0+(v1-v0)*j/nv)))
  for(let i=0;i<nu;i++)for(let j=0;j<nv;j++)faces.push([rows[i][j],rows[i+1][j],rows[i+1][j+1],rows[i][j+1]])
  return {faces,point,parameterBounds:[u0,u1,v0,v1]}
 }
 if(op==='frame'){
  count(4)
  const patch=get(a[0]),[rawU,rawV,size]=a.slice(1).map(number)
  if(!patch.point||!(size>0))throw TypeError('Use frame(patch,u,v,positiveLength)')
  const [a0,a1,b0,b1]=patch.parameterBounds
  const u=bounded(rawU,a0,a1),v=bounded(rawV,b0,b1)
  const h=(a1-a0)*1e-5,k=(b1-b0)*1e-5,p=patch.point(u,v)
  const unit=d=>{
   const n=Math.hypot(...d)
   if(!(n>1e-14))throw RangeError('Singular patch frame')
   return d.map(x=>x/n)
  }
  const along=(x,y)=>unit(x.map((c,i)=>c-y[i]))
  const cross=([a,b,c],[x,y,z])=>unit([b*z-c*y,c*x-a*z,a*y-b*x])
  const t=along(patch.point(Math.min(a1,u+h),v),patch.point(Math.max(a0,u-h),v))
  const n=cross(t,along(patch.point(u,Math.min(b1,v+k)),patch.point(u,Math.max(b0,v-k))))
  return {arrow:true,lines:[t,cross(n,t),n].map(axis=>[p,finite(p.map((x,i)=>x+size*axis[i]))])}
 }
 if(op==='uvPoint'){
  count(3);const P=get(a[0]),[u,v]=a.slice(1).map(number)
  if(!P.point||!P.parameterBounds)throw TypeError('Expected a parametric patch')
  const [u0,u1,v0,v1]=P.parameterBounds
  return {points:[P.point(bounded(u,u0,u1),bounded(v,v0,v1))],dots:true}
 }
 if(op==='levels'){
  if(a.length<2||a.length>17)throw TypeError('Use 1 to 16 horizontal levels')
  const levels=a.slice(1).map(number),lines=[]
  const faces=mesh(get(a[0]))
  if(levels.length*faces.length>100000)throw RangeError('Reduce level count or surface resolution')
  for(const z of levels){
   const cut=section(faces,0,0,1,z)
   for(const segment of cut.lines)lines.push(segment.map(([x,y])=>[x,y,0]))
  }
  return {flat:true,lines,levels}
 }
 if(op==='sectionMesh'){
  count(5);const faces=mesh(get(a[0])),[x,y,z,d]=a.slice(1).map(number),scale=Math.hypot(x,y,z)
  if(!scale)throw RangeError('Section plane needs a nonzero normal')
  return section(faces,x,y,z,d)
 }
 function section(faces,x,y,z,d){
  const scale=Math.hypot(x,y,z)
  const dist=p=>(x*p[0]+y*p[1]+z*p[2]-d)/scale,lines=[],seen=new Set(),eps=1e-9
  const key=p=>p.map(x=>Math.round(x/eps)).join(',')
  for(const face of faces){
   const hits=[],add=p=>{if(!hits.some(q=>Math.hypot(...p.map((x,i)=>x-q[i]))<eps))hits.push(p)}
   for(let i=0;i<face.length;i++){
    const p=face[i],q=face[(i+1)%face.length],s=dist(p),t=dist(q)
    if(Math.abs(s)<eps)add(p)
    if((s>eps&&t< -eps)||(s< -eps&&t>eps))add(p.map((x,j)=>x+s/(s-t)*(q[j]-x)))
   }
   if(hits.length===2){const k=[key(hits[0]),key(hits[1])].sort().join('|');if(!seen.has(k)){seen.add(k);lines.push(hits)}}
  }
  return {lines}
 }
 if(op==='principal'){
  count(3);const G=get(a[0]),[x,y]=a.slice(1).map(number)
  if(typeof G.f!=='function')throw TypeError('Expected a graph')
  if(x<G.lo||x>G.hi||y<G.lo||y>G.hi)throw RangeError('Point outside graph')
  const f=G.f,h=Math.max(1,G.hi-G.lo)*1e-4,z=f(x,y),xp=f(x+h,y),xm=f(x-h,y),yp=f(x,y+h),ym=f(x,y-h)
  const fx=(xp-xm)/(2*h),fy=(yp-ym)/(2*h),fxx=(xp-2*z+xm)/(h*h),fyy=(yp-2*z+ym)/(h*h),fxy=(f(x+h,y+h)-f(x+h,y-h)-f(x-h,y+h)+f(x-h,y-h))/(4*h*h)
  finite([z,fx,fy,fxx,fyy,fxy]);const w=1+fx*fx+fy*fy,H=((1+fy*fy)*fxx-2*fx*fy*fxy+(1+fx*fx)*fyy)/(2*w**1.5),K=(fxx*fyy-fxy*fxy)/(w*w),delta=Math.sqrt(Math.max(0,H*H-K))
  return {value:[H-delta,H+delta],points:[[x,y,z]],dots:true}
 }
 return undefined
}
