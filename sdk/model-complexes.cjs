const {args}=require('./lab-api.cjs')('light')

// Chains and boundaries use coefficients in F2: repeated edges cancel.
module.exports=function(op,a,{get}){
 if(!['simplicialComplex','complexBoundary','complexCycle'].includes(op))return
 const key=(u,v)=>[u,v].sort().join('\0')
 const edge=(u,v)=>{if(!u||!v||u===v)throw TypeError('Expected two distinct vertices');return key(u,v)}
 const toggle=(s,k)=>s.has(k)?s.delete(k):s.add(k)
 if(op==='simplicialComplex'){
  if(!a.length||a.length>256)throw RangeError('Use 1 to 256 triangles')
  const vertices=new Map(),edges=new Map(),triangles=[],seen=new Set()
  const point=id=>{
   if(!vertices.has(id)){
    const p=get(id)?.points
    if(!p||p.length!==1||p[0].length!==3||!p[0].every(Number.isFinite))throw TypeError('Expected a defined dot point: '+id)
    vertices.set(id,p[0].slice())
   }return vertices.get(id)
  }
  for(const src of a){
   const m=/^triangle\((.*)\)$/.exec(src);if(!m)throw SyntaxError('Expected triangle(A,B,C)')
   const ids=args(m[1]);if(ids.length!==3||new Set(ids).size!==3||ids.some(x=>!x))throw TypeError('Expected three distinct vertices')
   const tag=ids.slice().sort().join('\0');if(seen.has(tag))throw TypeError('Duplicate triangle');seen.add(tag)
   ids.forEach(point);triangles.push(ids)
   for(let i=0;i<3;i++){const k=edge(ids[i],ids[(i+1)%3]);edges.set(k,(edges.get(k)||0)+1)}
  }
  const lines=[...edges.keys()].map(k=>k.split('\0').map(id=>vertices.get(id)))
  return {complex:true,vertices:Object.fromEntries(vertices),triangles,edges:[...edges.keys()],euler:vertices.size-edges.size+triangles.length,faces:triangles.map(t=>t.map(point)),lines,flat:[...vertices.values()].every(p=>p[2]===0)}
 }
 if((op==='complexBoundary'&&a.length!==1)||(op==='complexCycle'&&a.length<2))throw TypeError('Expected complex and edge commands')
 const c=get(a[0]);if(!c?.complex||!c.vertices||!Array.isArray(c.triangles)||!Array.isArray(c.edges))throw TypeError('Expected simplicial complex')
 const boundary=t=>{const s=new Set();for(let i=0;i<3;i++)toggle(s,edge(t[i],t[(i+1)%3]));return s}
 const chain=new Set()
 if(op==='complexBoundary')for(const t of c.triangles)for(const k of boundary(t))toggle(chain,k)
 else for(const src of a.slice(1)){
  const m=/^edge\((.*)\)$/.exec(src);if(!m)throw SyntaxError('Expected edge(A,B)')
  const ids=args(m[1]);if(ids.length!==2)throw TypeError('Expected edge(A,B)')
  const k=edge(...ids);if(!c.edges.includes(k))throw TypeError('Edge is not in the complex');toggle(chain,k)
 }
 const endpoints=new Set();for(const k of chain)for(const id of k.split('\0'))toggle(endpoints,id)
 // Row reduction over F2 decides whether this cycle is a sum of face boundaries.
 const basis=new Map(),reduce=s=>{while(s.size){const pivot=[...s].sort()[0],b=basis.get(pivot);if(!b)break;for(const k of b)toggle(s,k)}return s}
 for(const t of c.triangles){const s=reduce(boundary(t));if(s.size)basis.set([...s].sort()[0],s)}
 const isCycle=endpoints.size===0,isBoundary=reduce(new Set(chain)).size===0
 return {flat:c.flat,lines:[...chain].map(k=>k.split('\0').map(id=>c.vertices[id])),edges:[...chain].map(k=>k.split('\0')),isCycle,isBoundary}
}
