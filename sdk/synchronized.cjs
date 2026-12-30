'use strict'
const {graphCommands,parseGraph}=require('./graph.cjs')

function transform(source){
 if(typeof source!=='string'||source.length>8192)throw RangeError('Use at most 8192 characters')
 if(!source.includes('synchronize('))return null
 const commands=graphCommands(source)
 const end=commands.pop()
 if(!end?.startsWith('synchronize('))return null
 const match=/^synchronize\(\s*("(?:[^"\\]|\\.)*")\s*\)$/.exec(end)
 if(!match)throw SyntaxError('Use synchronize("sharedSymbols")')
 const shared=[...JSON.parse(match[1])]
 if(shared.includes('ε')||new Set(shared).size!==shared.length)
  throw TypeError('Use distinct shared symbols excluding ε')
 const split=commands.findIndex(c=>/^against\(\s*\)$/.test(c))
 if(split<0)throw SyntaxError('Separate two graphs with against()')
 const left=parseGraph(['graph()',...commands.slice(0,split)].join('\n'))
 const right=parseGraph(commands.slice(split+1).join('\n'))
 if([left,right].some(s=>s.query?.algorithm!=='nfa'))throw TypeError('Use nfa on both graphs')
 const a=left.walk,b=right.walk,word=a.word
 const alphabet=[...new Set([...a.alphabet,...b.alphabet,...shared])]
 if(alphabet.length>32)throw RangeError('Use at most 32 symbols in the combined alphabet')

 // Each local subset already includes its own silent closure. Leave the
 // other subset untouched on private moves, even for equal labels.
 const states=[],transitions=[],pairs=new Map(),layers=[]
 function visit(i,j,depth){
  const key=i+','+j
  if(pairs.has(key))return pairs.get(key)
  if(states.length>=64)throw RangeError('Synchronization exceeds 64 reachable states')
  const id='P'+states.length,x=a.subsets[i],y=b.subsets[j]
  pairs.set(key,id)
  states.push({id,left:x.states,right:y.states,initial:!states.length,final:x.accepting&&y.accepting})
  ;(layers[depth]??=[]).push(id)
  queue.push({i,j,depth,id})
  return id
 }
 const queue=[]
 visit(0,0,0)
 for(const {i,j,depth,id} of queue){
  for(const label of alphabet){
   const x=a.subsets[i].next[a.alphabet.indexOf(label)]
   const y=b.subsets[j].next[b.alphabet.indexOf(label)]
   const l=a.subsets[x]?.states.length,r=b.subsets[y]?.states.length
   function move(u,v,side){
    if(transitions.length>=256)throw RangeError('Synchronization exceeds 256 transitions')
    transitions.push({from:id,to:visit(u,v,depth+1),label,side})
   }
   if(shared.includes(label)){
    if(l&&r)move(x,y,'both')
   }else{
    if(l)move(x,j,'left')
    if(r)move(i,y,'right')
   }
  }
 }

 const out=['graph()'],quote=JSON.stringify
 if(left.id!=='graph')out.push('id('+left.id+')')
 if(left.title!=='Graph')out.push('title('+quote(left.title)+')')
 const math=left.mathjax&&alphabet.every(c=>/^[a-zA-Z0-9]$/.test(c))
 if(math)out.push('mathjax()')
 for(const ids of layers)out.push('layer('+ids.join(',')+')')
 if(math)for(const [i,s] of states.entries())out.push('node('+s.id+',"P_{'+i+'}")')
 out.push('initial(P0)')
 const finals=states.filter(s=>s.final).map(s=>s.id)
 if(finals.length)out.push('final('+finals.join(',')+')')
 const roles={left:'secondary',right:'tertiary',both:'primary'}
 for(const [i,e] of transitions.entries())
  out.push('e'+i+':'+e.from+'->'+e.to+'('+quote(e.label)+','+roles[e.side]+')')
 if(alphabet.length)out.push('alphabet('+quote(alphabet.join(''))+')')
 out.push('nfa('+quote(word)+')')
 if(math&&left.trace)out.push('trace()')
 const output=out.join('\n')
 const accepted=parseGraph(output).walk.accepted
 return {source:output,observations:{operation:'synchronize',shared,alphabet,word,accepted,states,transitions}}
}
module.exports={transform}
