'use strict'
const assert=require('node:assert/strict')
const test=require('node:test')
const sdk=require('./index.cjs')
const source=`scene(400,200,4)
asset(bead,x,y,c)
center=point(x,y)
circle(x,y,10,c)
end()
a=bead(30,40,#eeeeee)
b=bead(a.center.x+100*ease(0,2,t),a.center.y,#bb8833)`
test('authored assets expose local geometry to other instances',()=>{
 const frame=sdk.compileSampler(source)
 assert.deepEqual(frame(.25).observations.anchors['b.center'],[80,40])
 assert.match(frame(.5).svg,/cx="130"/)
})
test('a moving light and a containment event share the same world coordinates',()=>{
 const frame=sdk.compileSampler(`scene(400,200,4)
P=point(100*t,0)
Q=point(100,0)
beam=light(P,200,#ffffff,1)
region=disk(Q,25)
observe(hit,inside(P,region))
circle(100,0,10,lit(#000000,Q,beam))`)
 assert.match(frame(.25).svg,/fill="#ffffff"/)
 assert.equal(frame(.25).observations.signals.hit,1)
 assert.equal(frame(.5).observations.signals.hit,0)
 assert.match(frame(.75).svg,/fill="#000000"/)
})
const fs=require('node:fs')
const read=id=>fs.readFileSync(__dirname+'/examples/scenes/'+id+'.dd','utf8')
test('two unrelated lighting and arrival studies',()=>{
 for(const [id,key,before,after] of [['focus','power',1.8,1.89],['relay','received',.95,1.3]]){
  const sample=sdk.compileSampler(read(id))
  const value=t=>sample(t/4).observations.signals[key]
  assert.equal(value(before),0)
  assert(value(after)>0)
  assert.equal(value(2),0)
  assert.equal(value(2+after).toFixed(7),value(after).toFixed(7))
 }
})
test('salts respond after release and reset between samples',()=>{
 const s=sdk.compileSampler(read('salts'))
 for(let i=0;i<3;i++)for(const [t,h] of [[.85,0],[1.16,0],[2.5,1],[4.2,.5],[5.4,0]]){
  const {signals,anchors}=s((5.8*i+t)/17.4).observations
  assert.deepEqual(anchors['C.wick'],[320,319])
  assert.equal(signals.sample,i)
  assert(Math.abs(signals.intensity-h)<1e-8)
 }
})
test('portable scenes rebuild from source and animated SVG requires no JavaScript',()=>{
 for(const id of ['fire','salts','relay','focus','flask','island'])for(const format of ['static-svg','animated-svg','interactive-svg']){
  const input=read(id),r=sdk.createRevision(input,{format})
  assert.equal(r.artifact.includes('<script>'),format==='interactive-svg')
  // A drag-only scene has no clock-driven attributes to animate.
  assert.equal(r.artifact.includes('<animate '),format==='animated-svg'&&id!=='flask',id+' '+format)
  const recovered=sdk.recoverRevision(sdk.shareRevision(r.manifest,r.artifact))
  assert.equal(recovered.manifest.source.input,input)
  assert.ok(recovered.artifact===r.artifact)
 }
})
test('invalid input is bounded and cannot introduce markup',()=>{
 for(const body of ['z=pose(1,2,3,4)','z=join(2,3)','z=tint(none,#010203,.2)','asset(loop)\nloop()\nend()\nloop()','each(i,300)\nend()','circle(0,0,1,"<script>")','x=1/0','load(noSuchAsset)','group(0,0,0,1,1)','x=drag(2,0,1)','x=unknown(1)','x=lit(#ffeeff,3,4)']){
  assert.throws(()=>sdk.sampleDrawing('scene(50,50,2)\n'+body,0))
 }
})

test('a level clips independent paints into a region and tracks the authored height',()=>{
 const flask=read('flask')
 const ink=flask.replace('W.body,W.surface','#663399,none').replace('drag(162','drag(89')
 const alt=sdk.sampleDrawing(ink,0)
 assert.equal(alt.observations.signals.height,168)
 assert.match(alt.svg,/<rect [^>]+height="168" fill="#663399"/)
 assert.match(alt.svg,/clip-path="url\(#p[0-9]+\)"/)
 const sample=sdk.compileSampler(read('island'))
 assert.deepEqual([0,.25,.5,.75,1].map(t=>sample(t).observations.signals.height),[83,109,135,109,83])
})
