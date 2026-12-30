'use strict'
const {test}=require('node:test')
const assert=require('node:assert/strict')
const sdk=require('./index.cjs')
const {transform}=require('./synchronized.cjs')
const example=require('node:fs').readFileSync(__dirname+'/examples/tl/words/synchronize.dd','utf8')
const join=(left,right,shared)=>transform(left+';against();'+right+';synchronize('+JSON.stringify(shared)+')')
const one='graph();layer(A);layer(B);initial(A);final(B);A->B("x");nfa("")'

test('both pilots must be ready for the single launch event',()=>{
 const {source,observations}=transform(example)
 assert.equal(observations.accepted,true)
 assert.equal(observations.states.length,5)
 assert.equal(observations.transitions.filter(e=>e.side==='both').length,1)
 assert.equal(transform(source),null)
 const run=sdk.compileMachine(source)
 const words=['']
 for(let i=0;i<40;i++)for(const c of 'abs')words.push(words[i]+c)
 for(const w of words)assert.equal(run(w).accepted,w==='abs'||w==='bas',w)
})

test('the same symbol can be shared, private on either side, or blocked',()=>{
 const sync=sdk.compileMachine(join(one,one,'x').source)
 const shuffle=sdk.compileMachine(join(one,one,'').source)
 assert.equal(sync('x').accepted,true)
 assert.equal(sync('xx').accepted,false)
 assert.equal(shuffle('x').accepted,false)
 assert.equal(shuffle('xx').accepted,true)
 const idle='graph();layer(I);initial(I);final(I);nfa("")'
 assert.equal(sdk.compileMachine(join(one,idle,'x').source)('x').accepted,false)
 assert.equal(sdk.compileMachine(join(one,idle,'').source)('x').accepted,true)
})

test('silent cycles and multiple starts transfer to a different handshake',()=>{
 const left='graph();layer(A,B);layer(C,D);set(S,A,D);initial(S);final(C);A->B("ε");B->A("ε");B->C("x");C->C("y");nfa("xy")'
 const {source,observations}=join(left,one,'x')
 assert.deepEqual(observations.states[0].left,['A','B','D'])
 assert.doesNotMatch(source,/ε/)
 const reference='graph();layer(A);layer(B);initial(A);final(B);A->B("x");B->B("y");nfa("")'
 assert.equal(sdk.compareMachines(source,reference).equivalent,true)
 const empty=one.replace('"x"','"ε"')
 assert.equal(join(empty,empty,'').observations.accepted,true)
})

test('invalid inputs and excessive products fail before rendering',()=>{
 assert.throws(()=>join(one,one,'ε'),/excluding ε/)
 assert.throws(()=>join(one,one,'xx'),/distinct/)
 assert.throws(()=>join(one,one.replace('nfa','run'),'x'),/nfa/)
 assert.throws(()=>transform(one+';synchronize("")'),/against/)
 const count=c=>'graph();regex("'+c.repeat(8)+'");nfa("")'
 assert.throws(()=>join(count('x'),count('y'),''),/64 reachable/)
})

test('the authored program and editable output render alike',()=>{
 const lowered=sdk.lowerGraph(example)
 assert.equal(lowered.standalone,true)
 for(const theme of ['light','dark']){
  const frame=sdk.sampleDrawing(example,.5,{theme})
  assert.equal(frame.observations.layoutWarnings,undefined)
  assert.equal(frame.svg,sdk.sampleDrawing(lowered.source,.5,{theme}).svg)
 }
})
