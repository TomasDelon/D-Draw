const test=require('node:test'),assert=require('node:assert/strict')
const sdk=require('./index.cjs')
const sample=s=>sdk.sampleDrawing(s,0)
const path=(svg,id)=>svg.match(new RegExp('id="graph-edge-'+id+'"[^>]*><path d="([^"]+)"'))[1]
const label=(svg,id)=>svg.match(new RegExp('<text x="([-.0-9]+)" y="([-.0-9]+)"[^>]*id="graph-label-'+id+'"')).slice(1).map(Number)
const graph='graph();layout(compact);layer(A);layer(B);'
test('a pinned route reserves its own lane in both directions',()=>{
 const {svg}=sample(graph+'f:A->B("a",primary,solid,42);g:A->B("b");h:B->A("c")')
 const bends=['f','g','h'].map(id=>Number(path(svg,id).match(/Q[-.0-9]+ ([-.0-9]+)/)[1]))
 assert.equal(new Set(bends).size,3)
})
test('silent and consuming self transitions get distinct paths',()=>{
 const {svg}=sample(graph+'x:A->A("a");y:A->A("ε");z:A->A("b");w:A->B("c")')
 assert.equal(new Set(['x','y','z'].map(id=>path(svg,id))).size,3)
})
test('one local label placement preserves points and routes',()=>{
 const source=graph+'e:A->B("a");l:A->A("b")'
 const {svg,observations}=sample(source)
 const pinned=sample(source+';pin(e,.3,left,5)')
 assert.deepEqual(pinned.observations.nodes,observations.nodes)
 for(const name of ['e','l'])assert.equal(path(svg,name),path(pinned.svg,name))
 const [x,y]=label(pinned.svg,'e')
 assert.ok(x<253&&x>232&&y<150)
 assert.throws(()=>sample(source+';pin(e,1.5,left,3)'),/pin/)
 assert.throws(()=>sample(source+';pin(bad,.5,left,5)'),/edge/)
})
test('a crowded or clipped label names its edge in the public drawing audit',()=>{
 const crowded=graph+'e:A->B("'+ 'W'.repeat(48)+'");pin(e,.1,left,4)'
 const audit=sdk.auditDrawing(crowded,{phases:[0]})
 assert.ok(audit.warnings.some(w=>w.code==='graph-layout'&&w.ids.includes('e')))
 const loops=graph+'x:A->A("x",primary,solid,top);y:A->A("y",primary,solid,top)'
 assert.ok(sdk.auditDrawing(loops,{phases:[0]}).warnings.some(w=>w.code==='graph-layout'&&w.ids.includes('y')))
})
test('the same topology has three layouts and preserves authored edge identity on a label edit',()=>{
 const s='graph();layer(A);layer(B,C);p:A->B("4");q:A->C("7");selectEdge(p);'
 const results=['tree','circle','down'].map(layout=>sample(s+'layout('+layout+')'))
 for(const {observations,svg} of results){
  assert.deepEqual(observations.edges,results[0].observations.edges)
  assert.match(svg,/id="graph-edge-p" data-selected="true"/)
 }
 const edit=sample(graph+'x:A->B("2");y:A->B("3");selectEdge(y)')
 assert.match(edit.svg,/id="graph-edge-y" data-selected="true"/)
 const revised=sample(graph+'x:A->B("2");y:A->B("8");selectEdge(y)')
 assert.equal(path(revised.svg,'y'),path(edit.svg,'y'))
 assert.equal(revised.observations.edges.find(e=>e.selected).label,'8')
})
test('constrained layout reduces crossings without moving fixed vertices',()=>{
 const source='graph();layer(A,B,C);layer(D,E,F);A--D;B--F;C--E'
 const orig=sample(source),{observations:o}=sample(source+';arrange(A,B,C,D)')
 const at=(obj,id)=>obj.nodes.find(n=>n.id===id).at
 for(const id of 'ABCD')assert.deepEqual(at(o,id),at(orig.observations,id))
 assert.ok(at(o,'F')[1]<at(o,'E')[1])
 assert.equal(o.crossings.before,1)
 assert.equal(o.crossings.after,0)
 assert.throws(()=>sample(source+';arrange(Z)'),/Unknown/)
})
test('equal shortest paths choose a deterministic route with zero costs and reject negative edges',()=>{
 const s='graph();layer(A);layer(B,C);layer(D);A->B("0");A->C("0");B->D("1");C->D("1");shortest(A,D)'
 assert.deepEqual(sample(s).observations.walk.vertices,['A','B','D'])
 assert.deepEqual(sample(s.replace('B->D("1")','B->D("2")')).observations.walk.vertices,['A','C','D'])
 assert.throws(()=>sample(s.replace('"0"','"-1"')),/nonnegative/)
 assert.throws(()=>sample(s.replace('shortest(A,D)','shortest(D,A)')),/unreachable/)
})
test('the diamond lattice preserves every comparable pair and rejects cyclic orders',()=>{
 const s='graph();layer(O);layer(A,B);layer(I);O->A;O->B;A->I;B->I;O->I'
 const closure=edges=>{
  const seen=new Set()
  function visit(a,b){
   if(seen.has(a+b))return
   seen.add(a+b)
   for(const e of edges)if(e.from===b)visit(a,e.to)
  }
  for(const e of edges)visit(e.from,e.to)
  return seen
 }
 const reduced=sample(s+';hasse()').observations
 assert.equal(reduced.edges.length,4)
 assert.deepEqual(closure(reduced.edges),closure(sample(s).observations.edges))
 assert.throws(()=>sample(s+';I->O;hasse()'),/cycle/)
})
test('overlapping hyperedges preserve distinct membership via incidence vertices',()=>{
 const input='graph();layer(A,B,C,D);hyper(X,A,B,C);hyper(Y,B,C,D)'
 const o=sample(input).observations
 assert.equal(o.edges.length,6)
 assert.deepEqual(o.hyperedges,[{id:'X',members:['A','B','C']},{id:'Y',members:['B','C','D']}])
 assert.throws(()=>sample(input+';hyper(Z,A,A)'),/distinct/)
 assert.throws(()=>sample(input+';hyper(Z,X,B)'),/vertex/)
})
