'use strict'
const assert=require('node:assert/strict')
const fs=require('node:fs')
const {transform}=require('./state-elimination.cjs')
const {compareMachines}=require('./machine-program.cjs')
const sdk=require('./index.cjs')
function example(name){
 const input=fs.readFileSync(__dirname+'/examples/tl/finite/'+name+'.dd','utf8')
 const {source,observations}=transform(input)
 assert.equal(transform(source),null)
 for(const theme of ['light','dark']){
  const frame=sdk.sampleDrawing(source,0,{theme})
  assert.equal(frame.observations.layoutWarnings,undefined,name)
  assert.match(frame.svg,/<svg/)
 }
 return observations
}
const bypass=example('bypass')
assert.equal(bypass.expression,null)
assert.deepEqual(bypass.remaining,['A','C'])
assert.deepEqual(bypass.steps[0].updates,[
 {from:'A',to:'C',before:'d',incoming:'a',outgoing:'c',bypass:'ab*c',after:'d|ab*c'}])
const arden=example('arden')
assert.equal(arden.expression,'r*')
assert.equal(arden.steps[0].solution,'r*')
assert.equal(arden.steps[0].guarantee,'unique')
const least=example('least')
assert.equal(least.steps[0].nullable,true)
assert.equal(least.steps[0].guarantee,'least')
assert.equal(least.steps[0].updates[0].after,'(ε|t)*z')
assert.equal(example('expression').expression,'(ab*c)*')

function check(input,order=''){
 const result=transform(input+';eliminate('+order+')').observations
 assert.equal(result.remaining.length,0)
 const pattern=result.expression
 const emitted=pattern==='∅'?'graph();layer(Q);initial(Q);nfa("")':'graph();regex("'+pattern+'");nfa("")'
 assert.equal(compareMachines(input,emitted).equivalent,true,pattern+' from '+input)
 return result
}
const single='graph();layer(A);initial(A);nfa("")'
assert.equal(check(single).expression,'∅')
assert.equal(check(single+';final(A)').expression,'ε')
assert.equal(check(single+';final(A);A->A("ε")').steps[0].guarantee,'least')
const collision=check('graph();layer(I,F);set(S,I,F);initial(S);final(I,F);I->F("ε");F->I("z");nfa("")')
assert.equal(collision.start,'I1')
assert.equal(collision.end,'F1')
const cycles='graph();layer(A);layer(B);initial(A);final(A,B);A->B("ε");B->A("ε");B->B("a");nfa("aa")'
const result=check(cycles,'B,A')
assert.equal(result.steps[1].nullable,true)

// Exhaust all two-state machines with an optional 0 and 1 on every ordered pair.
for(let mask=0;mask<256;mask++){
 const input=['graph()','layer(A)','layer(B)','initial(A)','final(B)','nfa("")']
 for(let i=0;i<8;i++)if(mask&(1<<i))
  input.push('e'+i+':'+(i&4?'B':'A')+'->'+(i&2?'B':'A')+'("'+(i&1)+'")')
 check(input.join(';'),mask%2?'A,B':'B,A')
}
assert.throws(()=>transform(single+';eliminate(A,A)'),/distinct/)
assert.throws(()=>transform(single+';equations(U)'),/declared/)
assert.throws(()=>transform(single+';A->A("+");eliminate()'),/letters/)
assert.throws(()=>transform('graph();layer(A);initial(A);equations()'),/nfa/)
assert.throws(()=>transform('graph();layer(a,b,c,d,e,f,g,h,i,j,k,l,m,n,o);initial(a);nfa("");equations()'),/14/)
console.log('PASS state elimination, Arden hypotheses and exhaustive binary two-state relations')
