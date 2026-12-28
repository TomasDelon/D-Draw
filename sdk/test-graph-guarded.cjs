'use strict'
const {test}=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const sdk=require('./index.cjs')
const {parseGraph}=require('./graph.cjs')
const source=id=>fs.readFileSync(__dirname+'/examples/atelier/automata/'+id+'.dd','utf8')
const clock=source('reset-window')
const buffer=source('bounded-buffer')
const pairs=source('silent-pairs')
const run=s=>parseGraph(s).walk
const patch=(s,target,index,value)=>sdk.editDrawing(s,{op:'set-argument',target,index,value})

test('elapsed time and instantaneous moves are different frames on the same prefix',()=>{
 const {steps,times,accepted}=run(clock)
 assert.equal(accepted,true)
 assert.deepEqual(times,[1,3,5])
 assert.deepEqual(steps.map(s=>[s.kind,s.cursor,s.time,s.clock,s.symbol,s.edges]),[
  ['start',0,0,0,null,[]],
  ['delay',0,1,1,null,[]],
  ['move',1,1,0,'a',['again']],
  ['delay',1,3,2,null,[]],
  ['move',2,3,0,'a',['again']],
  ['delay',2,5,2,null,[]],
  ['move',3,5,2,'b',['fire']]
 ])
 const miss=patch(clock,'timed',3,'7')
 assert.equal(miss,clock.replace('1,3,5','1,3,7'))
 const {configuration}=sdk.sampleDrawing(miss,1).observations
 assert.deepEqual(configuration,{kind:'blocked',cursor:2,states:[],edges:[],time:7,clock:4,attempt:'b',candidateEdges:['fire'],stop:'reject',symbol:null})
 assert.match(sdk.sampleDrawing(miss,1).svg,/data-blocked="3"/)
 assert.equal(run(patch(miss,'guard:fire',1,'"2<=x<=4"')).accepted,true)
 assert.equal(run(clock.replace('update(again,reset)','')).accepted,false)
})

test('sampled timed words agree with the time since the last reset',()=>{
 const start=clock.slice(0,clock.indexOf('timed('))
 let n=0
 function visit(word,times){
  const final=times.at(-1),elapsed=final-(times.at(-2)??0)
  const expected=/^a*b$/.test(word)&&elapsed>=2&&elapsed<4
  const src=start+'timed('+[JSON.stringify(word),...times].join(',')+')'
  assert.equal(run(src).accepted,expected,src)
  n++
  if(word.length===4)return
  for(const time of [0,.5,2,4])if(time>=(times.at(-1)??0))
   for(const c of 'ab')visit(word+c,[...times,time])
 }
 visit('',[])
 assert.equal(n,769)
})

test('decimal guards are exact, even after reset and at adjacent boundaries',()=>{
 const prefix='graph();mathjax();layer(S);layer(Q);layer(E,F);initial(S);final(F);'+
  'arm:S->Q("a");update(arm,reset);early:Q->E("b");late:Q->F("b");guard(early,"x<0.2");guard(late,"x>=0.2");'
 for(const [t,last] of [['.1','early'],['.299','early'],['.3','late'],['.301','late']]){
  const {steps,accepted}=run(prefix+'timed("ab",.1,'+t+')')
  assert.deepEqual(steps.at(-1).edges,[last])
  assert.equal(accepted,last==='late')
  if(t==='.3')assert.equal(steps.at(-1).clock,.2)
  if(t==='.1')assert.equal(steps.length,4)
 }
 const overlap=prefix.replace('x<0.2','x<=0.2')+'timed("a",0)'
 assert.throws(()=>run(overlap),/Overlapping guards/)
})

test('counter moves, early halts, silent moves and source edits preserve edge identity',()=>{
 assert.deepEqual(run(buffer).steps.map(s=>s.counter),[0,1,2,1,2,1,0,0])
 const full=sdk.editDrawing(buffer,{op:'set-word',value:'aaabbbc'})
 assert.equal(run(full).steps.at(-1).attempt,'a')
 assert.equal(run(full).steps.at(-1).cursor,2)
 assert.equal(run(patch(full,'guard:put',1,'"n<3"')).accepted,true)
 assert.equal(run(patch(buffer,'counter',0,'"baabc"')).steps.at(-1).cursor,0)
 const tail=run(pairs).steps.slice(-4)
 assert.deepEqual(tail.map(s=>[s.counter,s.cursor,s.symbol,s.states[0]]),
  [[4,5,'b','q'],[2,5,'ε','q'],[0,5,'ε','q'],[0,5,'ε','f']])
 assert.equal(run(patch(pairs,'update:pair',1,'-3')).accepted,false)
 assert.equal(run(pairs.replace('guard(pair,"n>1")','')).accepted,true)
 assert.throws(()=>run(pairs.replace('n=0','n=2')),/Overlapping guards/)
})

test('negative counts are unreachable and silent cycles differ from a budget limit',()=>{
 const prefix='graph();mathjax();layer(P);initial(P);e:P->P("ε");'
 const runFrom=(update,n,limit)=>run(prefix+'update(e,'+update+');counter("",'+n+','+limit+')')
 const rejected=runFrom(-2,3,5)
 assert.deepEqual(rejected.steps.map(s=>s.counter),[3,1])
 assert.equal(rejected.stop,'reject')
 const cycle=runFrom('reset',2,5)
 assert.equal(cycle.stop,'cycle')
 assert.equal(cycle.accepted,null)
 const limit=runFrom(1,0,3)
 assert.equal(limit.stop,'limit')
 assert.equal(limit.accepted,null)
 assert.equal(limit.steps.at(-1).counter,3)
})

test('reject invalid times, guard syntax, action names, overlaps and incompatible alphabets',()=>{
 for(const bad of ['1,3','3,1,5','1,3,-2','1,.1234,2','1,2,1000000','1,2,3,4'])
  assert.throws(()=>run(clock.replace('1,3,5',bad)),/time/)
 for(const bad of ['n>1','x=0+1','x<0','x<.0009','0<x<0','q','x=Infinity','x<1 2','0.2<x<=0.1'])
  assert.throws(()=>run(clock.replace('2<=x<4',bad)),/guard|possible|time/)
 assert.throws(()=>run(clock.replace('reset)','+1)')),/update/)
 assert.throws(()=>run(clock.replace('again:q->q("a")','again:q->q("ε")')),/timed edge/)
 assert.throws(()=>run(buffer+'guard(put,"n>0")'),/once/)
 assert.throws(()=>run(buffer+'update(other,+1)'),/named edge/)
 assert.throws(()=>run(buffer.replace('counter("aababbc")','run("ab")')),/guard/)
 for(const bad of ['0','+0','+1.5','-1.0','+1000000','yes'])
  assert.throws(()=>run(buffer.replace('update(put,+1)','update(put,'+bad+')')),/integer|change/)
 assert.throws(()=>run(buffer.replace('aababbc")','aababbc",0,97)')),/limit/)
 assert.throws(()=>run(buffer.replace('mathjax()','')),/mathjax/)
})

test('named guards and updates keep their source edge as an editable dependency',()=>{
 assert.deepEqual(sdk.inspectDrawing(clock,{target:'guard:fire'}).object.parents,['fire'])
 assert.deepEqual(sdk.inspectDrawing(buffer,{target:'update:take'}).object.parents,['take'])
 assert.equal(run(clock+'alphabet("ab")').accepted,true)
 assert.equal(run(pairs+'alphabet("ab")').accepted,true)
 assert.throws(()=>run(clock+'alphabet("a")'),/alphabet/)
 assert.throws(()=>run(buffer+'alphabet("ab")'),/alphabet/)
})

test('upper and lower loop labels stay centered with room on both sides',()=>{
 for(const s of [clock,buffer,pairs,pairs.replace(',ink,solid,bottom',''),source('double-block')]){
  const {svg,observations}=sdk.sampleDrawing(s,0)
  const width=+svg.match(/viewBox="0 0 ([\d.]+)/)[1]
  assert.equal(observations.layoutWarnings,undefined)
  const id=s.match(/id\(([\w-]+)\)/)[1]
  for(const e of observations.edges.filter(e=>e.from===e.to)){
   const tag=svg.split('id="'+id+'-label-'+e.id+'"')[1]
   const x=+tag.match(/translate\(([\d.]+)/)[1]
   const half=require('./typeset.cjs')(e.tex||e.label).width*9
   assert.equal(x,observations.nodes.find(n=>n.id===e.from).at[0])
   assert.ok(x-half>=15&&x+half<=width-15)
  }
 }
})

test('guarded execution can replay a frozen compiled machine',()=>{
 for(const s of [clock,buffer,pairs]){
  const spec=parseGraph(s)
  spec.edges.forEach(edge=>Object.freeze(edge))
  const repeated=require('./graph-execution.cjs')(spec)
  assert.equal(repeated.accepted,spec.walk.accepted)
  assert.deepEqual(repeated.steps.map(k=>k.edges),spec.walk.steps.map(k=>k.edges))
 }
 const blocked=sdk.sampleDrawing(buffer.replace('aababbc','_'),1).observations.configuration
 assert.deepEqual(blocked.candidateEdges,[])
 assert.equal(blocked.attempt,'_')
})
