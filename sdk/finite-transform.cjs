'use strict'
const {parseGraph}=require('./graph.cjs')
const {machine}=require('./graph-execution.cjs')

function read(source){
 const spec=parseGraph(source)
 if(spec.query?.algorithm!=='nfa'&&spec.query?.word===undefined)
  throw TypeError('Finite transformations require nfa("word") or run("word")')
 if(spec.query.word!==undefined&&spec.edges.some(e=>e.label==='ε'))
  throw TypeError('Use nfa for silent transitions')
 return spec
}

const unique=items=>[...new Set(items)]
const marked=(nodes,key)=>nodes.filter(n=>n[key]).map(n=>n.id)
function fresh(nodes,id){
 let candidate=id
 for(let i=1;nodes.some(n=>n.id===candidate);i++)candidate=id+i
 return candidate
}

function reach(seeds,edges){
 const seen=new Set(seeds)
 for(const id of seen)for(const edge of edges)if(edge.from===id)seen.add(edge.to)
 return [...seen]
}

// Keep the partitions in subset-index order, including the initial split.
function partitions(subsets){
 const history=[]
 let keys=subsets.map(row=>String(+row.accepting))
 for(;;){
  const blocks=new Map()
  keys.forEach((key,i)=>{
   if(!blocks.has(key))blocks.set(key,[])
   blocks.get(key).push(i)
  })
  if(history.at(-1)?.length===blocks.size)return history
  const groups=[...blocks.values()]
  history.push(groups)
  const ids=[]
  groups.forEach((group,i)=>group.forEach(j=>ids[j]=i))
  keys=subsets.map((row,i)=>[ids[i],...row.next.map(j=>ids[j])].join(','))
 }
}

function product(a,b,predicate){
 const rows=[],index=new Map()
 function add(i,j){
  const key=i+','+j
  if(!index.has(key)){
   if(rows.length>=64)throw RangeError('Product exceeds 64 reachable states')
   const left=a[i].accepting,right=b[j].accepting
   index.set(key,rows.length)
   rows.push({i,j,left:a[i].states,right:b[j].states,
    accepting:{and:left&&right,or:left||right,xor:left!==right,difference:left&&!right}[predicate]})
  }
  return index.get(key)
 }
 add(0,0)
 for(const row of rows)row.next=a[row.i].next.map((i,k)=>add(i,b[row.j].next[k]))
 return rows
}

function deterministic(walk,other,info){
 const {operation,alphabet,mode}=info
 let rows=walk.subsets,prefix='S'
 if(other){
  rows=product(rows,other.subsets,mode)
  prefix='P'
 }else if(operation==='quotient'){
  info.subsets=rows
  info.partitions=partitions(rows)
  prefix='C'
  rows=unique(walk.classes).map(c=>{
   const members=rows.filter((_,i)=>walk.classes[i]===c)
   return {members:members.map(m=>m.states),accepting:members[0].accepting,
    next:members[0].next.map(j=>walk.classes[j])}
  })
 }
 const nodes=[],edges=[],layers=[],depth=[0]
 for(const [i,{accepting,next,...origin}] of rows.entries()){
  const id=prefix+i
  nodes.push({id,initial:i===0,final:operation==='complement'?!accepting:accepting,...origin})
  ;(layers[depth[i]]??=[]).push(id)
  next.forEach((j,k)=>{
   depth[j]??=depth[i]+1
   edges.push({from:id,to:prefix+j,label:alphabet[k]})
  })
 }
 return {nodes,edges,layers}
}

function eliminate(spec,info){
 const edges=[],nodes=[],closures=[]
 for(const state of spec.nodes){
  const start={...spec,nodes:spec.nodes.map(n=>({...n,initial:n===state}))}
  const silent=machine(start,'',true)
  const states=silent.steps.at(-1).states
  nodes.push({...state,final:silent.accepted})
  const next=info.alphabet.map(label=>{
   const targets=machine(start,label,true).steps.at(-1).states
   for(const to of targets){
    if(edges.length>=256)throw RangeError('Silent elimination exceeds 256 edges')
    edges.push({from:state.id,to,label})
   }
   return targets
  })
  closures.push({id:state.id,states,next})
 }
 info.closures=closures
 return {...spec,nodes,edges}
}

function combine(a,b,mode){
 const nodes=[],edges=[],layers=[]
 function copy(spec,prefix){
  const names=new Map(spec.nodes.map((n,i)=>[n.id,prefix+i]))
  for(const n of spec.nodes)nodes.push({id:names.get(n.id),operand:prefix,origin:n.id,
   initial:n.initial&&(prefix==='L'||mode==='union'),final:n.final&&(prefix==='R'||mode==='union')})
  for(const [i,layer] of spec.layers.entries()){
   const mapped=layer.map(id=>names.get(id))
   if(mode==='union'&&layers[i])layers[i].push(...mapped)
   else layers.push(mapped)
  }
  for(const e of spec.edges)edges.push({from:names.get(e.from),to:names.get(e.to),label:e.label})
  return names
 }
 const left=copy(a,'L'),right=copy(b,'R')
 if(mode==='concat')for(const from of marked(a.nodes,'final'))for(const to of marked(b.nodes,'initial'))
  edges.push({from:left.get(from),to:right.get(to),label:'ε'})
 return {nodes,edges,layers}
}

function shortestWord({subsets,alphabet}){
 // Subsets are interned in breadth-first order.
 const words=['']
 for(const [i,row] of subsets.entries()){
  if(row.accepting)return words[i]
  row.next.forEach((j,k)=>words[j]??=words[i]+alphabet[k])
 }
 return null
}

function build(spec,second,walk,other,info){
 const {operation,alphabet}=info
 const {nodes,edges,layers}=spec
 const starts=marked(nodes,'initial'),finals=marked(nodes,'final')
 const reversed=edges.map(e=>({...e,from:e.to,to:e.from}))
 switch(operation){
  case 'combine': return combine(spec,second,info.mode)
  case 'eliminateEpsilon': return eliminate(spec,info)
  case 'trim': {
   const reachable=reach(starts,edges),productive=reach(finals,reversed)
   const useful=reachable.filter(id=>productive.includes(id))
   Object.assign(info,{reachable,productive,useful,witness:shortestWord(walk)})
   if(!useful.length)return {layers:[['Empty']],nodes:[{id:'Empty',initial:true,synthetic:true}],edges:[]}
   return {...spec,layers:layers.map(l=>l.filter(id=>useful.includes(id))).filter(l=>l.length),
    nodes:nodes.filter(n=>useful.includes(n.id)),edges:edges.filter(e=>useful.includes(e.from)&&useful.includes(e.to))}
  }
  case 'reverse': {
   const out=nodes.map(n=>({...n,initial:n.final,final:n.initial}))
   const flipped=layers.slice().reverse()
   if(!finals.length){
    const id=fresh(nodes,'Empty')
    out.push({id,initial:true,synthetic:true})
    flipped.unshift([id])
   }
   return {...spec,nodes:out,edges:reversed,layers:flipped}
  }
  case 'star': {
   const id=fresh(nodes,'Start')
   return {...spec,layers:[[id],...layers],nodes:[{id,label:'I',initial:true,final:true,synthetic:true},...nodes.map(n=>({...n,initial:false}))],
    edges:[...edges,...starts.map(to=>({from:id,to,label:'ε'})),...finals.map(from=>({from,to:id,label:'ε'}))]}
  }
  case 'complete': {
   const keys=new Set(edges.map(e=>e.from+':'+e.label))
   if(starts.length!==1||keys.size!==edges.length||edges.some(e=>e.label==='ε'))
    throw TypeError('complete requires a deterministic machine. Use determinize for NFAs')
   const sink=fresh(nodes,'Sink'),missing=[]
   for(const {id} of nodes)for(const label of alphabet)
    if(!keys.has(id+':'+label))missing.push({from:id,to:sink,label})
   info.sink=missing.length?sink:null
   if(!missing.length)return spec
   return {...spec,layers:[...layers,[sink]],nodes:[...nodes,{id:sink,label:'D',role:'muted',explicitRole:true,synthetic:true}],
    edges:[...edges,...missing,...alphabet.map(label=>({from:sink,to:sink,label}))]}
  }
  default:return deterministic(walk,other,info)
 }
}

function emit({nodes,edges,layers,layout,mathjax},spec,info){
 const quote=JSON.stringify
 const starts=marked(nodes,'initial'),finals=marked(nodes,'final')
 const out=['graph()']
 if(spec.id!=='graph')out.push('id('+spec.id+')')
 if(spec.title!=='Graph')out.push('title('+quote(spec.title)+')')
 if(mathjax)out.push('mathjax()')
 if(layout&&layout!=='tree'&&layout!=='right'&&(layout!=='compact'||layers.length<=3))out.push('layout('+layout+')')
 for(const layer of layers)out.push('layer('+layer.join(',')+')')
 for(const n of nodes)if(n.label!==undefined&&(n.label!==n.id||n.explicitRole))
  out.push('node('+n.id+','+(mathjax?'"'+n.label+'"':quote(n.label))+(n.explicitRole?','+n.role:'')+')')
 let start=starts[0]
 if(starts.length>1){
  start=fresh(nodes,'Starts')
  out.push('set('+start+','+starts.join(',')+')')
 }
 out.push('initial('+start+')')
 if(finals.length)out.push('final('+finals.join(',')+')')
 for(const [i,e] of edges.entries()){
  const label=mathjax&&e.label==='ε'?'"\\epsilon"':mathjax&&spec.trace&&e.label==='_'?'"\\_"':quote(e.label)
  out.push('e'+i+':'+e.from+'->'+e.to+'('+label+(e.label==='ε'?',muted,dashed':',secondary')+')')
 }
 if(info.alphabet.length)out.push('alphabet('+quote(info.alphabet.join(''))+')')
 const dfa=['determinize','complete','complement','quotient','product'].includes(info.operation)
 out.push((dfa?'run':'nfa')+'('+quote(info.word)+')')
 if(spec.trace&&mathjax)out.push('trace()')
 return out.join('\n')
}

function provenance(node){
 const {id,initial,final,states,members,left,right,operand,origin,synthetic}=node
 const base={id,initial:!!initial,final:!!final}
 if(states)return {...base,states}
 if(members)return {...base,members}
 if(left)return {...base,left,right}
 if(synthetic)return {...base,synthetic}
 if(operand)return {...base,origin,operand}
 return {...base,origin:id}
}

function operands(body){
 // Mask quoted labels before looking for a separator in the source.
 const masked=body.replace(/"(?:[^"\\\r\n]|\\.)*"/g,s=>'#'.repeat(s.length))
 const match=/[;\r\n]\s*against\(\s*\)\s*[;\r\n]/.exec(masked)
 if(!match)throw SyntaxError('Separate two graphs with against()')
 return [body.slice(0,match.index),body.slice(match.index+match[0].length)]
}

function transform(source){
 if(typeof source!=='string'||source.length>8192)throw RangeError('Use at most 8192 characters')
 const match=/[;\r\n]\s*(eliminateEpsilon|determinize|complete|complement|quotient|trim|reverse|star|product|combine)\(\s*(\w*)\s*\)[;\s]*$/.exec(source)
 if(!match)return null
 const [,operation,mode]=match
 const modes={product:['and','or','xor','difference'],combine:['concat','union']}[operation]
 if(modes?!modes.includes(mode):mode)throw SyntaxError('Invalid argument for '+operation)
 const body=source.slice(0,match.index)
 const parts=modes?operands(body):[body]
 const [spec,second]=parts.map(read)
 const word=spec.walk.word
 const alphabet=unique([spec,second].filter(Boolean).flatMap(s=>s.alphabet??s.walk.alphabet??s.edges.map(e=>e.label)))
 const walk=!second&&spec.walk.subsets?spec.walk:machine({...spec,alphabet},word)
 const other=second&&machine({...second,alphabet},word)
 const observations={operation,...mode?{mode}:{},alphabet,word,inputAccepted:walk.accepted}
 if(other)observations.rightAccepted=other.accepted
 const graph=build(spec,second,walk,other,observations)
 if(graph.mathjax===undefined&&spec.mathjax&&alphabet.every(c=>/^[a-zA-Z0-9]$/.test(c))){
  graph.mathjax=true
  for(const node of graph.nodes)if(/^[LRCSP]\d+$/.test(node.id))node.label=node.id[0]+'_{'+node.id.slice(1)+'}'
 }
 const output=emit(graph,spec,observations)
 const result=parseGraph(output)
 observations.accepted=result.walk.accepted
 observations.states=graph.nodes.map(provenance)
 return {source:output,observations}
}

module.exports={transform}
