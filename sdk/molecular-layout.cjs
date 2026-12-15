// Lay out a connected tree in disjoint horizontal bands. The root is chosen
// by degree, with authored order breaking ties.
function tree(commands,add){
 const adjacency=new Map()
 for(const [op,a,b] of commands)if(op==='bond'){
  for(const [u,v] of [[a,b],[b,a]]){
   if(!/^[A-Z][a-z]?\d{0,3}$/.test(u))throw TypeError('Expected an atom ID')
   if(!adjacency.has(u))adjacency.set(u,[])
   adjacency.get(u).push(v)
  }
 }
 if(!adjacency.size||adjacency.size>32)throw RangeError('Use a tree of 2 to 32 atoms')
 const root=[...adjacency.keys()].sort((a,b)=>adjacency.get(b).length-adjacency.get(a).length)[0]
 const seen=new Set()
 let leaf=0
 function place(id,parent,x){
  if(seen.has(id))throw TypeError('auto() requires a tree. Use ring() for cycles')
  seen.add(id)
  const ys=adjacency.get(id).filter(v=>v!==parent).map(v=>place(v,id,x+1))
  const y=ys.length?(ys[0]+ys.at(-1))/2:leaf++
  add(id,x,y)
  return y
 }
 place(root,null,0)
 if(seen.size!==adjacency.size)throw TypeError('Use one connected tree')
}
// Walk a regular polygon on the exterior side of the shared edge.
function fuse(rings,ids,names,add){
 const [a,b,...rest]=ids
 const shared=rings.filter(r=>r.some((v,i)=>v===a&&(r[(i+1)%r.length]===b||r[(i+r.length-1)%r.length]===b)))
 if(shared.length!==1)throw TypeError('Fuse on one existing boundary edge')
 if(ids.length<3||ids.length>12)throw RangeError('Use a 3 to 12 atom ring')
 let {x,y}=names.get(b)
 let dx=x-names.get(a).x,dy=y-names.get(a).y
 const p=names.get(shared[0].find(id=>id!==a&&id!==b))
 const turn=-Math.sign(dx*(p.y-y)-dy*(p.x-x))*2*Math.PI/ids.length
 for(const id of rest){
  ;[dx,dy]=[Math.cos(turn)*dx-Math.sin(turn)*dy,Math.sin(turn)*dx+Math.cos(turn)*dy]
  x+=dx;y+=dy
  if([...names.values()].some(p=>Math.hypot(p.x-x,p.y-y)<1e-6))throw RangeError('Fused ring overlaps an existing atom')
  add(id,x,y)
 }
 rings.push(ids)
}
module.exports={tree,fuse}
