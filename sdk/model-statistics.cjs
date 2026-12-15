const algebra=require('./model-algebra.cjs')
const processModel=require('./model-process.cjs')
const sum=a=>a.reduce((x,y)=>x+y,0)
const pt=(x,y)=>[x,y,0]

function scatter(op,p){
 if(!p?.flat||!p.points||p.points.length<2||p.points.length>4096)throw TypeError('Expected planar observations')
 const n=p.points.length, xs=p.points.map(q=>q[0])
 const x=sum(xs)/n,y=sum(p.points.map(q=>q[1]))/n
 const a=sum(xs.map(u=>(u-x)**2))/(n-1),b=sum(p.points.map(([u,v])=>(u-x)*(v-y)))/(n-1)
 const d=sum(p.points.map(q=>(q[1]-y)**2))/(n-1)
 if(!Number.isFinite(a+d+Math.abs(b)))throw RangeError('Rescale observations')
 if(op==='leastSquares'){
  if(!a)throw RangeError('Expected positive horizontal variance')
  const slope=b/a,intercept=y-slope*x
  const fitted=u=>pt(u,y+slope*(u-x))
  const segments=p.points.map(q=>[q,fitted(q[0])])
  const lines=[[fitted(Math.min(...xs)),fitted(Math.max(...xs))],...segments]
  return {flat:true,lines,slope,intercept,residuals:segments.map(([s,t])=>s[1]-t[1])}
 }
 const theta=Math.atan2(2*b,a-d)/2,gap=Math.hypot(a-d,2*b)
 const variances=[(a+d+gap)/2,Math.max(0,(a+d-gap)/2)]
 const lines=variances.map((v,i)=>{
  const t=theta+i*Math.PI/2
  return [-Math.sqrt(v),Math.sqrt(v)].map(r=>pt(x+r*Math.cos(t),y+r*Math.sin(t)))
 })
 return {flat:true,lines,variances,matrix:[[a,b],[b,d]],mean:[x,y]}
}

module.exports=function statistics(op,a,{number,get}){
 const count=n=>{if(a.length!==n)throw TypeError(op+' expects '+n+' arguments')}
 const integer=(s,max,min=1)=>{
  const n=number(s)
  if(!Number.isInteger(n)||n<min||n>max)throw RangeError('Expected integer between '+min+' and '+max)
  return n
 }
 if(op==='neighbors'||op==='cluster'){
  const cloud=get(a[0])
  if(!cloud.flat||!cloud.points?.length||cloud.points.length>4096)throw TypeError('Expected planar observations')
  const single=name=>{
   const p=get(name)
   if(!p.flat||p.points?.length!==1)throw TypeError('Expected one planar point')
   return p.points[0]
  }
  const distance=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1])
  if(op==='neighbors'){
   count(3)
   const q=single(a[1]),k=integer(a[2],cloud.points.length)
   const points=cloud.points.slice().sort((p,r)=>distance(p,q)-distance(r,q)).slice(0,k)
   const radius=distance(points[k-1],q)
   return {flat:true,dots:true,points,radius,lines:[Array.from({length:129},(_,i)=>pt(q[0]+radius*Math.cos(i*Math.PI/64),q[1]+radius*Math.sin(i*Math.PI/64)))]}
  }
  if(a.length<5||a.length>19)throw TypeError('Use cluster(data,iterations,index,center1,center2,...)')
  let centers=a.slice(3).map(single)
  const iterations=integer(a[1],32,0),index=integer(a[2],centers.length-1,0)
  if(centers.length*cloud.points.length*(iterations+1)>131072)throw RangeError('Reduce the cluster iteration budget')
  for(let i=0;i<=iterations;i++){
   const groups=centers.map(()=>[])
   for(const p of cloud.points){
    let best=0
    for(let j=1;j<centers.length;j++)if(distance(p,centers[j])<distance(p,centers[best]))best=j
    groups[best].push(p)
   }
   if(i===iterations){
    const members=groups[index],center=centers[index]
    return {flat:true,points:[center],dots:true,members,lines:members.map(p=>[center,p])}
   }
   centers=groups.map((g,j)=>g.length?pt(sum(g.map(p=>p[0]))/g.length,sum(g.map(p=>p[1]))/g.length):centers[j])
  }
 }

 if(op==='law')return law(a.map(number))
 if(['cdf','probability','quantile'].includes(op)){
  count({cdf:1,probability:3,quantile:2}[op])
  return distribution(op,get(a[0]),a.slice(1).map(number))
 }
 if(['confidence','prediction','credible'].includes(op)){
  const n=op==='credible'?6:4
  if(a.length!==n+1)count(n)
  return normalInterval(op,a.map(number))
 }
 if(op==='leastSquares'||op==='covariance'){
  count(1)
  return scatter(op,get(a[0]))
 }
 if(op==='counts'){
  const counts=a.map(s=>integer(s,1e9,0)),total=sum(counts)
  if(!total)throw RangeError('Expected positive total count')
  const law=algebra('mass',counts.map(x=>x/total),{number:Number})
  return {...law,counts,total}
 }
 if(op==='sampleMeans'){
  count(4)
  const p=get(a[0]).mass,size=integer(a[1],64),total=integer(a[2],4096)
  if(!p||p.length<2||p.length>64)throw TypeError('Expected a finite mass')
  let state=integer(a[3],0xffffffff,0),t=0
  const cdf=p.map(x=>t+=x),counts=Array(size*(p.length-1)+1).fill(0)
  cdf[cdf.length-1]=1
  let mean=0
  for(let i=0;i<total;i++){
   let k=0
   for(let j=0;j<size;j++){
    state=(Math.imul(state,1664525)+1013904223)>>>0
    k+=cdf.findIndex(x=>state/4294967296<x)
   }
   counts[k]++
   mean+=k
  }
  const lines=[]
  counts.forEach((v,i)=>{if(v)lines.push([pt(i/size,0),pt(i/size,v/total)])})
  return {flat:true,lines,mean:mean/(size*total),counts,total}
 }
 if(op==='walks'){
  count(4)
  const seed=integer(a[0],0xffffffff,0),n=integer(a[1],1024),size=integer(a[2],32),stop=integer(a[3],1024)
  const seeds=Array.from({length:size},(_,i)=>(seed+Math.imul(i,0x9e3779b9))>>>0)
  const lines=seeds.map(s=>{
   const line=processModel('walk',[s,n],{number:Number}).lines[0]
   const j=line.findIndex(p=>Math.abs(p[1])>=stop)
   return j<0?line:line.slice(0,j+1)
  })
  return {flat:true,lines,seeds}
 }
}

function law([lo,hi,...pairs]){
 if(!(hi>lo)||!Number.isFinite(hi-lo)||pairs.length%2||pairs.length>128)
  throw RangeError('Use increasing bounds and at most 64 location,mass pairs')
 const atoms=[]
 for(let i=0;i<pairs.length;i+=2){
  const x=pairs[i],p=pairs[i+1]
  if(x<=lo||x>=hi||p<=0||atoms.some(([v])=>v===x))throw RangeError('Use distinct interior atoms with positive mass')
  atoms.push([x,p])
 }
 atoms.sort(([x],[y])=>x-y)
 const total=sum(atoms.map(a=>a[1]))
 if(total>1)throw RangeError('Total mass exceeds one')
 const density=(1-total)/(hi-lo)
 if(!Number.isFinite(density))throw RangeError('Rescale the support')
 const lines=density?[[pt(lo,density),pt(hi,density)]]:[]
 const points=atoms.map(([x,p])=>pt(x,p))
 for(const q of points)lines.push([pt(q[0],0),q])
 return {flat:true,atoms,density,lo,hi,lines,points,dots:true}
}

function distribution(op,L,args){
 if(!L.atoms)throw TypeError('Expected a law')
 const {lo,hi,atoms,density}=L
 if(op==='probability'){
  const [a,b]=args
  if(a<lo||b>hi||b<=a)throw RangeError('Choose an increasing interval on the support')
  const included=atoms.filter(([x])=>a<x&&x<=b),atomic=sum(included.map(q=>q[1]))
  const faces=density?[[pt(a,0),pt(b,0),pt(b,density),pt(a,density)]]:[]
  return {flat:true,faces,lines:included.map(([x,p])=>[pt(x,0),pt(x,p)]),value:atomic+density*(b-a),atomic}
 }
 const [p]=args
 if(op==='quantile'&&(p<=0||p>1))throw RangeError('Choose probability in (0,1]')
 const mark=x=>({flat:true,points:[pt(x,p)],dots:true,lines:[]})
 let start=lo,level=0
 const lines=[],points=[],endpoints=[]
 for(const [x,w] of atoms){
  const left=level+density*(x-start)
  if(op==='quantile'){
   if(p<=left&&density)return mark(start+(p-level)/density)
   if(p<=left+w)return mark(x)
  }
  lines.push([pt(start,level),pt(x,left)])
  points.push(pt(x,left),pt(x,left+w))
  endpoints.push(false,true)
  start=x
  level=left+w
 }
 if(op==='quantile')return mark(density?Math.min(hi,start+(p-level)/density):start)
 lines.push([pt(start,level),pt(hi,1)])
 return {flat:true,lines,points,endpoints,dots:true}
}

function normalInterval(kind,args){
 const [mean,sigma,n,z,prior,tau]=args,row=args[kind==='credible'?6:4]??0
 if(!(sigma>0&&z>0&&Number.isSafeInteger(n)&&n>0)||kind==='credible'&&!(tau>0))
  throw RangeError('Use positive deviations, positive z and positive integer sample size')
 let center=mean,scale=sigma/Math.sqrt(n)
 if(kind==='prediction')scale=Math.hypot(sigma,scale)
 if(kind==='credible'){
  const norm=Math.hypot(scale,tau)
  center=mean+(prior-mean)*(scale/norm)**2
  scale*=tau/norm
 }
 const lower=center-z*scale,upper=center+z*scale
 if(!Number.isFinite(upper-lower)||!(upper>lower))throw RangeError('Rescale interval data')
 return {flat:true,kind,center,lower,upper,lines:[[pt(lower,row),pt(upper,row)]],dots:true,points:[pt(center,row)]}
}
