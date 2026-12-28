'use strict'
const {test}=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const sdk=require('./index.cjs')
const graph=id=>fs.readFileSync(__dirname+'/examples/atelier/automata/'+id+'.dd','utf8')
const declaration=s=>'M=machine()\n'+s.trim().replace(/^graph\(\)/,'')+'\nend()'
const query=(s,statements)=>sdk.compileProgram('program()\n'+declaration(s)+'\n'+statements)()
test('reading a graph into a program uses the graph executor’s configurations',()=>{
 for(const {id} of require('./examples/atelier/automata/catalog.json')){
  const s=graph(id),run=sdk.compileMachine(s)()
  const result=query(s,'observe(result,M.accepted);observe(cursor,M.cursor);observe(total,M.count)')
  assert.deepEqual(result,{result:+run.accepted,cursor:run.steps.map(s=>s.cursor),total:run.steps.length})
 }
})
test('silent moves and delayed resets preserve rows which share an input position',()=>{
 const s=graph('double-block')
 assert.deepEqual(query(s,'observe(h,M.height);observe(use,M.used.push)'),{h:[1,3,5,4,3,2,1,0],use:[0,0,1,0,0,0,0,0]})
 const timed=graph('reset-window')
 const a=query(timed,'observe(t,M.time);observe(x,M.clock);observe(q,M.active.q)')
 assert.deepEqual(a,{t:[0,1,1,3,3,5,5],x:[0,1,0,2,0,2,2],q:[1,1,1,1,1,1,0]})
 const b=query(timed.replace('1,3,5','1,3,7'),'observe(f,last(M.active.f));observe(blocked,last(M.blocked));observe(x,last(M.clock))')
 assert.deepEqual(b,{f:0,blocked:1,x:4})
})
test('a halted computation is distinct from a timeout and input is never executable code',()=>{
 const cycle='graph();mathjax();layer(q);layer(f);initial(q);final(f);q->q("\\varepsilon");counter("")'
 assert.equal(query(cycle,'observe(a,M.accepted)').a,-1)
 for(const s of ['machine();end()','M=machine();layer(q);end()','M=machine();circle(1,2,3,#ffffff);end()','A=machine();layer(a);initial(a);final(a);run("");','M=machine(1);end()']){
  assert.throws(()=>sdk.compileProgram('program();'+s+';observe(y,1)'))
 }
})
test('the same memory column drives a diagram and a query after editing an input',()=>{
 for(const [w,n] of [['aaaab',4],['aab',2],['aaab',3]]){
  const s='scene(120,120,1)\n'+declaration(graph('silent-pairs').replace('aaaab',w))+'\np=at(M.counter,t*(M.count-1));observe(peak,max('+Array.from({length:5},(_,i)=>'item(M.counter,'+i+')').join(',')+'));circle(10+p*10,50,5,#ffffff)'
  const run=sdk.compileProgram(s)
  assert.equal(run().peak,n)
  for(const format of ['static-svg','interactive-svg','animated-svg']){
   const {artifact,manifest}=sdk.createRevision(s,{format})
   assert.equal(sdk.recoverRevision(sdk.shareRevision(manifest,artifact)).manifest.source.input,s)
  }
 }
})
test('a clock interval preserves strict and non-strict bounds independently of integer execution',()=>{
 const s=graph('reset-window')
 for(const left of ['<','<='])for(const right of ['<','<=']){
  const input='program();'+declaration(s.replace('2<=x<4','2'+left+'x'+right+'4.125'))+';B=M.guard.fire;k=input(M.count-1,0,M.count);observe(check,list(B.lower,B.upper,B.openLower,B.openUpper,M.accepted,k))'
  assert.deepEqual(sdk.compileProgram(input)().check,[2,4.125,+(left==='<'),+(right==='<'),+(left==='<='),6])
 }
 assert.throws(()=>sdk.compileProgram('program();v=input(t,0,1);observe(x,v)'),/initial/)
})
test('editable histories include every column, even when the accepting run dies',()=>{
 const scene=id=>require('node:fs').readFileSync(__dirname+'/examples/atelier/memory/'+id+'.dd','utf8')
 for(const w of ['abaabab','bbbbbbb','aab','abb','abbabba']){
  const q=sdk.compileProgram(scene('branching-run').replace('abaabab',w))
  for(let j=0;j<=w.length;j++){
   assert.equal(q(0,{j}).reached,Number(w.slice(0,j).at(-2)==='a'))
  }
  assert.throws(()=>q(0,{j:.5}),/integer/)
 }
 for(const w of ['aabbbb','aabbb','aabbbbb','aaabbbbbb']){
  const q=sdk.compileProgram(scene('stack-history').replace('aabbbb',w))
  const run=sdk.compileMachine(graph('double-block'))(w)
  for(const [k,s] of run.steps.entries()){
   assert.deepEqual(q(0,{k}),{consumed:s.cursor,height:s.stack.length,accepted:Number(run.accepted)})
  }
 }
 for(const end of [4.999,5,5.75,6.999,7]){
  const q=sdk.compileProgram(scene('reset-chronology').replace('1,3,5.75','1,3,'+end))
  for(const time of [0,.5,1,1.001,2.999,3,end]){
   assert.deepEqual(q(0,{time}),{time,clock:time-(time<1?0:time<3?1:3),accepted:Number(end>=5&&end<7),windowStart:5,windowEnd:7})
  }
 }
})
test('a halted stack can finish in a final state with unread letters',()=>{
 const s=graph('double-block').replace('aabbbb','aabbbbb')
 const result=query(s,'observe(n,M.length);observe(remaining,M.unread);observe(b,M.letters.b);observe(f,last(M.active.f));observe(accept,M.accepted)')
 assert.deepEqual(result,{n:7,remaining:[7,6,5,4,3,2,1,1],b:[0,0,1,1,1,1,1],f:1,accept:0})
 assert.deepEqual(query(graph('binary-parity'),'observe(z,M.letters.d0);observe(a,M.letters.a)'),{z:[1,0,1,0,1,0],a:[0,0,0,0,0,0]})
})
test('a source can explain its domain without making up a trace or a misleading layout',()=>{
 const edit=(id,w,t)=>sdk.withWord(fs.readFileSync(__dirname+'/examples/atelier/memory/'+id+'.dd','utf8'),w,t)
 assert.throws(()=>edit('branching-run','c'),/letters a and b/)
 assert.throws(()=>edit('branching-run',''),/nonempty/)
 assert.throws(()=>edit('stack-history','a'.repeat(14)),/columns/)
 assert.throws(()=>edit('reset-chronology','a',[1]),/last event/)
 assert.doesNotThrow(()=>edit('reset-chronology','b',[2]))
 assert.doesNotThrow(()=>edit('stack-history','aabbbbb'))
 const mass='program();m=2;expect(m>0,"Mass must be positive");observe(k,1/m)'
 assert.equal(sdk.compileProgram(mass)().k,.5)
 assert.throws(()=>sdk.compileProgram(mass.replace('m=2','m=0')),/line 3: Mass must be positive/)
 assert.throws(()=>sdk.compileProgram(mass.replace('m=2','m=input(2,1,5)')),/constant/)
})
test('the unread suffix uses the MathJax multiplication sign, not an escaped line break',()=>{
 const s=fs.readFileSync(__dirname+'/examples/atelier/memory/stack-history.dd','utf8')
 const next=sdk.withWord(s,'aabbbbb')
 const render=source=>sdk.generateDiagram(source,{theme:'dark',format:'static-svg'}).svg
 const glyph=render('scene(820,606,1);tex("\\times",716,582,26,#ffbf74)')
 const path=glyph.match(/<path[^>]+d="([^"]+)"/)[1]
 assert.ok(render(next).includes(path))
 assert.ok(!render(s).includes(path))
})
