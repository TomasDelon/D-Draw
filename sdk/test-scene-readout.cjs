const test=require('node:test')
const assert=require('node:assert/strict')
const sdk=require('./index.cjs')
test('connections preserve the endpoints and retract both barbs on a short link',()=>{
 const frame=sdk.compileSampler(`scene(320,180,1)
load(links)
L=link(point(12,13),point(12+100*t,13),#abcdef)
observe(length,L.w)
observe(head,L.h)`)
 assert.deepEqual(frame(0).observations.signals,{length:0,head:0})
 assert.deepEqual(frame(.04).observations.signals,{length:4,head:1.6})
 assert.deepEqual(frame(.5).observations.signals,{length:50,head:9})
})
test('the CLI presents callable nullary assets',()=>{
 const rows=JSON.parse(require('node:child_process').execFileSync(process.execPath,[__dirname+'/ddraw.cjs','assets','water','hardware']))
 for(const row of rows)assert.ok(row.calls.includes(row.name+'()'))
})
test('shared labels retain MathJax shapes and avoid repeating constant alternatives',()=>{
 const source=`scene(600,180,1)
each(i,24)
 texCase(i%2,point(10+i*20,50),20,#abcdef,"0","1")
end()`
 const compact=source.replace('each','shareGlyphs()\neach')
 for(const format of ['static-svg','animated-svg','interactive-svg']){
  const render=s=>sdk.generateDiagram(s,{theme:'dark',format}).svg
  const svg=render(compact)
  assert.ok(svg.length<render(source).length*.7)
  assert.doesNotMatch(svg,/<text/)
 }
})
test('a changing reading rounds symmetrically and signals overflow without wrapping',()=>{
 const frame=sdk.compileSampler(`scene(300,100,1)
shareGlyphs()
load(readout)
R=reading(24*t-12,1,1,point(135,45),24,#ffffff)
observe(number,R.rounded)
observe(overflow,R.overflow)`)
 assert.deepEqual(frame(0).observations.signals,{number:-12,overflow:1})
 assert.deepEqual(frame(.31).observations.signals,{number:-4.6,overflow:0})
 assert.deepEqual(frame(.5).observations.signals,{number:0,overflow:0})
 assert.deepEqual(frame(.69).observations.signals,{number:4.6,overflow:0})
})
test('readout capacity is explicit and bounded',()=>{
 for(const widths of ['0,1','2,-1','1,1.5','9,1'])
  assert.throws(()=>sdk.sampleDrawing('scene(300,100,1)\nload(readout)\nreading(1,'+widths+',point(135,45),24,#ffffff)',0),/digit budget/)
})
