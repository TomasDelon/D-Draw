'use strict'
const {test}=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const sdk=require('./index.cjs')
const {parseGraph}=require('./graph.cjs')
const catalog=require('./examples/atelier/automata/catalog.json')
const source=id=>fs.readFileSync(__dirname+'/examples/atelier/automata/'+id+'.dd','utf8')
const edit=(s,word)=>sdk.editDrawing(s,{op:'set-word',value:word})
const phases=(s,steps)=>steps.map((_,i)=>sdk.sampleDrawing(s,(i+.5)/steps.length))

test('a closure has its own frame, preserves the cursor and terminates through a silent cycle',()=>{
 const s=String.raw`graph();mathjax();layer(A,B);layer(C);set(I,A,B);initial(I);final(C);
 A->C("\varepsilon");C->A("\epsilon");B->B("x");B->C("x");nfa("xy");trace()`
 const {walk}=parseGraph(s)
 assert.deepEqual(walk.steps.map(({cursor,symbol,states,edges})=>[cursor,symbol,states,edges]),[
  [0,null,['A','B'],[]],
  [0,'ε',['A','B','C'],['A-C','C-A']],
  [1,'x',['B','C'],['B-B','B-C']],
  [1,'ε',['A','B','C'],['C-A','A-C']],
  [2,'y',[],[]]
 ])
 assert.equal(walk.steps.at(-1).stop,'reject')
 const old=parseGraph(s.replace('trace()','')).walk
 assert.deepEqual(walk.subsets,old.subsets)
 assert.deepEqual(walk.classes,old.classes)
 for(const [cursor,stable] of old.steps.entries()){
  const group=walk.steps.filter(step=>step.cursor===cursor)
  assert.deepEqual(group.at(-1).states,stable.states)
  assert.deepEqual(group.flatMap(step=>step.edges),stable.edges)
 }
 const empty=edit(s,'')
 const {svg,observations}=sdk.sampleDrawing(empty,1)
 assert.equal(observations.configuration.stop,'accept')
 assert.equal(observations.cursor,0)
 assert.match(svg,/data-prefix="0" data-part="1"/)
})

test('the trace uses the executable alphabet and retains named edges',()=>{
 const s=String.raw`graph();mathjax();layer(A);layer(B);initial(A);final(B);e:A->B("a");tex(e,"a_{1}");run("a");trace()`
 const {svg,observations:o}=sdk.sampleDrawing(s,1)
 assert.equal(o.configuration.symbol,'a')
 assert.deepEqual(o.activeEdges,['e'])
 assert.match(svg,/data-current-edge="e"/)
 assert.equal(o.cursor,1)
 assert.equal(o.walk.accepted,true)
 for(const bad of [s+';table()',s+';trace()',s.replace('trace()','trace(2)'),s.replace('mathjax()','').replace('tex(e,"a_{1}");',''),s.replace('run("a")','bfs(A)'),s.replace('run("a")','nfa("a");subsets()')])
  assert.throws(()=>parseGraph(bad),/trace/)
})

test('generated machines and literal underscores use the same trace',()=>{
 const regex='graph();mathjax();regex("(a|b)*abb");nfa("aabb");trace()'
 const result=sdk.sampleDrawing(regex,1).observations
 assert.equal(result.cursor,4)
 assert.equal(result.configuration.stop,'accept')
 const s=String.raw`graph();mathjax();layer(P);layer(Q);initial(P);final(Q);P->Q("\_,\_\to A\_");stack("_","_");trace()`
 const {configuration}=sdk.sampleDrawing(s,1).observations
 assert.equal(configuration.symbol,'_')
 assert.equal(configuration.stack,'A_')
 assert.equal(configuration.stop,'accept')
})

test('long stacks retain exact contents and distinguish halting outcomes',()=>{
 const s=source('double-block')
 const short=edit(s,'aabbb')
 assert.equal(short,s.replace('"aabbbb"','"aabbb"'))
 assert.equal(parseGraph(short).walk.steps.at(-1).stack,'AZ')
 for(let n=1;n<=21;n++)for(const delta of [-1,0,1]){
  const word='a'.repeat(n)+'b'.repeat(2*n+delta)
  const {walk}=parseGraph(s.replace('aabbbb',word))
  assert.equal(walk.accepted,delta===0,word)
 }
 const long=edit(s.replace('"Z")','"Z",96)'),'a'.repeat(21)+'b'.repeat(42))
 const {svg,observations}=sdk.sampleDrawing(long,21.5/65)
 assert.equal(observations.configuration.stack,'A'.repeat(42)+'Z')
 assert.match(svg,/data-mml-node="msup"/)
 assert.match(svg,/data-prefix="63" data-part="64"/)
 const halted=sdk.sampleDrawing(edit(s,'abbb'),1)
 assert.equal(halted.observations.cursor,3)
 assert.equal(halted.observations.configuration.stop,'reject')
 assert.match(halted.svg,/data-prefix="4" data-part="4"/)
 const cycle='graph();mathjax();layer(P);initial(P);P->P("ε,Z→Z");stack("","Z",2);trace()'
 for(const [src,stop] of [[cycle,'cycle'],[cycle.replace('→Z','→ZZ'),'limit']]){
  const r=sdk.sampleDrawing(src,1)
  assert.equal(r.observations.walk.accepted,null)
  assert.equal(r.observations.configuration.stop,stop)
  assert.match(r.svg,new RegExp('data-stop="'+stop+'"'))
 }
})

const buffer=w=>{
 if(!/^[ab]*c$/.test(w))return false
 let n=0
 for(const event of w.slice(0,-1)){
  n+=event==='a'?1:-1
  if(n<0||n>2)return false
 }
 return n===0
}
const cases={
 'bounded-buffer':['abc',buffer,'aaabbbc'],
 'silent-pairs':['ab',w=>/^(aa)*b$/.test(w),'aaab'],
 'binary-parity':['01',w=>!w.endsWith('1'),'010100'],
 'binary-remainders':['01',w=>Number.parseInt('0'+w,2)%3===0,'010100'],
 'penultimate-letter':['ab',w=>w.at(-2)==='a','abaabbb'],
 'silent-fork':['ab',w=>/^(a*b|b*a)$/.test(w),'aabb'],
 'silent-chain':['abc',w=>/^a*b*c*$/.test(w),'aabc'],
 'double-block':['ab',w=>w.length>0&&w.length%3===0&&w==='a'.repeat(w.length/3)+'b'.repeat(2*w.length/3),'aabbb']
}
for(const {id,sourceFile} of catalog){
 if(id!=='reset-window')test(id+' agrees with its language through length five and changes outcome on a word edit',()=>{
  assert.equal(sourceFile,id+'.dd')
  const s=source(id),{walk}=parseGraph(s)
  const [alphabet,accepts,other]=cases[id]
  assert.equal(accepts(walk.word),walk.accepted)
  assert.equal(parseGraph(edit(s,other)).walk.accepted,!walk.accepted)
  const words=['']
  for(const w of words){
   const variant=s.replace('"'+walk.word+'"','"'+w+'"')
   assert.equal(parseGraph(variant).walk.accepted,accepts(w),w)
   if(w.length<5)for(const symbol of alphabet)words.push(w+symbol)
  }
 })
 test(id+' replays byte-for-byte, with a matching overlay at every step',()=>{
  const s=source(id)
  const {artifact,manifest}=sdk.createRevision(s,{theme:'dark',format:'interactive-svg'})
  assert.equal(sdk.rebuildRevision(manifest).artifact,artifact)
  assert.equal(sdk.recoverRevision(sdk.shareRevision(manifest,artifact)).manifest.source.input,s)
  assert.doesNotMatch(artifact,/<text|foreignObject|#(?:73c6af|82b7e5)|NaN|Infinity/)
  const ids=[...artifact.matchAll(/ id="([^"]+)"/g)].map(m=>m[1])
  assert.equal(ids.length,new Set(ids).size)
  for(const [,key] of artifact.matchAll(/href="#([^"]+)"/g))assert.ok(ids.includes(key))
  const {steps}=parseGraph(s).walk
  assert.deepEqual(sdk.inspectDrawing(s,{details:true}).motion.constraints.step.states,steps)
  for(const [i,{svg,observations:o}] of phases(s,steps).entries()){
   assert.equal(o.layoutWarnings,undefined)
   assert.equal(o.step,i)
   assert.deepEqual(o.configuration,steps[i])
   assert.equal(o.cursor,steps[i].cursor)
   assert.deepEqual([...svg.matchAll(/data-current-state="([^"]+)"/g)].map(m=>m[1]),steps[i].states)
   assert.deepEqual([...svg.matchAll(/data-current-edge="([^"]+)"/g)].map(m=>m[1]),steps[i].edges)
  }
  for(const format of ['static-svg','animated-svg']){
   const {artifact,manifest}=sdk.createRevision(s,{theme:'light',format})
   assert.equal(sdk.rebuildRevision(manifest).artifact,artifact)
   assert.doesNotMatch(artifact,/<script/)
  }
 })
}
