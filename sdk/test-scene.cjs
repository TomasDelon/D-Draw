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
test('a cumulative measure inverts weights and rejects unresolved cells',()=>{
 const src=`scene(120,80,1)
rows=samples(i,3)
weight=i+1
end()
table=measure(rows.weight)
observe(idx,locate(table,t))`
 const s=sdk.compileSampler(src)
 for(const [t,i] of [[0,0],[1/6,1],[1/3,1.5],[.5,2],[1,3]]){
  assert(Math.abs(s(t).observations.signals.idx-i)<1e-10)
 }
 for(const v of ['0','-1','t','pick(i,10^20,1,1)'])assert.throws(()=>sdk.sampleDrawing(src.replace('i+1',v),0))
 assert.throws(()=>sdk.sampleDrawing(src.replace('table,t','table,2'),0))
})
test('paired columns build and reverse a contour without repeating drawing objects',()=>{
 const src=`scene(320,200,1)
p=samples(i,3)
x=10*i
y=i+t
end()
path(#ffffff,none,0,1,trace(p.x,p.y),reverse(p.x,p.y),Z())`
 assert.match(sdk.sampleDrawing(src,.5).svg,/M 0 0.5 L 10 1.5 L 20 2.5 L 20 2.5 L 10 1.5 L 0 0.5 Z/)
 for(const bad of ['samples(i,1025)','each(i,300)'])assert.throws(()=>sdk.sampleDrawing(src.replace('samples(i,3)',bad),0))
 assert.throws(()=>sdk.sampleDrawing(src.replace('x=10*i','circle(0,0,2,#ffffff)'),0))
 assert.throws(()=>sdk.sampleDrawing(src.replace('p.x,p.y','p.x,1'),0))
 assert.throws(()=>sdk.sampleDrawing('scene(100,100,2)\nscrub(x,0)\nend()',0))
})
test('water relationships survive parameter edits and direct seeking',()=>{
 const jet=read('jet')
 for(const y of [56,116,211]){
  const frame=sdk.sampleDrawing(jet.replace('drag(116','drag('+y),.42)
  const {head,range}=frame.observations.signals
  assert.equal(head,243-y)
  assert(Math.abs(range**2/(4*head)-119)<1e-8)
  const first=Number(frame.svg.match(/<circle cx="([^"]+)"/)[1])
  assert(Math.abs(first-(267+.68*range))<1e-8)
 }
 for(const y of [91,150,254]){
  const frame=sdk.sampleDrawing(read('vessels').replace('drag(150','drag('+y),0)
  assert.equal(frame.observations.signals.depth,336-y)
  assert(frame.svg.includes('M 60 '+y+' L 580 '+y))
 }
 const floating=sdk.compileSampler(read('float')),standing=sdk.compileSampler(read('standing'))
 for(const phase of [.2,.82,0,.25,.5,.75,1]){
  const {draft,water}=floating(phase).observations.signals
  assert(Math.abs(water-480*124)<1e-6)
  assert(Math.abs(draft-48-28*(1-Math.cos(2*Math.PI*phase)))<1e-7)
  const wave=standing(phase)
  for(const x of [128,256,384,512])assert(wave.svg.includes('L '+x+' 221'))
 }
})

test('texture masks and displacement transfer to unrelated geometry',()=>{
 const scene=(args,shape)=>'scene(320,220,4);texture('+args+');'+shape+';end()'
 const args='.015,.1,3,44,7'
 const paper='rect(30,40,230,110,#fffefa)'
 const sample=sdk.compileSampler(scene(args,paper))(0).svg
 assert.match(sample,/feDisplacementMap/)
 assert.doesNotMatch(sample,/feComposite/)
 const band=scene(args+',.42,5','circle(120+t,110,85,#3b86ba)')
 for(const format of ['static-svg','interactive-svg','animated-svg']){
  const svg=sdk.generateDiagram(band,{format}).svg
  assert.match(svg,/feComposite/)
  assert.match(svg,/operator="in"/)
  assert.match(svg,/filter="url\(#p\d+\)"/)
 }
 for(const v of ['0,.1,2,1,1','.1,.1,9,0,1',args+',1',args+',.5,0',args+',1.4,5']){
  assert.throws(()=>sdk.compileSampler(scene(v,paper))(0),/Use texture/)
 }
})
test('network assets expose scaled ports and a separate document seal',()=>{
 const source=`scene(500,200,2)
load(network)
C=computer(point(55,90),1,#eeeeee,#122333)
R=router(point(155,90),1,#eeeeee,#122333)
S=server(point(260,90),1.5,#eeeeee,#122333,#66ffbb)
D=document(point(390,90),1+t/2,#eeeeee,#122333)
path(none,#cccccc,1,1,M(C.right),L(R.left),M(R.right),L(S.left),M(S.right),L(D.left))`
 const sample=sdk.compileSampler(source+'\nseal(D.seal,1+t/2,#ffcc77,#122333)')
 const a=sample(0).observations.anchors
 assert.deepEqual(a['C.right'],[79,90])
 assert.deepEqual(a['R.left'],[132,90])
 assert.deepEqual(a['S.left'],[228.5,90])
 assert.deepEqual(a['D.seal'],[404,109])
 assert.deepEqual(sample(.5).observations.anchors['D.seal'],[411,118.5])
 assert.doesNotMatch(sdk.compileSampler(source)(0).svg,/#ffcc77/)
 assert.match(sample(.5).svg,/#ffcc77/)
 assert.ok(sdk.listAssets().find(a=>a.name==='network').calls.includes('server(P,k,ink,fill,led)'))
})
