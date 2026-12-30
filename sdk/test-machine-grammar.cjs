'use strict'
const assert=require('node:assert/strict')
const {transform}=require('./machine-grammar.cjs')
const regular=require('./regular-grammar.cjs')
const {compareMachines,compileMachine}=require('./machine-program.cjs')

function roundTrip(input){
 const {source,observations:{machineGrammar:info}}=transform(input+';toGrammar()')
 assert.equal(transform(source),null)
 const machine=regular.transform(source)
 assert.equal(machine.observations.regularGrammar.accepted,info.accepted)
 assert.equal(compareMachines(input,machine.source).equivalent,true,input)
 const a=compileMachine(input),b=compileMachine(machine.source)
 const words=['']
 for(let i=0;i<31;i++)for(const c of '01')words.push(words[i]+c)
 for(const word of words)assert.equal(a(word).accepted,b(word).accepted,input+' on '+word)
 return info
}
const cyclic=`graph();layer(A,B);layer(C,D);set(I,A,B);initial(I);final(C,D)
A->B("ε"); B->A("ε"); B->C("ε"); C->D("1"); D->C("0"); D->D("0")
alphabet("01");nfa("10")`
const multi=roundTrip(cyclic)
assert.equal(multi.start,'Start')
assert.deepEqual(multi.productions.slice(0,2).map(p=>p.origin.initial),['A','B'])
assert.equal(multi.accepted,true)
const duplicate=roundTrip(`graph();layer(A);layer(B);layer(C);initial(B);final(A)
x:B->A("0");y:B->A("0");B->C("1");alphabet("01");nfa("1")`)
assert.equal(duplicate.start,'Q1')
assert.deepEqual(duplicate.productions[0].origin.edges,['x','y'])
assert.deepEqual(duplicate.productions.at(-1).origin,{dead:'C'})
assert.equal(duplicate.accepted,false)
const empty='graph();layer(X);initial(X);alphabet("01");nfa("")'
assert.equal(roundTrip(empty).accepted,false)
assert.equal(roundTrip(empty.replace('initial','final(X);initial')).accepted,true)
roundTrip('graph();regex("0*1");alphabet("01");nfa("001")')
const apply=s=>transform(s+';toGrammar()')
assert.throws(()=>apply(empty.replace('alphabet("01");nfa','run')),/nfa/)
assert.throws(()=>apply('graph();layer(A);initial(A);A->A("A");nfa("")'),/uppercase/)
assert.throws(()=>apply(empty.replace('""','"'+ '0'.repeat(21)+'"')),/20 symbols/)
assert.throws(()=>apply('graph();layer(A);initial(A);'+[...'0123456789abcdefghijklmnopqrstuvw'].map(c=>'t'+c+':A->A("'+c+'")').join(';')+';nfa("")'),/32 productions/)
console.log('PASS machine grammar provenance, language equivalence and bounds')
