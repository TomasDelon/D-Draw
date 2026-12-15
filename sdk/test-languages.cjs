const test=require('node:test'),assert=require('node:assert/strict')
const sdk=require('./index.cjs')
const stack='graph();layer(P);layer(Q);layer(F);initial(P);final(F);a:P->P("a,Z→AZ");b:P->P("a,A→AA");c:P->Q("b,A→ε");d:Q->Q("b,A→ε");e:Q->F("ε,Z→ε");stack("aabb","Z")'
const tape='graph();layer(S);layer(F);initial(S);final(F);x:S->S("1→1,R");y:S->F("_→1,S");tape("11")'
const run=s=>sdk.sampleDrawing(s,1).observations.walk
test('pushdown traces take silent moves, consume all input and reject invalid prefixes',()=>{
 const w=run(stack)
 assert.equal(w.accepted,true)
 assert.deepEqual(w.steps.map(s=>s.stack),['Z','AZ','AAZ','AZ','Z',''])
 assert.deepEqual(w.steps.map(s=>s.cursor),[0,1,2,3,4,4])
 for(const input of ['a','aaabb','aabbb','abba',''])assert.equal(run(stack.replace('aabb',input)).accepted,false)
 assert.throws(()=>run(stack.replace('a,Z','ε,A')),/deterministic/)
})
test('tape writes, negative addresses, cycles and step limits remain distinguishable',()=>{
 const w=run(tape)
 assert.equal(w.accepted,true)
 assert.deepEqual(w.steps.map(s=>s.head),[0,1,2,2])
 assert.equal(w.steps.at(-1).cells[2],'1')
 assert.equal(run(tape.replace('1,R','1,L')).steps.at(-1).cells[-1],'1')
 const loop='graph();layer(S);initial(S);S->S("_→_,S");tape("",5)'
 assert.equal(run(loop).stop,'cycle')
 const limited=run(loop.replace('_,S','_,R'))
 assert.equal(limited.stop,'limit')
 assert.equal(limited.accepted,null)
 assert.equal(limited.steps.length,6)
 assert.equal(run(tape.replace('11','0')).stop,'reject')
 assert.throws(()=>run(tape.replace('11")','11",999)')),/limit/)
})
const grammar='graph();rule(E,"E+E","x");parse("x+x+x",1)'
test('ambiguous derivations preserve distinct token spans and exact parse counts',()=>{
 const first=run(grammar),second=run(grammar.replace(',1)',',2)'))
 assert.equal(first.count,2)
 assert.equal(first.steps[0].form,'E')
 assert.equal(first.steps.at(-1).form,'x+x+x')
 assert.deepEqual(first.steps[1].span,[0,1])
 assert.deepEqual(second.steps[1].span,[0,3])
 assert.equal(first.steps.length,6)
 assert.equal(run(grammar.replace('x+x+x','x+x+x+x+x')).count,14)
 assert.throws(()=>run(grammar.replace(',1)',',3)')),/2 parse/)
 assert.throws(()=>run(grammar.replace('x+x+x','x++')),/No parse/)
 assert.throws(()=>run(grammar.replace('E+E','E')),/unit cycle/)
 assert.equal(run('graph();rule(S,"AB");rule(A,"a");rule(B,"b");parse("ab")').count,1)
})
const proof='graph();premise(A,"P");premise(B,"P→Q");infer(C,"Q","→E",A,B);infer(D,"Q∨R","∨I",C)'
test('proof dependency groups bind the exact premises without claiming validity',()=>{
 const w=run(proof)
 assert.equal(w.validity,'asserted')
 assert.deepEqual(w.steps.map(s=>s.states),[['A','B','C'],['C','D']])
 assert.equal(w.steps[0].rule,'→E')
 assert.equal(w.steps[1].conclusion,'D')
 assert.throws(()=>run(proof.replace('",C)','",D)')),/cycle/)
 assert.throws(()=>run(proof.replace(',A,B)',',A,X)')),/premise/)
})
test('recursive expansion reports a depth boundary separately from a terminal tree',()=>{
 const prefix='graph();rule(S,"AB");rule(A,"x");rule(B,"y");'
 const t=run(prefix+'expand(2)')
 assert.equal(t.stop,'terminal')
 assert.equal(t.steps.at(-1).form,'xy')
 const w=run(prefix.replace('"y"','"SB"')+'expand(3)')
 assert.equal(w.stop,'limit')
 assert.equal(w.steps.at(-1).form,'xABSB')
 assert.throws(()=>run('graph();rule(S,"SS");expand(8)'),/64/)
})
test('local edits preserve machine input, grammar rules and proof parent identity',()=>{
 const edit=(s,target,index,value)=>sdk.editDrawing(s,{op:'set-argument',target,index,value})
 assert.equal(edit(stack,'stack',0,'"ab"'),stack.replace('aabb','ab'))
 assert.equal(edit(grammar,'rule:E',1,'"x+E"').includes('x+E'),true)
 assert.deepEqual(sdk.inspectDrawing(proof,{target:'C'}).object.parents,['A','B'])
 assert.equal(edit(proof,'C',2,'"MP"'),proof.replace('→E','MP'))
})
test('the example stack language agrees with its definition through length six',()=>{
 for(let n=0;n<=6;n++)for(let v=0;v<2**n;v++){
  const word=Array.from({length:n},(_,i)=>v>>i&1?'a':'b').join('')
  const expected=n>0&&n%2===0&&word==='a'.repeat(n/2)+'b'.repeat(n/2)
  assert.equal(run(stack.replace('aabb',word)).accepted,expected,word)
 }
})
test('input windows scroll without discarding memory or splitting a tape transition',()=>{
 const s=tape.replace('"11"','"'+'1'.repeat(32)+'"')
 const last=sdk.sampleDrawing(s,1)
 assert.equal(last.observations.walk.steps.at(-1).head,32)
 assert.match(last.svg,/data-tape="32"/)
 assert.equal(Object.keys(last.observations.walk.steps.at(-1).cells).length,33)
})
