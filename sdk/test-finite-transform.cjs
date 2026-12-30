'use strict'
const assert=require('node:assert/strict')
const fs=require('node:fs')
const {transform}=require('./finite-transform.cjs')
const {parseGraph}=require('./graph.cjs')
const {compileMachine,compareMachines}=require('./machine-program.cjs')
const sdk=require('./index.cjs')
const example=name=>fs.readFileSync(__dirname+'/examples/tl/finite/'+name+'.dd','utf8')
const apply=(graph,op)=>transform(graph+';'+op+'()')
const executes=source=>{
 const run=compileMachine(source)
 return word=>run(word).accepted
}
const words=['']
for(let i=0;i<31;i++)for(const c of '01')words.push(words[i]+c)

for(const name of ['closure','subsets','complete','complement','quotient','trim','reverse','period','product','concat','union']){
 const input=example(name)
 const {source,observations}=transform(input)
 assert.equal(transform(source),null)
 assert.equal(compileMachine(source)().accepted,name!=='complete')
 assert.equal(observations.accepted,name!=='complete')
 assert.deepEqual(JSON.parse(JSON.stringify(observations)),observations)
 for(const theme of ['light','dark']){
  const frame=sdk.sampleDrawing(source,.5,{theme})
  assert.equal(frame.observations.layoutWarnings,undefined,name)
  assert.match(frame.svg,/data-current-state/)
  for(const format of ['interactive-svg','animated-svg'])
   assert.match(sdk.generateDiagram(source,{theme,format}).svg,/<svg/)
 }
}

const cyclic=`graph();layer(A,B);layer(C,D);set(I,A,B);initial(I);final(C,D)
A->B("ε"); B->A("ε"); B->C("ε"); C->D("1"); D->C("0"); D->D("0")
alphabet("01");nfa("10")`
const dead='graph();layer(Sink);layer(U);initial(Sink);final(U);Sink->Sink("1");alphabet("01");nfa("")'
const none='graph();layer(X);initial(X);alphabet("01");nfa("")'
const full='graph();layer(A);initial(A);final(A);x:A->A("1");y:A->A("0");alphabet("01");run("11")'
const finite='graph();layer(A);layer(B);layer(C);initial(A);final(C);A->B("0");B->C("1");alphabet("01");nfa("01")'
const pattern='graph();regex("0*1");alphabet("01");nfa("01")'
for(const input of [cyclic,dead,none,full,finite,pattern]){
 for(const op of ['eliminateEpsilon','trim','determinize','quotient']){
  const {source}=apply(input,op)
  assert.equal(compareMachines(input,source).equivalent,true,op+' on '+input)
 }
 const accepts=executes(input)
 const complement=executes(apply(input,'complement').source)
 const reverse=executes(apply(input,'reverse').source)
 const star=executes(apply(input,'star').source)
 const repeated=word=>!word||[...word].some((_,i)=>accepts(word.slice(0,i+1))&&repeated(word.slice(i+1)))
 for(const word of words){
  assert.equal(complement(word),!accepts(word))
  assert.equal(reverse(word),accepts([...word].reverse().join('')))
  assert.equal(star(word),repeated(word))
 }
}
for(const input of [dead,full,finite,none]){
 const {source}=apply(input,'complete')
 assert.equal(compareMachines(input,source).equivalent,true)
 assert.equal(apply(source,'complete').observations.sink,null)
}
assert.equal(apply(dead,'complete').observations.sink,'Sink1')
assert.deepEqual(apply(dead,'trim').observations.useful,[])
assert.equal(apply(dead,'trim').observations.witness,null)
assert.equal(apply(cyclic,'trim').observations.witness,'')
assert.equal(apply(finite,'trim').observations.witness,'01')
assert.deepEqual(apply(cyclic,'eliminateEpsilon').observations.closures[0],
 {id:'A',states:['A','B','C'],next:[[],['D']]})
assert.equal(parseGraph(apply(cyclic,'eliminateEpsilon').source).edges.some(e=>e.label==='ε'),false)
const quotient=apply(finite,'quotient').observations
assert.deepEqual(quotient.partitions.map(groups=>groups.length),[2,3,4])
assert.deepEqual(transform(example('quotient')).observations.states.map(s=>s.members),[[['A'],['C']],[['B'],['D']]])
const left=executes(cyclic),right=executes(pattern)
for(const operation of ['product(and)','product(or)','product(xor)','product(difference)','combine(concat)','combine(union)']){
 const run=executes(transform(cyclic+';against();'+pattern+';'+operation).source)
 for(const word of words){
  const a=left(word),b=right(word)
  const split=[...word,''].some((_,i)=>left(word.slice(0,i))&&right(word.slice(i)))
  const expected={and:a&&b,or:a||b,xor:a!==b,difference:a&&!b,concat:split,union:a||b}
  assert.equal(run(word),expected[/\((\w+)\)/.exec(operation)[1]],operation+' '+word)
 }
}
const underscore=String.raw`graph();mathjax();layer(A);initial(A);final(A);A->A("\_");nfa("_");trace()`
for(const op of ['trim','reverse','star','eliminateEpsilon'])assert.equal(apply(underscore,op).observations.accepted,true)
const empty='graph();layer(A);initial(A);final(A);nfa("")'
assert.equal(compileMachine(apply(empty,'quotient').source)().accepted,true)
assert.throws(()=>apply(cyclic,'complete'),/deterministic/)
assert.throws(()=>apply('graph();layer(A);initial(A)','trim'),/nfa/)
assert.throws(()=>transform(full+';product(and)'),/against/)
assert.throws(()=>transform(full+';product(eval)'),/Invalid argument/)
assert.throws(()=>transform(full+';trim(foo)'),/Invalid argument/)
assert.deepEqual(transform(example('closure')).observations.closures[0].states,['A','B'])
assert.equal(transform(full+';title("a;against();b");against();'+full+';product(and)').observations.accepted,true)
assert.equal(transform('graph();layer(A);title("x;trim()")'),null)
console.log('PASS finite transformations, relations, provenance and eleven examples in both themes')
