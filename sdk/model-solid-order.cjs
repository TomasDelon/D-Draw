'use strict'
// A vertical wall projects to an interval on the horizontal screen axis.
// Disjoint profile edges cannot exchange depth inside their common interval.
exports.prepare=function(data,objects,dynamic){
 if(data.views.length!==1||data.views[0].flat)return
 const {names}=data.views[0]
 if(!names.every(n=>data.styles[n].fill==='shaded'&&!dynamic.has(n)))return
 const solids=names.filter(n=>objects[n]?.extrusion)
 if(solids.length!==1)return
 const name=solids[0],{depth:h,contours}=objects[name].extrusion
 const walls=[],planes=[]
 for(const loop of contours){
  const [x,y]=loop[0]
  let area=0,parity=1
  for(const other of contours)if(other!==loop)other.forEach(([u,v],i)=>{
   const [p,q]=other[(i+1)%other.length]
   if((v>y)!==(q>y)&&x<u+(p-u)*(y-v)/(q-v))parity*=-1
  })
  loop.forEach(([u,v],i)=>{
   const [p,q]=loop[(i+1)%loop.length]
   area+=u*q-v*p
  })
  const sign=parity*Math.sign(area)
  loop.forEach(([u,v],i)=>{
   const [p,q]=loop[(i+1)%loop.length],k=sign/Math.hypot(p-u,q-v)
   const nx=(q-v)*k,ny=(u-p)*k
   walls.push([nx,ny])
   if(names.length>1)planes.push([nx,ny,0,nx*u+ny*v])
  })
 }
 // A convex prism gives an exact sequence of separating half-spaces.
 if(names.length>1){
  if(contours.length!==1||planes.length>32||
     planes.some(([u,v,,d])=>contours[0].some(([x,y])=>u*x+v*y>d+1e-10)))return
  planes.push([0,0,1,h],[0,0,-1,0])
 }
 data.solid={name,walls,planes,contours,depth:h}
}
exports.project=function solidOrder(ordinary){
 const cache=new WeakMap()
 // Join contiguous level quads only within the SVG coordinate precision.
 // Do this once in world space so the detail never changes during orbit.
 function strips(faces,scale){
  const result=[]
  let last,level
  for(const face of faces){
   const [a,b,c,d]=face
   if(face.length===4&&a[0]===d[0]&&b[0]===c[0]&&a[1]===b[1]&&c[1]===d[1]&&b[0]>a[0]&&d[1]>a[1]){
    const tol=Math.min(.002/scale,1e-4*Math.min(b[0]-a[0],d[1]-a[1]))
    if(last&&a[0]===last[1][0]&&a[1]===last[1][1]&&d[1]===last[2][1]&&
       face.every(p=>Math.abs(p[2]-level)<=tol)){
     last[1]=b;last[2]=c
     continue
    }
    level=a[2]
    if(face.every(p=>Math.abs(p[2]-level)<=tol)){
     last=face.slice();result.push(last);continue
    }
   }
   last=null;result.push(face)
  }
  return result
 }
 function partition(faces,planes,scale){
  if(cache.has(faces))return cache.get(faces)
  const groups=planes.map(()=>[])
  for(let poly of strips(faces,scale)){
   for(let i=0;i<planes.length&&poly.length>=3;i++){
    const [a,b,c,d]=planes[i]
    const dist=poly.map(([x,y,z])=>a*x+b*y+c*z-d)
    if(dist.every(t=>t<=1e-9))continue
    if(dist.every(t=>t>=-1e-9)){groups[i].push(poly);break}
    const out=[],inside=[]
    poly.forEach((p,j)=>{
     const k=(j+1)%poly.length,u=dist[j],v=dist[k]
     if(u>=-1e-9)out.push(p)
     if(u<=1e-9)inside.push(p)
     if(u*v<0&&Math.min(Math.abs(u),Math.abs(v))>1e-9){
      const cross=p.map((t,r)=>t+(poly[k][r]-t)*u/(u-v))
      inside.push(cross);out.push(cross)
     }
    })
    if(out.length>=3)groups[i].push(out)
    poly=inside
   }
  }
  cache.set(faces,groups)
  return groups
 }
 return function render(data,state,camera,phase,depth){
  const {name,walls,planes,contours}=data.solid
  const view=data.views[0],names=view.names.filter(n=>n!==name)
  const [a,b]=camera,c=Math.cos(a),s=Math.sin(a),C=Math.cos(b),S=Math.sin(b)
  const sorted=[],visible=[]
  const {center,scale,cx}=view
  const top=S>=0?data.solid.depth:0,base=data.solid.depth-top
  const light=data.light||[-.36,-.48,.8]
  const rgb=data.styles[name].color.slice(1).match(/../g).map(v=>parseInt(v,16))
  function point(x,y,z){
   x-=center[0];y-=center[1]
   return +(cx+scale*(c*y-s*x)).toFixed(2)+' '+(+(190+scale*(S*(c*x+s*y)-C*(z-center[2]))).toFixed(2))
  }
  function draw(d,dot){
   const level=Math.min(15,Math.round(15*Math.abs(dot)))
   const fill='#'+rgb.map(ch=>Math.min(255,Math.round(ch*(.4+.044*level))).toString(16).padStart(2,'0')).join('')
   return {tag:'path',attrs:{'data-object':name,'data-shade':level,d,fill,'fill-rule':'evenodd',stroke:fill,'stroke-width':.85}}
  }
  let index=0
  for(const loop of contours)loop.forEach(([x,y],j)=>{
   const [nx,ny]=walls[index++]
   if((nx*c+ny*s)*C<=1e-12)return
   const [p,q]=loop[(j+1)%loop.length]
   const l=c*y-s*x,r=c*q-s*p,z=c*x+s*y
   const d='M'+[point(x,y,base),point(p,q,base),point(p,q,top),point(x,y,top)].join('L')+'Z'
   const dot=light[0]*(c*ny-s*nx)+(light[1]*S+light[2]*C)*(nx*c+ny*s)
   visible.push({shape:draw(d,dot),lo:Math.min(l,r),hi:Math.max(l,r),
    at:t=>z+(t-l)*(c*p+s*q-z)/(r-l),after:[],count:0})
  })
  for(let i=0;i<visible.length;i++)for(let j=0;j<i;j++){
   const u=visible[i],v=visible[j],lo=Math.max(u.lo,v.lo),hi=Math.min(u.hi,v.hi)
   if(hi-lo<=1e-12)continue
   const mid=(hi+lo)/2
   const [far,near]=u.at(mid)<v.at(mid)?[u,v]:[v,u]
   far.after.push(near);near.count++
  }
  const queue=visible.filter(w=>!w.count)
  for(const wall of queue){
   sorted.push(wall.shape)
   for(const next of wall.after)if(!--next.count)queue.push(next)
  }
  const cap=contours.map(loop=>'M'+loop.map(([x,y])=>point(x,y,top)).join('L')+'Z').join('')
  sorted.push(draw(cap,S*light[2]-C*light[1]))
  if(!names.length)return sorted
  const layers=names.map(n=>partition(state[n].faces,planes,scale))
  const other={...data,views:[{...view,names}]}
  const back=[],front=[]
  planes.forEach(([u,v,w],i)=>{
   if(!layers.some(g=>g[i].length))return
   const group=Object.fromEntries(names.map((n,k)=>[n,{...state[n],faces:layers[k][i]}]))
   const paint=ordinary(other,group,camera,phase,depth)
   if((c*u+s*v)*C+w*S>1e-12)front.unshift(paint)
   else back.push(paint)
  })
  return [...back.flat(),...sorted,...front.flat()]
 }
}
