'use strict'
const {graphCommands,parseGraph}=require('./graph.cjs')
const {readGrammar}=require('./cfg.cjs')

function transform(source){
 if(!source.startsWith('graph()'))return null
 const commands=graphCommands(source)
 if(!/^toGrammar\s*\(\s*\)$/.test(commands.pop()))return null
 const spec=parseGraph(['graph()',...commands].join('\n'))
 if(spec.query?.algorithm!=='nfa')throw TypeError('Use nfa("word") before toGrammar()')
 const {word,accepted}=spec.walk
 // Whitespace separates grammar tokens and single uppercase letters denote variables.
 if([...word,...spec.edges.map(e=>e.label)].some(t=>/[A-Z$\s]/.test(t)))
  throw SyntaxError('Avoid uppercase ASCII, $ and whitespace in machine grammar symbols')

 const states=spec.nodes.map(({id,initial,final},i)=>({id,variable:'Q'+i,initial:!!initial,final:!!final}))
 const names=new Map(states.map(s=>[s.id,s.variable]))
 const starts=states.filter(s=>s.initial)
 const start=starts.length===1?starts[0].variable:'Start'
 const rules=new Map([start,...names.values()].map(name=>[name,new Map()]))
 if(starts.length>1)for(const s of starts)rules.get(start).set(s.variable,{initial:s.id})
 for(const {from,to,label,id} of spec.edges){
  const row=rules.get(names.get(from))
  const body=(label==='ε'?'':label+' ')+names.get(to)
  if(!row.has(body))row.set(body,{edges:[]})
  row.get(body).edges.push(id)
 }
 for(const {id,variable,final} of states){
  const row=rules.get(variable)
  if(final)row.set('ε',{final:id})
  // Every referenced variable needs a rule. A unit self-cycle generates no words.
  if(!row.size)row.set(variable,{dead:id})
 }
 const out=['graph()'],origins=[]
 for(const [name,row] of rules){
  out.push('rule('+name+','+[...row.keys()].map(s=>JSON.stringify(s)).join(',')+')')
  origins.push(...row.values())
 }
 out.push('regular('+JSON.stringify([...word].join(' '))+')')
 const lowered=out.join('\n')
 const productions=readGrammar(lowered).productions.map((p,i)=>({...p,origin:origins[i]}))
 return {source:lowered,observations:{machineGrammar:{states,start,productions,word,accepted}}}
}

module.exports={transform}
