// Orthographic visibility on a triangulated mesh. Each triangle clips an edge
// against three half-planes and one linear depth inequality.
module.exports=function depth(meshes,project){
 const bins=new Map(),edges=new Map()
 const cross=(a,b,p)=>(b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0])
 function cells(points,visit){
  const x=points.map(p=>Math.floor(p[0]/24)),y=points.map(p=>Math.floor(p[1]/24))
  for(let i=Math.min(...x);i<=Math.max(...x);i++)for(let j=Math.min(...y);j<=Math.max(...y);j++)visit(i*64+j)
 }
 for(const [name,faces] of meshes){
  const list=new Map()
  edges.set(name,list)
  for(const face of faces){
   const ps=face.map(point=>project(point).map(v=>+v.toFixed(8)))
   for(let i=0;i<ps.length;i++){
    const p=ps[i],q=ps[(i+1)%ps.length]
    if(!list.has(q+'|'+p))list.set(p+'|'+q,[p,q])
   }
   for(let i=2;i<ps.length;i++){
    const a=ps[0],b=ps[i-1],c=ps[i],area=cross(a,b,c)
    if(Math.abs(area)<1e-8)continue
    const tri={a,b,c,area,max:Math.max(a[2],b[2],c[2])}
    cells([a,b,c],key=>{
     if(!bins.has(key))bins.set(key,[])
     bins.get(key).push(tri)
    })
   }
  }
 }
 function occlusion({a,b,c,area},p,q){
  let lo=0,hi=1
  function bound(x,y){
   if(x<0&&y<0)return false
   if(x<0)lo=Math.max(lo,x/(x-y))
   if(y<0)hi=Math.min(hi,x/(x-y))
   return hi-lo>1e-8
  }
  const u=cross(b,c,p)/area,U=cross(b,c,q)/area
  if(!bound(u+1e-9,U+1e-9))return
  const v=cross(c,a,p)/area,V=cross(c,a,q)/area
  if(!bound(v+1e-9,V+1e-9)||!bound(1-u-v+1e-9,1-U-V+1e-9))return
  const delta=(x,y,r)=>x*a[2]+y*b[2]+(1-x-y)*c[2]-r[2]-1e-6
  if(bound(delta(u,v,p),delta(U,V,q)))return [lo,hi]
 }
 let probes=0
 return name=>{
  const paths={front:'',rear:''}
  for(const [p,q] of edges.get(name).values()){
   const intervals=[],seen=new Set(),min=Math.min(p[2],q[2])
   cells([p,q],key=>{
    for(const tri of bins.get(key)||[]){
     if(tri.max<=min||seen.has(tri))continue
     if(++probes>4000000)throw RangeError('Reduce hidden mesh resolution')
     seen.add(tri)
     const pair=occlusion(tri,p,q)
     if(pair)intervals.push(pair)
    }
   })
   const point=t=>[0,1].map(i=>+(p[i]+t*(q[i]-p[i])).toFixed(2)).join(' ')
   function draw(key,l,r){
    if(r-l>1e-7&&point(l)!==point(r))paths[key]+='M'+point(l)+'L'+point(r)
   }
   let end=0
   for(const [l,r] of intervals.sort((a,b)=>a[0]-b[0])){
    draw('front',end,l)
    draw('rear',Math.max(l,end),r)
    end=Math.max(end,r)
   }
   draw('front',end,1)
  }
  return paths
 }
}
