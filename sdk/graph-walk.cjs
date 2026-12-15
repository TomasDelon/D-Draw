function run(spec,word){
 const start=spec.nodes.find(n=>n.initial)
 if(!start)throw TypeError('Declare an initial state before running input')
 const transitions=new Map()
 for(const e of spec.edges){
  if(!e.directed||[...e.label].length!==1)throw TypeError('Use one symbol per directed transition')
  const key=e.from+':'+e.label
  if(transitions.has(key))throw TypeError('ambiguous transition (input '+key+')')
  transitions.set(key,e)
 }
 if(spec.alphabet){
  if([...word,...spec.edges.map(e=>e.label)].some(c=>!spec.alphabet.includes(c)))throw TypeError('Symbol outside alphabet')
  for(const n of spec.nodes)for(const c of spec.alphabet)if(!transitions.has(n.id+':'+c))throw TypeError('Missing transition at '+n.id+' for '+c)
 }
 const vertices=[start.id],edges=[]
 for(const symbol of word){
  const edge=transitions.get(vertices.at(-1)+':'+symbol)
  if(!edge)throw TypeError('Missing transition at symbol '+(edges.length+1))
  edges.push(edge.id);vertices.push(edge.to)
 }
 return {vertices,edges,word,accepted:spec.nodes.find(n=>n.id===vertices.at(-1)).final}
}
module.exports={run}

module.exports.shortest=function shortest(spec,start,end){
 const pending=new Set(spec.nodes.map(n=>n.id))
 if(!pending.has(start)||!pending.has(end))throw RangeError('Unknown route endpoint')
 const cost=new Map([[start,0]]),prior=new Map()
 for(const e of spec.edges)if(e.label!==''&&(!/^([0-9]+\.?[0-9]*|\.[0-9]+)$/.test(e.label)||Number(e.label)>1e12))
  throw RangeError('Use nonnegative numeric edge weights up to 1e12')
 while(pending.size){
  let best=Infinity,at
  for(const id of pending)if(cost.get(id)<best){best=cost.get(id);at=id}
  if(!at||at===end)break
  pending.delete(at)
  for(const e of spec.edges){
   const next=e.from===at?e.to:!e.directed&&e.to===at?e.from:null
   if(!pending.has(next))continue
   const value=best+(e.label===''?1:Number(e.label))
   if(value<(cost.get(next)??Infinity)){
    cost.set(next,value)
    prior.set(next,[at,e.id])
   }
  }
 }
 if(!cost.has(end))throw RangeError('Destination is unreachable')
 const vertices=[end],edges=[]
 while(vertices[0]!==start){
  const [id,edge]=prior.get(vertices[0])
  vertices.unshift(id);edges.unshift(edge)
 }
 return {vertices,edges,cost:cost.get(end)}
}
