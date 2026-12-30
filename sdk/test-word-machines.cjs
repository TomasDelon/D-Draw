'use strict'
const assert=require('node:assert/strict')
const fs=require('node:fs')
const sdk=require('./index.cjs')
const {transform}=require('./word-machines.cjs')
const example=name=>fs.readFileSync(__dirname+'/examples/tl/words/'+name+'.dd','utf8').trim()
for(const name of ['tokens','borders','proposal','producer','choice']){
 const source=example(name)
 for(const theme of ['light','dark']){
  const frame=sdk.sampleDrawing(source,.5,{theme})
  assert.equal(frame.observations.layoutWarnings,undefined,name)
  if(['tokens','borders','proposal'].includes(name)){
   const lowered=sdk.lowerGraph(source)
   assert.equal(frame.svg,sdk.sampleDrawing(lowered.source,.5,{theme}).svg)
  }
 }
}
const scan=input=>transform('graph();'+input).observations
const borders=sdk.sampleDrawing(example('borders'),0).observations
assert.deepEqual(borders.failure,[0,0,0,1])
assert.deepEqual(borders.matches,[1,3])
assert.deepEqual(borders.steps[4].fallback,[1])
const words=['']
for(let i=0;i<31;i++)for(const c of 'ab')words.push(words[i]+c)
for(const pattern of words.slice(1)){
 const result=transform('graph();kmp("'+pattern+'","abba")')
 const run=require('./machine-program.cjs').compileMachine(result.source)
 for(const word of words)assert.equal(run(word).accepted,word.endsWith(pattern))
 const {matches}=scan('kmp("'+pattern+'","ababaaaba")')
 assert.deepEqual(matches,[...Array(9).keys()].filter(i=>'ababaaaba'.startsWith(pattern,i)))
}
const {tokens}=sdk.sampleDrawing(example('tokens'),0).observations
assert.deepEqual(tokens.map(t=>[t.name,t.lexeme,t.start,t.end]),[
 ['If','if',0,2],['Count','12',2,4],['Name','ifx',4,7]])
assert.deepEqual(tokens[0].candidates,[{name:'If',end:2},{name:'Name',end:2}])
assert.equal(scan('lexer("aab");token(A,"a+")').errorOffset,2)
assert.equal(scan('lexer("");token(A,"a+")').accepted,true)
assert.throws(()=>scan('lexer("a");token(A,"a*")'),/empty word/)
assert.throws(()=>scan('lexer("a");token(A,"a");token(A,"b")'),/distinct/)
assert.throws(()=>scan('kmp("","b")'),/nonempty/)
assert.throws(()=>scan('kmp("abc","defghi")'),/eight/)
assert.equal(transform('graph();layer(A)'),null)
console.log('PASS all binary patterns and inputs to length five, maximal munch and declaration priority')
