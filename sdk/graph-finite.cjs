// Named finite sets are shared by incidence drawings and finite functions.
function evaluate(rows){
 const defs=new Map(rows.map(([op,id,...args])=>[id,{op,args}]))
 if(defs.size!==rows.length||rows.length>64)throw SyntaxError('Use at most 64 distinct set names')
 const sets=new Map(),path=new Set()
 function resolve(id){
  if(sets.has(id))return sets.get(id)
  if(path.has(id))throw TypeError('Set definition cycle at '+id)
  const def=defs.get(id)
  if(!def)throw TypeError('Missing set '+id)
  path.add(id)
  const {op,args}=def
  let values
  if(op==='members')values=new Set(args)
  else{
   const [a,b]=args.map(resolve)
   values=op==='union'?new Set([...a,...b]):new Set([...a].filter(v=>b.has(v)===(op==='overlap')))
  }
  if(values.size>64)throw RangeError('Set exceeds 64 members')
  sets.set(id,values)
  path.delete(id)
  return values
 }
 return Object.fromEntries([...defs.keys()].map(id=>[id,[...resolve(id)]]))
}

function incidence(sets){
 const elements=[...new Set(Object.values(sets).flat())],names=Object.keys(sets)
 if(!names.length||elements.length+names.length>64)throw RangeError('Use sets and elements totaling 1 to 64 vertices')
 const members=elements.map((label,i)=>({label,id:'v'+i}))
 const groups=names.map((label,i)=>({label,id:'s'+i,role:'secondary'}))
 const edges=[]
 for(const g of groups)for(const m of members)if(sets[g.label].includes(m.label)){
  edges.push({from:g.id,to:m.id,id:g.id+'-'+m.id,directed:false,label:'',role:'muted',style:'solid',bend:null,side:null})
 }
 if(edges.length>256)throw RangeError('Use at most 256 memberships')
 const layers=[groups,members].filter(a=>a.length).map(a=>a.map(n=>n.id))
 return {layers,nodes:[...groups,...members],layout:'right',edges}
}

function compare(spec){
 const maps=new Map((spec.maps||[]).map(([id,...out])=>[id,out]))
 if(maps.size!==(spec.maps||[]).length)throw SyntaxError('Duplicate finite map')
 const edges=new Map(spec.edges.map(e=>[e.id,e]))
 function arrow(id){
  const edge=edges.get(id)
  if(!edge?.directed)throw TypeError('Expected directed arrow '+id)
  return edge
 }
 function elements(id){
  if(!Object.hasOwn(spec.sets,id))throw TypeError('Missing set '+id)
  return spec.sets[id]
 }
 for(const [id,out] of maps){
  const {from,to}=arrow(id)
  const target=elements(to)
  if(out.length!==elements(from).length||out.some(v=>!target.includes(v)))throw TypeError('Check domain size and codomain of '+id)
 }
 function compose(path){
  const arrows=path.map(arrow),from=arrows[0].from
  let to=from,values=maps.size?elements(from):null
  for(const edge of arrows){
   if(edge.from!==to)throw TypeError('Cannot compose at '+edge.id)
   if(values){
    const out=maps.get(edge.id),domain=elements(to)
    if(!out)throw TypeError('Missing map '+edge.id)
    values=values.map(v=>out[domain.indexOf(v)])
   }
   to=edge.to
  }
  return {path,from,to,values}
 }
 const [left,right]=spec.parallel.map(compose)
 if(left.from!==right.from||left.to!==right.to)throw TypeError('Only parallel composites can commute')
 const result={left,right,status:'asserted'}
 if(left.values){
  const i=left.values.findIndex((v,i)=>v!==right.values[i])
  result.status=i<0?'verified':'refuted'
  if(i>=0)result.counterexample={input:elements(left.from)[i],left:left.values[i],right:right.values[i]}
 }
 return result
}
module.exports={evaluate,incidence,compare}
