// Orthographic visibility on a triangulated mesh. Mesh connectivity survives
// rotation. Depth, projected positions and visibility are camera-dependent.
module.exports=function depth(meshes,project){
 const cache=depth.cache??=new WeakMap()
 const bins=[],edges=new Map(),fills=new Map()
 const cross=(a,b,p)=>(b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0])
 const cell=v=>Math.floor(v/24)
 function index(faces){
  const vertices=[],ids=new Map()
  const polygons=faces.map(face=>face.map(p=>{
   const key=p.join(',')
   if(!ids.has(key)){ids.set(key,vertices.length);vertices.push(p)}
   return ids.get(key)
  }))
  const mesh={vertices,polygons}
  cache.set(faces,mesh)
  return mesh
 }
 for(const [name,faces] of meshes){
  const {vertices,polygons}=cache.get(faces)||index(faces)
  const list=new Map(),canonical=new Map(),stride=vertices.length
  edges.set(name,list)
  // The surface winding and fill use full precision. Visibility uses the
  // canonical eight-decimal seam vertices of the portable depth renderer.
  const projected=vertices.map(project)
  const points=projected.map((raw,i)=>{
   const p=raw.slice()
   raw.xy=+raw[0].toFixed(2)+' '+(+raw[1].toFixed(2))
   for(let j=0;j<3;j++)p[j]=+p[j].toFixed(8)
   // Near-identical seam vertices can coincide after projection rounding.
   const key=p.join(',')
   if(canonical.has(key))return canonical.get(key)
   canonical.set(key,p)
   p.id=i
   p.xy=+p[0].toFixed(2)+' '+(+p[1].toFixed(2))
   return p
  })
  let d=''
  for(const polygon of polygons){
   let area2=0
   for(let j=0;j<polygon.length;j++){
    const p=projected[polygon[j]],q=projected[polygon[(j+1)%polygon.length]]
    area2=area2+p[0]*q[1]-p[1]*q[0]
   }
   for(let j=0;j<polygon.length;j++)
    d+=(j?'L':'M')+projected[polygon[area2<0?polygon.length-1-j:j]].xy
   d+='Z'
   const ps=polygon.map(id=>points[id])
   for(let i=0;i<ps.length;i++){
    const p=ps[i],q=ps[(i+1)%ps.length]
    if(!list.has(q.id*stride+p.id))list.set(p.id*stride+q.id,[p,q])
   }
   for(let i=2;i<ps.length;i++){
    const a=ps[0],b=ps[i-1],c=ps[i],area=cross(a,b,c)
    if(Math.abs(area)<1e-8)continue
    const x0=Math.min(a[0],b[0],c[0]),x1=Math.max(a[0],b[0],c[0])
    const y0=Math.min(a[1],b[1],c[1]),y1=Math.max(a[1],b[1],c[1])
    // A compact live vertex can deviate by 0.0001 SVG units per axis.
    // Compare perpendicular distance, even for a nearly edge-on triangle.
    const nx=(b[1]-a[1])*(c[2]-a[2])-(b[2]-a[2])*(c[1]-a[1])
    const ny=(b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2])
    const bias=.0004*Math.hypot(nx,ny,area)/Math.abs(area)
    const tri={bias,name,origin:vertices[polygon[0]],opposite:vertices[polygon[2]],a,b,c,area,max:Math.max(a[2],b[2],c[2]),x0,x1,y0,y1,seen:0}
    for(let x=cell(x0);x<=cell(x1);x++)for(let y=cell(y0);y<=cell(y1);y++)
     (bins[x*64+y]??=[]).push(tri)
   }
  }
  fills.set(name,d)
 }
 function occlusion({a,b,c,area},p,q,bias){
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
  const delta=(x,y,r)=>x*a[2]+y*b[2]+(1-x-y)*c[2]-r[2]-bias
  if(bound(delta(u,v,p),delta(U,V,q)))return [lo,hi]
 }
 let probes=0,edgeProbes=0,stamp=0
 function intervalsFor(p,q,host,start,end,edge=false){
   stamp++
   const intervals=[],min=Math.min(p[2],q[2])
   const left=Math.min(p[0],q[0]),right=Math.max(p[0],q[0])
   const top=Math.min(p[1],q[1]),bottom=Math.max(p[1],q[1])
   for(let x=cell(left);x<=cell(right);x++)for(let y=cell(top);y<=cell(bottom);y++){
    const bin=bins[x*64+y]
    if(!bin)continue
    for(const tri of bin){
     if(tri.seen===stamp||tri.max<=min)continue
     tri.seen=stamp
     if(tri.x1<left-1e-7||tri.x0>right+1e-7||tri.y1<top-1e-7||tri.y0>bottom+1e-7)continue
     if((edge?++edgeProbes:++probes)>4000000)throw RangeError('Reduce hidden mesh resolution')
     // Analytic graph samples can fall below the planar interpolation of
     // their own cell. Ignore that cell only. Other folds still occlude.
     if(host===tri.name&&tri.origin[0]<=Math.max(start[0],end[0])&&tri.opposite[0]>=Math.min(start[0],end[0])&&
        tri.origin[1]<=Math.max(start[1],end[1])&&tri.opposite[1]>=Math.min(start[1],end[1]))continue
     const pair=occlusion(tri,p,q,edge?1e-6:tri.bias)
     if(pair)intervals.push(pair)
    }
   }
   return intervals
 }
 const pathsByName=new Map()
 function pathsFor(name){
  if(pathsByName.has(name))return pathsByName.get(name)
  const paths={front:'',rear:''}
  for(const [p,q] of edges.get(name).values()){
   const intervals=intervalsFor(p,q,undefined,undefined,undefined,true)
   const point=t=>t===0?p.xy:t===1?q.xy:
    +(p[0]+t*(q[0]-p[0])).toFixed(2)+' '+(+(p[1]+t*(q[1]-p[1])).toFixed(2))
   function draw(key,l,r){
    if(r-l<=1e-7)return
    const a=point(l),b=point(r)
    if(a!==b)paths[key]+='M'+a+'L'+b
   }
   let end=0
   for(const [l,r] of intervals.sort((a,b)=>a[0]-b[0])){
    draw('front',end,l)
    draw('rear',Math.max(l,end),r)
    end=Math.max(end,r)
   }
   draw('front',end,1)
  }
  pathsByName.set(name,paths)
  return paths
 }
 return {query:intervalsFor,edges:pathsFor,fills,reset(){probes=0}}
}
