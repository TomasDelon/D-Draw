const sdk=require('./index.cjs')
const assert=require('node:assert/strict'),test=require('node:test')
const sample=s=>sdk.sampleDrawing('graph();'+s,0).observations
const diagram='layer(A);layer(B,C);layer(D);f:A->B("f");g:B->D("g");p:A->C("p");q:C->D("q");commutes("f g","p q")'
const maps=';members(A,a,b);members(B,u,v);members(C,j,k);members(D,x,y);map(f,v,u);map(g,x,y);map(p,j,k);map(q,y,x)'
test('parallel composites carry a certificate or a concrete counterexample',()=>{
 assert.equal(sample(diagram).comparison.status,'asserted')
 const proof=sample(diagram+maps).comparison
 assert.equal(proof.status,'verified')
 assert.deepEqual(proof.left.values,['y','x'])
 assert.deepEqual(sample(diagram+maps.replace('q,y,x','q,x,x')).comparison.counterexample,{input:'a',left:'y',right:'x'})
 assert.throws(()=>sample(diagram.replace('f g','g f')),/compose/)
 assert.throws(()=>sample(diagram.replace('f g','g')),/parallel/)
 assert.throws(()=>sample(diagram+maps.replace('v,u','v,z')),/codomain/)
 assert.throws(()=>sample(diagram+maps.replace(';map(p,j,k)','')),/Missing map/)
})
test('set membership follows deduplicated union, difference and intersection',()=>{
 const s='members(A,1,2,3);members(B,2,3,4);difference(D,A,B);overlap(I,A,B);union(U,A,B);incidence()'
 const o=sample(s)
 assert.deepEqual(o.sets.D,['1'])
 assert.deepEqual(o.sets.I,['2','3'])
 assert.deepEqual(o.sets.U,['1','2','3','4'])
 assert.equal(o.edges.length,13)
 assert.throws(()=>sample('difference(A,B,C);difference(B,A,C);members(C,1);incidence()'),/cycle/)
})
test('formulas link tree truth to every assignment, including unary interpretations',()=>{
 const t=sample('truth("P -> Q")').walk
 assert.deepEqual(t.steps.map(s=>s.value),[true,true,false,true])
 const s='members(U,a,b,c);members(P,a,b);members(Q,b,c);'
 const f=sample(s+'forall(U,"P -> Q")').walk
 assert.equal(f.value,false)
 assert.deepEqual(f.steps.map(s=>s.element),['a','b','c'])
 assert.deepEqual(f.steps.map(s=>s.value),[false,true,true])
 assert.equal(sample(s+'exists(U,"P & !Q")').walk.value,true)
 assert.equal(sample('truth("!(P & Q) -> (!P | !Q)")').walk.steps.every(s=>s.value),true)
 assert.throws(()=>sample('members(U,a);members(P,b);forall(U,"P")'),/universe/)
 assert.throws(()=>sample('truth("P ! Q")'),/formula/)
})
test('edits recompute path equality and renames preserve set membership',()=>{
 const source='graph();'+diagram+maps
 const edit=sdk.editDrawing(source,{op:'set-argument',target:'map:q',index:1,value:'x'})
 assert.equal(sdk.sampleDrawing(edit,0).observations.comparison.status,'refuted')
 const renamed=sdk.editDrawing(source,{op:'rename',target:'B',id:'Z'})
 assert.match(renamed,/members\(Z,u,v\)/)
 assert.equal(sdk.sampleDrawing(renamed,0).observations.comparison.status,'verified')
})
