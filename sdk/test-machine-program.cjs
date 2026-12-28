'use strict'
const {test}=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const sdk=require('./index.cjs')
const file=id=>__dirname+'/examples/atelier/automata/'+id+'.dd'
const read=id=>fs.readFileSync(file(id),'utf8')
const parity=read('binary-parity'),third=read('binary-remainders')
const penultimate=read('penultimate-letter')
const silent=read('silent-chain')
const all=require('./examples/atelier/automata/catalog.json')
test('headless state transitions and stops are exactly those behind every illustrated trace',()=>{
 for(const {id} of all){
  const source=read(id),run=sdk.compileMachine(source)
  const {walk}=sdk.sampleDrawing(source,1).observations
  const headless=run()
  assert.equal(headless.accepted,walk.accepted,id)
  assert.deepEqual(headless.steps,walk.steps,id)
  headless.steps.pop()
  assert.deepEqual(run().steps,walk.steps,id+' must own its results')
 }
})
test('new words reuse declarations without editing TeX, labels or example words',()=>{
 const mod=sdk.compileMachine(third),binary=sdk.compileMachine(parity)
 for(let i=0;i<512;i++){
  const w=i.toString(2)
  assert.equal(mod(w).accepted,i%3===0)
  assert.equal(binary(w).accepted,i%2===0)
 }
 assert.equal(binary('').accepted,true)
 assert.equal(sdk.compileMachine(silent)('aabccc').accepted,true)
 assert.equal(sdk.compileMachine(silent)('ca').accepted,false)
 assert.equal(sdk.compileMachine(penultimate)('ab').accepted,true)
 assert.throws(()=>binary('2'),/alphabet/)
 assert.throws(()=>binary('ε'))
 assert.throws(()=>binary('0'.repeat(65)))
 assert.throws(()=>binary(101))
 assert.throws(()=>binary('1',[2]))
 assert.throws(()=>sdk.compileMachine('graph();layer(a);layer(b);a->b("w")'))
})
test('clocks, stacks and counters preserve model limits and distinguish blocked moves',()=>{
 const timed=sdk.compileMachine(read('reset-window'))
 assert.equal(timed('ab',[1,3]).accepted,true)
 assert.equal(timed('ab',[1,5]).accepted,false)
 assert.throws(()=>timed('ab'))
 assert.throws(()=>timed('ab',[1,0]))
 assert.throws(()=>timed('ab',[0,1.1234]))
 assert.equal(sdk.compileMachine(read('double-block'))('aabbb').accepted,false)
 assert.equal(sdk.compileMachine(read('bounded-buffer'))('abc').accepted,true)
 assert.equal(sdk.compileMachine(read('bounded-buffer'))('aabbc').accepted,true)
 assert.equal(sdk.compileMachine(read('bounded-buffer'))('aaabbbc').accepted,false)
})
test('product search returns a shortest distinguishing word including the empty word',()=>{
 const compare=sdk.compareMachines
 const a=compare(parity,third)
 assert.equal(a.equivalent,false)
 assert.equal(a.word,'10')
 assert.equal(a.left,true)
 assert.equal(a.right,false)
 assert.equal(compare(parity,parity.replace('final(E)','final(O)')).word,'')
 const second=parity.replace('run("010101")','nfa("000")')
 assert.equal(compare(parity,second).equivalent,true)
 const b=compare(silent,'graph();regex("a*b*c*");nfa("")')
 assert.equal(b.equivalent,true)
 assert.equal(b.word,null)
 assert.equal(compare(silent,'graph();regex("a*b*d*");nfa("")').word,'c')
 assert.throws(()=>compare(parity,read('bounded-buffer')),/finite/)
 assert.throws(()=>compare(parity,read('reset-window')),/finite/)
})
test('CLI queries use the exact same sources and never emit SVG',()=>{
 const run=(...args)=>JSON.parse(require('node:child_process').execFileSync(process.execPath,[__dirname+'/generate-cli.cjs',...args],{stdio:'pipe'}))
 assert.equal(run('run',file('binary-parity'),'--word','11').accepted,false)
 assert.equal(run('run',file('reset-window'),'--word','ab','--times','1,3').accepted,true)
 assert.equal(run('run',file('binary-parity'),'--word','').accepted,true)
 assert.equal(run('compare',file('binary-parity'),file('binary-remainders')).word,'10')
})
test('a witness becomes a portable interactive revision by changing only the executed input',()=>{
 const {word}=sdk.compareMachines(parity,third)
 for(const source of [third,parity]){
  const edited=sdk.withWord(source,word)
  assert.equal(edited,source.replace('run("010101")','run("10")'))
  const {manifest,artifact}=sdk.createRevision(edited,{format:'interactive-svg',theme:'dark'})
  assert.equal(sdk.rebuildRevision(manifest).artifact,artifact)
  assert.deepEqual(sdk.sampleDrawing(edited,1).observations.walk.steps,sdk.compileMachine(source)(word).steps)
 }
 const timed=read('reset-window')
 assert.equal(sdk.withWord(timed,'ab',[1,3.04]),timed.replace('timed("aab",1,3,5)','timed("ab",1,3.04)'))
 assert.throws(()=>sdk.withWord(timed,'ab',[1,0]))
 assert.throws(()=>sdk.withWord(parity,'1',[2]))
 assert.throws(()=>sdk.withWord(parity,undefined))
})
test('a scene and a standalone automaton recognize the same language',()=>{
 const scene=fs.readFileSync(__dirname+'/examples/atelier/memory/branching-run.dd','utf8')
 assert.equal(sdk.compareMachines(scene,penultimate).equivalent,true)
 for(const word of ['ab','ba','baa','abba']){
  const next=sdk.withWord(scene,word)
  assert.equal(next,scene.replace('abaabab',word))
  assert.equal(sdk.compileProgram(next)().accepted,+sdk.compileMachine(scene)(word).accepted)
 }
})
test('editing one of several machines preserves other inputs and quoted punctuation',()=>{
 const body='layer(A);initial(A);final(A);A->A("a");run("a")'
 const src='program()\n// example\nM=machine();'+body+';end()\nN=machine()\n'+body+'\nend()\nobserve(count,N.count)'
 const next=sdk.withWord(src,'aaaa',undefined,'N')
 assert.equal(sdk.compileProgram(next)().count,5)
 assert.equal(sdk.compileMachine(next,'M')().word,'a')
 assert.throws(()=>sdk.withWord(src,'a'),/name/)
 assert.throws(()=>sdk.withWord(src,'a',undefined,'Z'),/named/)
 const quoted='scene(400,200,1);tex("M;N",10,10,20,#ffffff);'+src.slice(10)
 assert.equal(sdk.withWord(quoted,'aa',undefined,'M'),quoted.replace('run("a")','run("aa")'))
})
