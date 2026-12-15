const test=require('node:test'),assert=require('node:assert/strict'),sdk=require('./index.cjs')
const sample=(s,t=1)=>sdk.sampleDrawing(s,t).observations
const graph='graph();layer(A);layer(B,C);layer(D);A--B("4");A--C("0");B--D("2");C--D("1");B--C("2");'
test('discovery and spanning tree snapshots retain original edge identities',()=>{
 assert.deepEqual(sample(graph+'bfs(A)').walk.vertices,['A','B','C','D'])
 assert.deepEqual(sample(graph+'dfs(A)').walk.vertices,['A','B','D','C'])
 assert.equal(sample(graph+'spanning()').walk.cost,3)
 assert.equal(sample(graph+'spanning()').activeEdges.length,3)
 assert.equal(sample(graph+'shortest(A,D)').walk.cost,1)
 assert.throws(()=>sample(graph+'layer(E);spanning()'),/disconnect/)
})
const machine='graph();layer(A);layer(B);layer(C);initial(A);final(C);A->B("ε");B->A("ε");B->B("a");B->C("a");'
test('silent cycles terminate and consuming steps expose every reachable state',()=>{
 const s=machine+'alphabet("ab");nfa("ab")'
 assert.deepEqual(sample(s,0).activeStates,['A','B'])
 assert.deepEqual(sample(s,.4).activeStates,['A','B','C'])
 assert.deepEqual(sample(s).activeStates,[])
 assert.equal(sample(s).walk.accepted,false)
 assert.equal(sample(machine+'nfa("a")').walk.accepted,true)
 assert.equal(sample(s).walk.subsets.length,3)
 assert.throws(()=>sample(machine+'alphabet("a");nfa("b")'),/alphabet/)
 assert.throws(()=>sample('graph();layer(A);initial(A);A->A("a");alphabet("ab");run("a")'),/Missing transition/)
})
test('conservation, minimum cut and augmenting path reassignment',()=>{
 const f=sample('graph();layer(A);layer(B,C);layer(D);A->B("3");A->C("2");B->C("1");B->D("2");C->D("3");flow(A,D)')
 assert.equal(f.walk.value,5)
 assert.equal(f.walk.cutCapacity,5)
 assert.deepEqual(f.walk.balance,{A:-5,B:0,C:0,D:5})
 const m=sample('graph();layer(A,B);layer(C,D);A--C;A--D;B--C;matching()')
 assert.equal(m.activeEdges.length,2)
 assert.equal(m.walk.steps.at(-1).path.length,3)
})
test('subset transitions and minimized classes agree on all words through length five',()=>{
 const s=machine+'alphabet("ab");nfa("")'
 const {subsets,classes}=sample(s).walk
 const run=(i,w)=>[...w].reduce((j,c)=>subsets[j].next[c==='a'?0:1],i)
 const words=['']
 for(const w of words)if(w.length<5)words.push(w+'a',w+'b')
 for(const w of words)assert.equal(subsets[run(0,w)].accepting,/^a+$/.test(w))
 const signature=i=>words.map(w=>+subsets[run(i,w)].accepting).join('')
 for(const i of subsets.keys())for(const j of subsets.keys())assert.equal(classes[i]===classes[j],signature(i)===signature(j))
})
test('all graph algorithms render and recover in three formats',()=>{
 for(const s of [graph+'bfs(A)',graph+'dfs(A)',graph+'spanning()',machine+'nfa("aa")','graph();layer(A);layer(B);A->B("4");flow(A,B)','graph();layer(A);layer(B);A--B;matching()']){
  for(const format of ['static-svg','interactive-svg','animated-svg']){
   const r=sdk.createRevision(s,{format})
   assert.equal(sdk.rebuildRevision(r.manifest).artifact,r.artifact)
   if(format==='animated-svg')assert.doesNotMatch(r.artifact,/<script/)
  }
 }
})
