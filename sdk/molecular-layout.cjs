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

// A bridge is an open chain. Closing it as a ring would add a spurious chord.
function bridge(rings,ids,names,add,commands){
 const [a,b,...rest]=ids
 const ring=rings.find(r=>r.includes(a)&&r.includes(b))
 if(!ring||a===b||[1,ring.length-1].includes(Math.abs(ring.indexOf(a)-ring.indexOf(b))))throw TypeError('Bridge two nonadjacent atoms of one ring')
 if(!rest.length||rest.length>8)throw RangeError('Supply 1 to 8 new bridge atoms')
 const A=names.get(a),B=names.get(b),dx=B.x-A.x,dy=B.y-A.y
 const chain=[a,...rest,b]
 const occupied=[...names.values()]
 const gap=Math.hypot(dx,dy)/(rest.length+1)
 // Keep the chain inside the ring and out of the way of existing sites.
 for(const h of [.18,-.18,.1,-.1]){
  const points=rest.map((id,i)=>{
   const t=(i+1)/(rest.length+1),f=h*4*t*(1-t)
   return {id,x:A.x+t*dx-f*dy,y:A.y+t*dy+f*dx}
  })
  const inside=p=>ring.every((id,i)=>{
   const u=names.get(id),v=names.get(ring[(i+1)%ring.length])
   const side=q=>(v.x-u.x)*(q.y-u.y)-(v.y-u.y)*(q.x-u.x)
   return side(p)*side(names.get(ring[(i+2)%ring.length]))>0
  })
  if(points.some(p=>!inside(p)||occupied.some(q=>Math.hypot(q.x-p.x,q.y-p.y)<.65*gap)))continue
  const angle=(a,p,b)=>Math.abs(Math.atan2((a.x-p.x)*(b.y-p.y)-(a.y-p.y)*(b.x-p.x),(a.x-p.x)*(b.x-p.x)+(a.y-p.y)*(b.y-p.y)))
  if([A,B].some((p,i)=>[-1,1].some(k=>angle(names.get(ring[(ring.indexOf(p.id)+k+ring.length)%ring.length]),p,i?points.at(-1):points[0])<Math.PI/6)))continue
  points.forEach(p=>add(p.id,p.x,p.y))
  chain.slice(1).forEach((id,i)=>commands.push(['bond',chain[i],id]))
  return
 }
 throw RangeError('No clear bridge layout. Specify individual coordinates')
}
module.exports.bridge=bridge
