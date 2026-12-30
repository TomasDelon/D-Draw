'use strict'
const {readGrammar}=require('./cfg.cjs')
const {graphCommands,parseGraph}=require('./graph.cjs')

function transform(source){
 if(!source.startsWith('graph()')||!/^regular\s*\(/.test(graphCommands(source).at(-1)))return
 const {names,productions,word}=readGrammar(source)
 const states=names.map((label,i)=>({id:'Q'+i,label}))
 const ids=new Map(states.map(s=>[s.label,s.id]))
 const transitions=[],finals=new Set()
 let sink
 function extra(role){
  if(states.length>=64)throw RangeError('Right-linear conversion exceeds 64 states')
  let label=role==='accept'?'F':'P'+states.length
  while(states.some(s=>s.label===label))label+="'"
  const id='Q'+states.length
  states.push({id,label,role})
  return id
 }
 for(const {lhs,rhs,id,text} of productions){
  let from=ids.get(lhs)
  if(!rhs.length){finals.add(from);continue}
  const terminals=[...rhs]
  let target=ids.get(terminals.at(-1))
  if(target)terminals.pop()
  if(terminals.some(t=>ids.has(t)))throw SyntaxError('Use right-linear rules with a single optional variable at the end: '+text)
  if(!target){
   sink??=extra('accept')
   target=sink
   finals.add(sink)
  }
  if(!terminals.length)terminals.push('ε')
  for(const [i,label] of terminals.entries()){
   const to=i===terminals.length-1?target:extra('path')
   transitions.push({id:'t'+transitions.length,from,to,label,rule:id})
   from=to
  }
 }
 const symbols=[...word,...transitions.map(t=>t.label)]
 if(symbols.some(t=>[...t].length!==1))throw SyntaxError('Automata require one character per terminal and input symbol')
 const math=states.every(s=>/^[A-Za-z0-9']+$/.test(s.label))&&symbols.every(t=>/^[a-zA-Z0-9ε]$/.test(t))
 const out=['graph()']
 if(math)out.push('mathjax()')
 // Layer by shortest directed path. Keep unreachable grammar variables visible.
 const depth=new Map([['Q0',0]])
 for(const [id,d] of depth)for(const edge of transitions)
  if(edge.from===id&&!depth.has(edge.to))depth.set(edge.to,d+1)
 const last=Math.max(...depth.values())+1
 const layers=[]
 for(const s of states)(layers[depth.get(s.id)??last]??=[]).push(s.id)
 for(const layer of layers)out.push('layer('+layer.join(',')+')')
 for(const {id,label} of states)out.push('node('+id+','+JSON.stringify(label)+')')
 out.push('initial(Q0)')
 if(finals.size)out.push('final('+[...finals].join(',')+')')
 for(const {id,from,to,label} of transitions){
  out.push(id+':'+from+'->'+to+'('+JSON.stringify(label)+(label==='ε'?',muted,dashed':',secondary')+')')
 }
 out.push('nfa('+JSON.stringify(word.join(''))+')')
 if(math)out.push('trace()')
 const lowered=out.join('\n')
 const {walk}=parseGraph(lowered)
 const regularGrammar={states,transitions,initial:'Q0',finals:[...finals],productions,word,accepted:walk.accepted}
 return {source:lowered,observations:{regularGrammar}}
}

module.exports={transform}
