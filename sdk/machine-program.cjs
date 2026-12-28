'use strict'
// The graph reader owns transition labels and memory semantics. Rerunning
// an input changes only the query, never a label or layout instruction.
const {parseGraph}=require('./graph.cjs')
const execute=require('./graph-execution.cjs')

function embedded(source,id){
 if(/^\s*(?:scene|program)\(/.test(source))return require('./scene.cjs').machineBlock(source,id)
 if(id!==undefined)throw TypeError('Select a named machine only in a scene or program')
}
function program(source,id){
 source=embedded(source,id)?.source??source
 const spec=parseGraph(source)
 const query=spec.query
 if(!query||query.word===undefined&&!['nfa','stack','counter','timed','tape'].includes(query.algorithm))
  throw TypeError('Include run, nfa, stack, tape, counter or timed in the graph')
 return spec
}

function compileMachine(source,id){
 const spec=program(source,id),{query}=spec
 const algorithm=query.algorithm||'run'
 return function run(word,times){
  const example=word===undefined
  if(example)word=query.word??query.args[0]
  if(typeof word!=='string'||word.length>128||[...word].length>64||/[ε\u0000-\u001f\ud800-\udfff\ufffe\uffff]/u.test(word))
   throw RangeError('Use up to 64 printable input symbols. The empty word is "".')
  let walk
  if(algorithm==='timed'){
   if(example&&times===undefined)times=query.args[1].map(n=>n/1000)
   if(!Array.isArray(times)||times.length>64||!times.every(Number.isFinite))
    throw TypeError('Supply one timestamp in seconds per input symbol')
   const q=require('./graph-guarded.cjs').query(algorithm,[word,...times.map(String)],w=>w)
   walk=execute({...spec,query:q})
  }else{
   if(times!==undefined)throw TypeError('Timestamps require timed()')
   if((algorithm==='stack'||algorithm==='tape')&&!/^[A-Za-z0-9_]*$/.test(word))
    throw SyntaxError('Use letters, digits or underscore')
   if(algorithm==='run')walk=require('./graph-walk.cjs').run(spec,word)
   else if(algorithm==='nfa')walk=execute.machine(spec,word,true)
   else walk=execute({...spec,query:{algorithm,args:[word,...query.args.slice(1)]}})
  }
  if(algorithm!=='tape')require('./graph-trace.cjs').prepare(walk)
  return {algorithm,word,accepted:walk.accepted,stop:walk.stop??walk.steps.at(-1).stop,steps:walk.steps}
 }
}

function finite(source){
 const spec=program(source)
 if(spec.query.algorithm&&spec.query.algorithm!=='nfa')throw TypeError('Comparison requires finite automata with run or nfa')
 if(!spec.query.algorithm&&spec.edges.some(e=>e.label==='ε'))throw TypeError('Use nfa for silent transitions')
 return spec
}

// BFS of the reachable product. Trace parents, so long common prefixes
// are stored once. An absent edge goes to the empty subset on either side.
function compareMachines(left,right){
 const specs=[finite(left),finite(right)]
 const alphabet=[...new Set(specs.flatMap(s=>s.alphabet||s.edges.map(e=>e.label).filter(x=>x!=='ε')))].sort()
 const [a,b]=specs.map(s=>execute.machine({...s,alphabet},'').subsets)
 const queue=[{x:0,y:0,parent:-1}],seen=new Set([0])
 let work=0
 for(let i=0;i<queue.length;i++){
  const {x,y}=queue[i]
  if(a[x].accepting!==b[y].accepting){
   const letters=[]
   for(let p=i;p>0;p=queue[p].parent)letters.push(queue[p].letter)
   return {equivalent:false,word:letters.reverse().join(''),left:a[x].accepting,right:b[y].accepting,visited:i+1}
  }
  for(let j=0;j<alphabet.length;j++){
   if(++work>1000000)throw RangeError('Product search exceeds one million transitions')
   const u=a[x].next[j],v=b[y].next[j],key=u*b.length+v
   if(seen.has(key))continue
   seen.add(key)
   queue.push({x:u,y:v,parent:i,letter:alphabet[j]})
  }
 }
 return {equivalent:true,word:null,visited:queue.length}
}
function withWord(source,word,times,id){
 if(typeof word!=='string')throw TypeError('Expected an input word')
 const block=embedded(source,id)
 compileMachine(block?.source??source)(word,times)
 const {start=0,end=source.length}=block||{}
 const body=require('./intent-network.cjs').replaceWord(source.slice(start,end),word,times)
 const edited=source.slice(0,start)+body+source.slice(end)
 if(block)require('./scene.cjs').parse(edited,true)
 const next=program(edited,id)
 if((next.query.word??next.query.args[0])!==word)throw Error('Could not locate machine input')
 return edited
}
module.exports={compileMachine,compareMachines,withWord}
