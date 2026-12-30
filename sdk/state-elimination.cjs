'use strict'
const {parseGraph}=require('./graph.cjs')

// A path label carries the empty-word test needed by Arden's lemma.
// Lower precedence operators need parentheses when used as factors.
const empty={text:'∅',nullable:false,rank:4}
const epsilon={text:'ε',nullable:true,rank:4}
const group=(a,rank)=>a.rank<rank?'('+a.text+')':a.text
function expression(text,nullable,rank){
 if(text.length>128)throw RangeError('Elimination exceeds 128 characters per expression. Try a different order')
 return {text,nullable,rank}
}
function union(a,b){
 if(a===empty)return b
 if(b===empty||a.text===b.text)return a
 const terms=new Set([...(a.terms??[a.text]),...(b.terms??[b.text])])
 return {...expression([...terms].join('|'),a.nullable||b.nullable,1),terms:[...terms]}
}
function concat(...args){
 if(args.includes(empty))return empty
 const factors=args.filter(x=>x!==epsilon)
 if(factors.length<2)return factors[0]??epsilon
 return expression(factors.map(x=>group(x,2)).join(''),factors.every(x=>x.nullable),2)
}
function star(a){
 if(a===empty||a===epsilon)return epsilon
 if(a.rank===3)return a
 return expression(group(a,3)+'*',true,3)
}

function fresh(ids,stem){
 let id=stem
 for(let i=1;ids.includes(id);i++)id=stem+i
 return id
}

function solve(spec,order){
 const ids=spec.nodes.map(n=>n.id)
 if(ids.length>14)throw RangeError('Use at most 14 states for symbolic elimination')
 if(!order.length)order=ids
 if(new Set(order).size!==order.length||order.some(id=>!ids.includes(id)))
  throw SyntaxError('Eliminate distinct declared state IDs')
 const start=fresh(ids,'I'),end=fresh(ids,'F')
 let active=[start,...ids,end]
 const paths=new Map(active.map(id=>[id,new Map()]))
 const get=(i,j)=>paths.get(i).get(j)??empty
 function add(i,j,r){
  const merged=union(get(i,j),r)
  paths.get(i).set(j,merged)
  return merged
 }
 for(const edge of spec.edges){
  if(!/^[a-zA-Z0-9ε]$/.test(edge.label))throw SyntaxError('Use letters, digits or ε for symbolic elimination')
  add(edge.from,edge.to,edge.label==='ε'?epsilon:expression(edge.label,false,4))
 }
 for(const n of spec.nodes){
  if(n.initial)add(start,n.id,epsilon)
  if(n.final)add(n.id,end,epsilon)
 }

 // X_i denotes words accepted starting at i. The fresh exit has X_F = ε.
 function rhs(id,omitLoop=false){
  const terms=[]
  for(const j of active){
   if(omitLoop&&j===id)continue
   const coefficient=get(id,j)
   if(coefficient===empty)continue
   if(j===end)terms.push(coefficient.text)
   else terms.push((coefficient===epsilon?'':group(coefficient,2)+' ')+'X('+j+')')
  }
  return terms.join(' | ')||'∅'
 }
 const equations=()=>active.filter(id=>id!==end).map(id=>({id,rhs:rhs(id)}))
 const initial=equations(),steps=[]
 for(const id of order){
  const loop=get(id,id),repeat=star(loop),rest=rhs(id,true)
  const solution=repeat===epsilon||rest==='∅'?rest:rest==='ε'?repeat.text:repeat.text+' ('+rest+')'
  const step={id,rhs:rhs(id),loop:loop.text,nullable:loop.nullable,rest,solution,
   guarantee:loop.nullable?'least':'unique',updates:[]}
  active=active.filter(x=>x!==id)
  for(const from of active)for(const to of active){
   const incoming=get(from,id),outgoing=get(id,to)
   if(incoming===empty||outgoing===empty)continue
   const before=get(from,to),bypass=concat(incoming,repeat,outgoing)
   const after=add(from,to,bypass)
   step.updates.push({from,to,before:before.text,incoming:incoming.text,outgoing:outgoing.text,
    bypass:bypass.text,after:after.text})
  }
  step.equations=equations()
  steps.push(step)
 }
 const edges=[]
 for(const from of active)for(const to of active){
  const label=get(from,to)
  if(label!==empty)edges.push({from,to,label:label.text})
 }
 return {start,end,remaining:active.slice(1,-1),initial,steps,paths:edges,
  expression:active.length===2?get(start,end).text:null}
}

function emit(spec,info){
 const {start,end,remaining,steps,paths:edges,operation}=info
 const out=['graph()','mathjax()']
 if(spec.id!=='graph')out.push('id('+spec.id+')')
 if(spec.title!=='Graph')out.push('title('+JSON.stringify(spec.title)+')')
 out.push('layer('+start+')')
 for(const layer of spec.layers){
  const keep=layer.filter(id=>remaining.includes(id))
  if(keep.length)out.push('layer('+keep.join(',')+')')
 }
 out.push('layer('+end+')','initial('+start+')','final('+end+')')
 const escape=id=>id.replaceAll('_','\\_')
 for(const id of remaining)if(/[._]/.test(id))out.push('node('+id+',"'+escape(id)+'")')
 const step=steps.at(-1)
 const notation=s=>s.replaceAll('*','^{*}').replaceAll('|','\\mid ')
 for(const [i,{from,to,label}] of edges.entries()){
  const changed=step.updates.some(u=>u.from===from&&u.to===to)
  out.push('e'+i+':'+from+'->'+to+'("'+label+'",'+(changed?'secondary':'muted')+')')
  if(notation(label)!==label)out.push('tex(e'+i+',"'+notation(label)+'")')
 }
 if(operation==='equations'){
  const variable=id=>'X_{'+escape(id)+'}'
  const tex=s=>notation(s).replace(/X\(([\w.]+)\)/g,(_,id)=>variable(id))
  const lhs=variable(step.id)+'='
  out.push('annotation(top,"'+lhs+tex(step.rhs)+'")')
  const qualifier=step.nullable?'\\quad(\\mathrm{least})':''
  out.push('annotation(bottom,"'+lhs+tex(step.solution)+qualifier+'",secondary)')
 }else if(info.expression==='∅')out.push('annotation(bottom,"L=∅",secondary)')
 return out.join('\n')
}

function transform(source){
 if(typeof source!=='string'||source.length>8192)throw RangeError('Use at most 8192 characters')
 const match=/[;\r\n]\s*(eliminate|equations)\(([^()]*)\)[;\s]*$/.exec(source)
 if(!match)return null
 const [,operation,raw]=match
 const spec=parseGraph(source.slice(0,match.index))
 if(spec.query?.algorithm!=='nfa'&&spec.query?.word===undefined)
  throw TypeError('Use nfa or run before symbolic elimination')
 if(spec.query.word!==undefined&&spec.edges.some(e=>e.label==='ε'))throw TypeError('Use nfa for silent transitions')
 const order=raw.trim()?raw.split(',').map(s=>s.trim()):[]
 const observations={operation,word:spec.walk.word,accepted:spec.walk.accepted,...solve(spec,order)}
 const output=emit(spec,observations)
 parseGraph(output)
 return {source:output,observations}
}

module.exports={transform}
