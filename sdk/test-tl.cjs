'use strict'
const {test}=require('node:test')
const assert=require('node:assert/strict')
const sdk=require('./index.cjs')
const fs=require('node:fs')
for(const name of fs.readdirSync(__dirname+'/examples/tl/grammar')){
 const source=fs.readFileSync(__dirname+'/examples/tl/grammar/'+name,'utf8').trim()
 if(!/(firstFollow|directors|useful|cnf|leftFactor|removeLeftRecursion|predict|cyk)\(/.test(source))continue
 test(name+' uses editable scene geometry',()=>{
  const lower=sdk.lowerGraph(source)
  const {svg,observations}=sdk.sampleDrawing(source,0)
  assert.ok(observations.grammar.kind)
  assert.equal(svg,sdk.sampleDrawing(lower.source,0).svg)
  assert.doesNotMatch(svg,/<text|NaN|Infinity/)
  const r=sdk.createRevision(source,{format:'interactive-svg'})
  assert.equal(sdk.rebuildRevision(r.manifest).artifact,r.artifact)
 })
}
test('a shared yield can have different child spans under the same production',()=>{
 const s='graph();rule(E,"E + E","n");compareTrees("n + n + n",1,2)'
 const r=sdk.sampleDrawing(s,0).observations.comparison
 assert.deepEqual(r.span,[0,5])
 assert.deepEqual(r.trees.map(t=>t.nodes.filter(n=>!n.children.length).map(n=>n.label)),[r.word,r.word])
 for(const bad of ['1,1','0,2','2,0','1,9007199254740993'])assert.throws(()=>sdk.sampleDrawing(s.replace('1,2',bad),0),/distinct/)
})
test('unvisited SLR conflicts are separate from trace controls',()=>{
 const s='graph();rule(E,"E+E","x");slr("x")'
 const {source,observations:{slr}}=sdk.lowerGraph(s)
 assert.equal(slr.accepted,true)
 assert.equal(slr.slr1,false)
 assert.equal(source.match(/onClick/g).length,slr.steps.length)
})
test('literal quote and backslash transitions stay grammar data',()=>{
 for(const x of ['"','\\']){
  const s='graph();layer(A);initial(A);final(A);A->A('+JSON.stringify(x)+');nfa("");toGrammar()'
  const {machineGrammar}=sdk.sampleDrawing(s,0).observations
  assert.equal(machineGrammar.productions[0].rhs[0],x)
 }
})
