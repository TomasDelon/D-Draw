// Discovery, augmentation and finite automaton snapshots.
function machine(spec,word,walkOnly=false){
 const start=spec.nodes.filter(n=>n.initial)
 if(!start.length)throw TypeError('Declare an initial state')
 if(spec.edges.some(e=>!e.directed||[...e.label].length!==1))throw TypeError('Use one symbol or ε per directed edge')
 const alphabet=spec.alphabet||[...new Set([...spec.edges.map(e=>e.label),...word].filter(s=>s!=='ε'))]
 if([...word].some(s=>!alphabet.includes(s))||spec.edges.some(e=>e.label!=='ε'&&!alphabet.includes(e.label)))throw RangeError('Symbol outside alphabet')
 const outgoing=new Map(spec.nodes.map(n=>[n.id,[]]))
 for(const e of spec.edges)outgoing.get(e.from).push(e)
 const steps=[]
 function advance(ids,symbol,record=false){
  const visited=new Set(),edges=new Set()
  function take(e){visited.add(e.to);edges.add(e.id)}
  for(const id of ids){
   if(symbol===undefined)visited.add(id)
   else for(const e of outgoing.get(id))if(e.label===symbol)take(e)
  }
  // A trace separates the symbol image from its silent closure. Both
  // passes share the same visited set, including when ε edges cycle.
  const snapshot=()=>({states:[...visited].sort(),edges:[...edges]})
  if(record&&spec.trace){
   steps.push(snapshot())
   edges.clear()
  }
  for(const id of visited)for(const e of outgoing.get(id))if(e.label==='ε')take(e)
  const result=snapshot()
  if(record){
   if(!spec.trace)steps.push(result)
   else if(edges.size)steps.push({...result,closure:true})
  }
  return result.states
 }
 const initial=advance(start.map(n=>n.id),undefined,true)
 let current=initial
 for(const s of word)current=advance(current,s,true)
 const accepting=ids=>spec.nodes.some(n=>n.final&&ids.includes(n.id))
 if(walkOnly)return {steps,word,accepted:accepting(current)}
 const subsets=[],index=new Map()
 function intern(states){
  const key=states.join(',')
  if(!index.has(key)){
   if(subsets.length>=128)throw RangeError('Determinization exceeds 128 subsets')
   index.set(key,subsets.length)
   subsets.push({states,accepting:accepting(states)})
  }
  return index.get(key)
 }
 intern(initial)
 for(const set of subsets)set.next=alphabet.map(s=>intern(advance(set.states,s)))
 // Repeated refinement separates states with different future acceptance.
 let classes=subsets.map(s=>+s.accepting)
 for(let i=0;i<subsets.length;i++){
  const keys=new Map()
  const next=subsets.map(s=>{
   const k=[+s.accepting,...s.next.map(j=>classes[j])].join(',')
   if(!keys.has(k))keys.set(k,keys.size)
   return keys.get(k)
  })
  if(next.every((v,j)=>v===classes[j]))break
  classes=next
 }
 return {steps,word,alphabet,subsets,classes,accepted:accepting(current)}
}
function capacity(e){
 const w=e.label===''?1:Number(e.label)
 if(!Number.isSafeInteger(w)||w<0||w>1e12||e.label&&!/^\d+$/.test(e.label))throw RangeError('Use nonnegative integer weights up to 1e12')
 return w
}
function augment(spec,matching,start,end){
 const nodes=spec.nodes.map(n=>n.id),edges=[]
 function add(from,to,id,limit){edges.push({from,to,id,limit,flow:0})}
 if(matching){
  if(spec.layers.length!==2)throw TypeError('Matching requires two layers')
  const [left,right]=spec.layers
  start=Symbol();end=Symbol()
  for(const a of left)add(start,a,null,1)
  for(const b of right)add(b,end,null,1)
  for(const {from:a,to:b,id,directed} of spec.edges){
   if(directed||left.includes(a)===left.includes(b))throw TypeError('Use undirected edges across layers')
   if(left.includes(a))add(a,b,id,1)
   else add(b,a,id,1)
  }
 }else{
  if(start===end||!nodes.includes(start)||!nodes.includes(end))throw TypeError('Choose distinct flow terminals')
  for(const e of spec.edges){
   if(!e.directed)throw TypeError('Use directed capacities')
   add(e.from,e.to,e.id,capacity(e))
  }
 }
 const steps=[{states:[],edges:[],value:0}]
 let value=0
 for(;;){
  const seen=new Map([[start,null]])
  for(const id of seen.keys())for(const e of edges){
   if(e.from===id&&e.flow<e.limit&&!seen.has(e.to))seen.set(e.to,[id,e,1])
   if(e.to===id&&e.flow>0&&!seen.has(e.from))seen.set(e.from,[id,e,-1])
  }
  if(!seen.has(end)){
   const cut=edges.filter(e=>seen.has(e.from)&&!seen.has(e.to))
   const balance=new Map(nodes.map(n=>[n,0])),flows=[]
   for(const e of edges)if(e.id){
    balance.set(e.from,balance.get(e.from)-e.flow)
    balance.set(e.to,balance.get(e.to)+e.flow)
    flows.push({id:e.id,flow:e.flow,capacity:e.limit})
   }
   if(!matching)steps.at(-1).states=nodes.filter(id=>seen.has(id))
   return {steps,value,flows,balance:Object.fromEntries(balance),cut:cut.map(e=>e.id).filter(Boolean),cutCapacity:cut.reduce((s,e)=>s+e.limit,0)}
  }
  const route=[]
  for(let id=end;id!==start;id=seen.get(id)[0])route.unshift(seen.get(id))
  const delta=Math.min(...route.map(([,e,d])=>d>0?e.limit-e.flow:e.flow))
  if(spec.augmenting){
   const path=route.filter(([,e])=>e.id)
   steps.push({value,augment:true,states:route.map(([v])=>v).filter(v=>v!==start),
    path:path.map(([,e])=>e.id),remove:path.filter(([,e,d])=>d<0).map(([,e])=>e.id),
    edges:edges.filter(e=>e.id&&e.flow).map(e=>e.id)})
  }
  for(const [,e,d] of route)e.flow+=d*delta
  value+=delta
  if(steps.length>=256)throw RangeError('Flow exceeds 255 augmentations')
  steps.push({value,states:route.map(([v])=>v).filter(v=>v!==start),path:route.map(([,e])=>e.id).filter(Boolean),
   edges:edges.filter(e=>e.id&&e.flow).map(e=>e.id)})
 }
}
module.exports=function execute(spec){
 const {algorithm,args}=spec.query
 if(algorithm==='timed'||algorithm==='counter')return require('./graph-guarded.cjs').execute(spec)
 if(algorithm==='stack'||algorithm==='tape')return require('./graph-memory.cjs').execute(spec)
 if(algorithm==='nfa')return machine(spec,args[0])
 if(algorithm==='flow'||algorithm==='matching')return augment(spec,algorithm==='matching',...args)
 const vertices=[],edges=[],steps=[],seen=new Set()
 let cost=0
 function visit(id,e){
  if(e)edges.push(e.id)
  vertices.push(id);seen.add(id)
  steps.push({states:[id],edges:edges.slice()})
 }
 if(algorithm==='spanning'){
  if(spec.edges.some(e=>e.directed))throw TypeError('Use undirected edges for spanning')
  const sorted=spec.edges.map(e=>[e,capacity(e)]).sort((a,b)=>a[1]-b[1])
  visit(spec.nodes[0].id)
  while(seen.size<spec.nodes.length){
   const pair=sorted.find(([e])=>seen.has(e.from)!==seen.has(e.to))
   if(!pair)throw TypeError('Cannot span a disconnected graph')
   const [e,w]=pair
   cost+=w
   visit(seen.has(e.from)?e.to:e.from,e)
  }
 }else{
  if(!spec.nodes.some(n=>n.id===args[0]))throw TypeError('Unknown traversal start')
  function explore(id){
   for(const e of spec.edges){
    const v=e.from===id?e.to:!e.directed&&e.to===id?e.from:null
    if(!v||seen.has(v))continue
    visit(v,e)
    if(algorithm==='dfs')explore(v)
   }
  }
  visit(args[0])
  if(algorithm==='dfs')explore(args[0])
  else for(const v of vertices)explore(v)
 }
 return {steps,vertices,edges,...algorithm==='spanning'?{cost}:{}}
}

module.exports.machine=machine
