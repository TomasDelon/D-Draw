'use strict'
const pt=(x,y)=>{
 if(!Number.isFinite(x)||!Number.isFinite(y))throw RangeError('Optical geometry exceeds numeric range')
 return [x,y,0]
}
const paths=(lines,extra)=>({flat:true,lines,...extra})
module.exports=function light(op,a,{number,get}){
 const count=n=>{if(a.length!==n)throw TypeError(op+' expects '+n+' arguments')}
 if(op==='refraction'){
  if(a.length<4||a.length%2||a.length>34)throw TypeError('Supply degrees, index and 1 to 16 width, index pairs')
  const [degrees,n,...pairs]=a.map(number)
  if(Math.abs(degrees)>=90||n<=0||pairs.some(x=>x<=0))throw RangeError('Use positive indices and widths with angle between -90 and 90 degrees')
  const edges=[],indices=[n],events=[],ray=[pt(0,0)]
  let x=0
  for(let i=0;i<pairs.length;i+=2){x+=pairs[i];edges.push(x);indices.push(pairs[i+1])}
  let angle=degrees*Math.PI/180,medium=0,direction=1
  const tangential=n*Math.sin(angle)
  // Tangential optical momentum is invariant through parallel interfaces.
  // After total reflection every earlier transmitted boundary is traversable.
  for(let step=0;step<=2*edges.length;step++){
   const k=direction>0?medium:medium-1
   const [px,py]=ray.at(-1),edge=edges[k]
   if(edge===undefined){
    const distance=pairs[0]
    ray.push(pt(px+direction*distance,py+distance*Math.tan(angle)))
    break
   }
   const y=py+Math.abs(edge-px)*Math.tan(angle)
   ray.push(pt(edge,y))
   const from=indices[medium],to=indices[medium+direction],ratio=tangential/to
   const incident=angle
   if(Math.abs(ratio)>1+1e-12){
    direction=-direction
    events.push({kind:'reflection',incident,outgoing:angle,from,to})
   }else if(Math.abs(ratio)>=1-1e-12){
    events.push({kind:'critical',incident,outgoing:Math.sign(ratio)*Math.PI/2,from,to})
    ray.push(pt(edge,y+Math.sign(ratio)*pairs[0]))
    break
   }else{
    angle=Math.asin(ratio)
    events.push({kind:'transmission',incident,outgoing:angle,from,to})
    medium+=direction
   }
  }
  return paths([ray],{events,edges})
 }
 if(op==='interfaces'){
  count(1)
  const R=get(a[0])
  if(!R.events||!R.edges)throw TypeError('Expected a refracted path')
  const y=R.lines[0].map(p=>p[1]),margin=.25*R.edges.at(-1)
  return paths(R.edges.map(x=>[pt(x,Math.min(...y)-margin),pt(x,Math.max(...y)+margin)]))
 }
 if(op==='thinLens'){
  count(4)
  const [f,d,h,extent]=a.map(number)
  if(!f||d<=0||!h||extent<=0)throw RangeError('Use nonzero focal length and height, positive distance and extent')
  const origin=pt(-d,h),imageX=d===f?null:f*d/(d-f)
  const image=imageX===null?null:pt(imageX,-h*imageX/d)
  const status=image===null?'infinity':imageX<0?'virtual':'real'
  const lines=[[origin,pt(0,h),pt(extent,h*(1-extent/f))],[origin,pt(0,0),pt(extent,-extent*h/d)]]
  return paths(lines,{status,image,f,d,h,extent})
 }
 if(['bench','virtualRays','imageArrow'].includes(op)){
  count(1)
  const {status,image,f,d,h,extent,lines}=get(a[0])
  if(!f||!d||!extent)throw TypeError('Expected a thin lens')
  if(op==='virtualRays')return paths(status==='virtual'?lines.map(l=>[l[1],image]):[])
  if(op==='imageArrow')return paths(image?[[pt(image[0],0),image]]:[],{arrow:true})
  const m=Math.max(Math.abs(f),d,Math.abs(image?.[0]||0),extent)
  return paths([[pt(-m,0),pt(m,0)],[pt(0,-1.3*h),pt(0,1.3*h)],[pt(-d,0),pt(-d,h)]],
   {points:[pt(-f,0),pt(f,0)],dots:true})
 }
 if(op==='fringes'){
  count(5)
  const [lambda,width,gap,distance,extent]=a.map(number)
  if(!(lambda>0&&width>0&&gap>=width&&distance>0&&extent>0))throw RangeError('Use positive lengths and center separation at least the slit width')
  const spacing=lambda*distance/gap,firstNull=lambda*distance/width
  if(!Number.isFinite(firstNull)||extent/spacing>64)throw RangeError('Reduce extent or increase fringe spacing')
  return paths([Array.from({length:513},(_,i)=>{
   const x=extent*(i-256)/256,u=Math.PI*x/firstNull
   return pt(x,((u?Math.sin(u)/u:1)*Math.cos(Math.PI*x/spacing))**2)
  })],{spacing,firstNull})
 }
 if(op==='sky'){
  count(3)
  const B=get(a[0]),[i,node]=a.slice(1).map(number)
  if(!B.period||B.time===undefined||B.points?.length!==2)throw TypeError('Expected a two-body orbit')
  const c=Math.cos(node),s=Math.sin(node),tilt=Math.cos(i)
  const project=([x,y])=>pt(c*x-s*y*tilt,s*x+c*y*tilt)
  return paths(B.lines.map(l=>l.map(project)),{points:B.points.map(project),dots:true,
   time:B.time,depth:B.points.map(([,y])=>y*Math.sin(i))})
 }
 if(op==='transit'){
  count(3)
  const S=get(a[0]),[r,q]=a.slice(1).map(number)
  if(S.depth?.length!==2||!(r>0&&q>0))throw TypeError('Expected a sky projection and positive radii')
  const [[u,v],[x,y]]=S.points,d=Math.hypot(x-u,y-v),front=S.depth[1]>S.depth[0]
  let blocked=0
  if(front&&d<r+q){
   if(d<=Math.abs(r-q))blocked=Math.min(r,q)**2*Math.PI
   else{
    // Each segment contributes its sector less its signed triangle.
    function segment(a,b){
     const angle=Math.acos(Math.max(-1,Math.min(1,(d*d+a*a-b*b)/(2*d*a))))
     return a*a*(angle-Math.sin(angle)*Math.cos(angle))
    }
    blocked=segment(r,q)+segment(q,r)
   }
  }
  const flux=Math.max(0,Math.min(1,1-blocked/(Math.PI*r*r)))
  if(!Number.isFinite(flux))throw RangeError('Rescale transit geometry')
  const rim=(a,b,radius)=>Array.from({length:97},(_,i)=>pt(a+radius*Math.cos(i*Math.PI/48),b+radius*Math.sin(i*Math.PI/48)))
  return paths([rim(0,0,r),rim(x-u,y-v,q)],{separation:d,front,flux,time:S.time})
 }
 if(op==='brightness'){
  count(1)
  const T=get(a[0])
  if(T.front===undefined||T.flux===undefined)throw TypeError('Expected a transit')
  return {flat:true,reading:true,dots:true,points:[pt(T.time,T.flux)]}
 }
}
