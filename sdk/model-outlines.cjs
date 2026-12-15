const {args}=require('./lab-api.cjs')()
const sub=([x,y],[u,v])=>[x-u,y-v]
const area=ps=>ps.reduce((s,[x,y],i)=>{
 const [u,v]=ps[(i+1)%ps.length]
 return s+x*v-y*u
},0)/2

module.exports=function outlines(op,a,{get,number}){
 if(op==='artwork')return require('./local-artwork.cjs')(a.join(' '))
 if(!['contourPath','regionOf','place','stamp','inFrame','localFrame','tile'].includes(op))return
 function point(id){
  const ps=get(id).points
  if(ps?.length!==1||ps[0][2]!==0)throw TypeError('Expected one planar point '+id)
  return ps[0]
 }
 if(op==='contourPath'){
  if(a.length<2||a.length>65)throw RangeError('Use one start point and 1 to 64 segments')
  const start=point(a[0]),ps=[start]
  let tangent,closed=false
  for(const cmd of a.slice(1)){
   const m=/^(to|arc|cubic|smooth|close)\((.*)\)$/.exec(cmd)
   if(closed||!m)throw TypeError('Use to, arc, cubic or smooth before close()')
   const fields=m[2].trim()?args(m[2]):[],kind=m[1],p=ps.at(-1)
   if(fields.length!==({to:1,arc:2,cubic:3,smooth:3,close:0})[kind])throw TypeError('Check segment '+cmd)
   if(kind==='close'||kind==='to'){
    closed=kind==='close'
    const q=closed?start:point(fields[0])
    tangent=sub(q,p)
    ps.push(q)
   }else if(kind==='arc'){
    const [x,y]=point(fields[0]),theta=number(fields[1]),[u,v]=sub(p,[x,y])
    if(!theta||Math.abs(theta)>2*Math.PI+1e-10||!Math.hypot(u,v))throw RangeError('Use a positive radius and nonzero sweep up to one turn')
    const n=Math.ceil(Math.abs(theta)*32)
    for(let i=1;i<=n;i++){
     const angle=i*theta/n,c=Math.cos(angle),s=Math.sin(angle)
     ps.push([x+u*c-v*s,y+u*s+v*c,0])
    }
    const [X,Y]=ps.at(-1)
    tangent=[(y-Y)*theta,(X-x)*theta]
   }else{
    const [h,b,c]=fields,q=point(b),end=point(c)
    let control
    if(kind==='smooth'){
     const d=number(h),len=tangent?Math.hypot(...tangent):0
     if(!len||d<=0)throw RangeError('Smooth segment needs a nonzero previous tangent and positive length')
     control=[p[0]+d*tangent[0]/len,p[1]+d*tangent[1]/len,0]
    }else control=point(h)
    for(let i=1;i<=64;i++){
     const t=i/64,s=1-t
     ps.push(p.map((v,j)=>s**3*v+3*s*s*t*control[j]+3*s*t*t*q[j]+t**3*end[j]))
    }
    tangent=sub(end,q)
   }
  }
  return {flat:true,closed,lines:[ps]}
 }
 if(op==='regionOf'){
  if(!a.length)throw TypeError('Use an exterior and optional holes')
  const faces=a.map((name,i)=>{
   const path=get(name)
   if(!path.closed)throw TypeError('Expected a closed contour')
   const ps=path.lines[0].slice(0,-1),v=area(ps)
   if(!v)throw RangeError('A contour needs nonzero signed area')
   return (i===0)===(v>0)?ps:ps.reverse()
  })
  return {flat:true,faces}
 }
 if(op==='localFrame'){
  const [angle,scale=1]=a.slice(1).map(number)
  if(a.length<2||a.length>3||!(scale>0))throw TypeError('Use localFrame(origin,angle[,positiveScale])')
  return {local:{origin:point(a[0]),angle,scale}}
 }
 const shape=get(a[0])
 if(!shape.flat||!(shape.lines?.length||shape.faces?.length||shape.dots))throw TypeError('Expected planar artwork')
 if(op==='place'&&a.length!==5)throw TypeError('Use place(shape,origin,angle,sx,sy)')
 function positions(){
  if(op==='place')return [point(a[1])]
  if(op==='inFrame'){
   if(a.length!==2||!get(a[1]).local)throw TypeError('Use inFrame(shape,local frame)')
   return [get(a[1]).local.origin]
  }
  if(op!=='tile')return a.slice(1).map(point)
  if(a.length!==3)throw TypeError('Use tile(shape,point set,limit)')
  const set=get(a[1]),limit=number(a[2])
  const k=set.extent,n=k?(2*k+1)**2:set.points?.length
  if(!Number.isInteger(limit)||limit<1||limit>128||!n||n>limit)throw RangeError('Set exceeds declared tile limit of 1 to 128 instances')
  if(k&&set.basis){
   const [[x,y],[u,v]]=set.basis,ps=[]
   for(let i=-k;i<=k;i++)for(let j=-k;j<=k;j++)ps.push([i*x+j*u,i*y+j*v,0])
   return ps
  }
  if(!set.dots||set.points.some(p=>p[2]!==0))throw TypeError('Use a planar point set or lattice')
  return set.points
 }
 const origins=positions()
 const f=op==='inFrame'&&get(a[1]).local
 const [angle,sx,sy]=f?[f.angle,f.scale,f.scale]:op==='place'?a.slice(2).map(number):[0,1,1]
 if(!sx||!sy)throw RangeError('Use nonzero scales')
 const c=Math.cos(angle),s=Math.sin(angle)
 const rows=[...(shape.lines||[]),...(shape.faces||[]),shape.dots?shape.points:[]]
 if(!origins.length||origins.length>128||origins.length*rows.reduce((n,r)=>n+r.length,0)>50000)throw RangeError('Use 1 to 128 instances and at most 50000 vertices')
 const copy={flat:true,lines:[],faces:[],points:[],dots:!!shape.dots,arrow:shape.arrow}
 if(shape.artwork)copy.artwork=shape.artwork
 for(const [x,y] of origins){
  const move=([u,v])=>[x+c*sx*u-s*sy*v,y+s*sx*u+c*sy*v,0]
  for(const field of ['lines','faces'])for(const line of shape[field]||[])copy[field].push(line.map(move))
  if(f){
   if(shape.caption)copy.caption={...shape.caption,point:move(shape.caption.point)}
   for(const k of ['closed','value','unit','uncertainty','reading'])if(shape[k]!==undefined)copy[k]=shape[k]
  }
  if(shape.dots)copy.points.push(...shape.points.map(move))
 }
 return copy
}
