module.exports=function cell(op,a,{get}){
 if(!['unitCell','basisSites','vacancy'].includes(op))return
 function point(id){
  const p=get(id)
  if(!p.dots||p.points.length!==1)throw TypeError('Expected a single point')
  return p.points[0]
 }
 if(op==='unitCell'){
  if(a.length!==3)throw TypeError('Use three cell vectors')
  const basis=a.map(point)
  const [[x,y,z],[u,v,w],[l,m,n]]=basis
  const volume=Math.abs(x*(v*n-w*m)-y*(u*n-w*l)+z*(u*m-v*l))
  if(!(volume>1e-10*basis.reduce((s,p)=>s*Math.hypot(...p),1)))throw RangeError('Choose independent cell vectors')
  const vertex=i=>world(basis,[i&1,(i>>1)&1,(i>>2)&1])
  const lines=[]
  for(let i=0;i<8;i++)for(const bit of [1,2,4])if(!(i&bit))lines.push([vertex(i),vertex(i|bit)])
  return {lines,volume,cellBasis:basis}
 }
 const base=get(a[0]),basis=base.cellBasis
 if(!basis)throw TypeError('Expected a unit cell')
 const sites=new Map()
 function canonical(id){
  return point(id).map(v=>{
   if(!(v>=0&&v<=1))throw RangeError('Use fractional coordinates in [0,1]')
   return v===1?0:v
  })
 }
 if(op==='basisSites'){
  if(base.fractional||a.length<2||a.length>65)throw TypeError('Use a cell and 1 to 64 fractional sites')
  for(const id of a.slice(1)){
   const p=canonical(id)
   sites.set(p.join(','),p)
  }
 }else{
  if(!base.fractional||a.length!==2)throw TypeError('Use vacancy(sites,point)')
  for(const p of base.fractional)sites.set(p.join(','),p)
  if(!sites.delete(canonical(a[1]).join(',')))throw TypeError('No site at vacancy')
 }
 const points=[]
 for(const p of sites.values()){
  for(const x of p[0]?[p[0]]:[0,1])for(const y of p[1]?[p[1]]:[0,1])for(const z of p[2]?[p[2]]:[0,1])
   points.push(world(basis,[x,y,z]))
 }
 return {cellBasis:basis,points,dots:true,fractional:[...sites.values()],count:sites.size}
}
function world([a,b,c],[x,y,z]){
 return a.map((v,i)=>x*v+y*b[i]+z*c[i])
}
