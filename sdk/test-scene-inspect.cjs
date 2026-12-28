'use strict'
const {test}=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const sdk=require('./index.cjs')
const {inspectDrawing,editDrawing,reviseDrawing,undoDrawing}=sdk
const sample=name=>fs.readFileSync(__dirname+'/examples/atelier/'+name+'.dd','utf8').trim()
const source=sample('dynamics/double-pendulum')
test('an agent can locate a release angle, one physical constant and the measured outputs',()=>{
 const info=inspectDrawing(source,{details:true})
 assert.equal(info.family,'scene')
 assert.ok(info.objects.some(o=>o.id==='a'&&o.editable&&o.initial===2.42&&o.min===1.67))
 assert.equal(info.motion.seconds,7.4)
 assert.ok(info.motion.outputs.includes('distance'))
 assert.ok(info.motion.libraries.includes('integrate'))
 assert.ok(info.objects.some(o=>o.id==='tail'&&o.kind==='asset'))
 const hash=info.sourceHash
 const next=editDrawing(source,{op:'set-inputs',sourceHash:hash,changes:[
  {target:'a',path:[0],value:2.1},{target:'g',path:[],value:3.71}]})
 assert.equal(next,source.replace('g=9.81','g=3.71').replace('drag(2.42','drag(2.1'))
 assert.throws(()=>editDrawing(next,{op:'set-input',target:'a',path:[0],value:2,sourceHash:hash}),/changed/)
 assert.throws(()=>editDrawing(source,{op:'set-input',target:'a',path:[0],value:9}))
})
test('strings, comments, local variables and derived formulas survive a precise edit',()=>{
 const s=String.raw`scene(200,200,1);tex("A;B",80,80,30,#ffffff)
 // drag(4,1,7)
 n = 4
 asset(f,D)
  q=4
  circle(D,q,#ffcc99)
 end()
 C=point(42,86)
 f(C)
 v=drag(min(1,n),0,n)
 z=n+v
 observe(total,z)`
 const {inputs}=inspectDrawing(s,{details:true})
 assert.deepEqual(inputs.map(i=>i.target),['n'])
 const next=editDrawing(s,{op:'set-input',target:'n',path:[],value:7})
 assert.equal(next,s.replace('n = 4','n = 7'))
 assert.equal(sdk.compileProgram(next)().total,8)
 const p='program(4);k=input(3,0,9);observe(z,k*t)'
 assert.equal(inspectDrawing(p,{target:'k'}).object.max,9)
 assert.equal(editDrawing(p,{op:'set-input',target:'k',path:[0],value:1}),p.replace('input(3','input(1'))
})
test('editing one embedded automaton survives sharing and undo',()=>{
 const src=sample('memory/branching-run')
 const before=sdk.createRevision(src,{format:'interactive-svg',theme:'dark'})
 const object=inspectDrawing(src,{target:'M'}).object
 assert.equal(object.word,'abaabab')
 const next=reviseDrawing(before.manifest,{op:'set-word',target:'M',value:'bba'},before.manifest.revisionId)
 assert.equal(next.manifest.source.input,src.replace('abaabab','bba'))
 assert.equal(sdk.compileProgram(next.manifest.source.input)().accepted,0)
 const copy=sdk.recoverRevision(sdk.shareRevision(next.manifest,next.artifact))
 assert.deepEqual(sdk.rebuildRevision(copy.manifest),next)
 assert.equal(undoDrawing(next.manifest,before.manifest).artifact,before.artifact)
})
test('all packaged scene inputs point into the actual source',()=>{
 const rows=require('./examples/author-index.json')
 let count=0
 for(const entry of rows){
  const source=entry.file?fs.readFileSync(__dirname+'/examples/'+entry.file,'utf8').trim():entry.source
  if(!source.startsWith('scene('))continue
  const {inputs,objects}=inspectDrawing(source,{details:true})
  const names=new Set()
  for(const {target,value,span} of inputs){
   assert.equal(Number(source.slice(span.start,span.end)),value,entry.id)
   assert.ok(objects.some(o=>o.id===target&&o.editable),entry.id+' '+target)
   assert.ok(!names.has(target),entry.id+' ambiguous '+target)
   names.add(target)
  }
  count++
 }
 assert.ok(count>=50)
})
