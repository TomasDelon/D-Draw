'use strict'
const assert=require('node:assert/strict')
const sdk=require(process.env.DDRAW_SDK||'../sdk')
const {anchors,compose,edit}=require('../scripts/compose-dd.cjs')
const truss='truss();A(0,0);B(6,0);C(3,4);pin(A);roller(B);bar(A,C);bar(B,C);bar(A,B);load(C,0,-8)'
const graph='graph();layer(A);layer(B);A->B'
const scene='scene(320,200,1);P=point(100,50);circle(P,3,#ffffff);observe(P,P)'
const base={origin:[100,160],scale:20,up:true}
assert.deepEqual(anchors(truss,base).get('C'),[160,80])
assert.deepEqual(anchors(scene).get('P'),[100,50])
assert.deepEqual(anchors(graph).get('A'),sdk.sampleDrawing(graph,0).observations.nodes[0].at)
assert.throws(()=>anchors(scene).get('Missing'))
const linked=compose({items:[
 {at:anchors(graph,{scale:.42}).get('A'),tex:'q_0'},
 {at:anchors(scene).get('P'),text:'P'}
]})
assert.match(sdk.sampleDrawing(linked.source,0).svg,/data-mml-node="msub"/)
assert.throws(()=>compose({items:[{at:[100,100],reading:{from:1,whole:8,places:2}}]}))
assert.throws(()=>compose({items:[{at:[1,2],text:'x'.repeat(513),fallback:'?'}]}))
for(const x of [2,3]){
 const curve=anchors('model();F=plot(x^2,0,4);P=at(F,'+x+');show(F,P)',base)
 const volts=curve.local(curve.get('P'))[1]
 const network=anchors('circuit();A(0,0);B(2,0);source(A,B,'+volts+');resistor(A,B,1000)')
 assert.equal(network.data.components[1].current,x*x/1000)
}
for(const load of [8,12]){
 const joint=anchors(truss.replace('-8','-'+load),base)
 const field=[0,1,2].map(i=>({at:[joint.get('A')[0]+30*i,160],vector:joint.data.reactions.A,scale:12}))
 const {source,warnings}=compose({width:320,height:220,clip:[5,5,310,210],ink:'#ffcc88',items:[
  ...field,{at:[60,50],text:'Force\nnet'},{at:[180,50],tex:'F_y',ink:'#ffffff'},
  {at:[260,50],tex:'🛞',fallback:'?'},{at:[240,160],reading:{from:0,to:load/2}}
 ]})
 assert.equal(warnings.length,1)
 const frame=sdk.sampleDrawing(source,0)
 assert.match(frame.svg,/#ffcc88/)
 assert.match(frame.svg,/color="#ffffff"/)
 assert.match(frame.svg,/clip-path/)
 assert.match(frame.svg,/data-c="46"/)
 assert.doesNotMatch(frame.svg,/<text\b/)
 assert.notEqual(frame.svg,sdk.sampleDrawing(source,.55).svg)
 assert.ok(source.includes('vectorAt(point(100,160),0,'+(-6*load)+','))
 for(const format of ['static-svg','animated-svg','interactive-svg']){
  const r=sdk.createRevision(source,{format})
  for(const x of [60,180]){
   const match=r.artifact.match(new RegExp('translate[(]'+x+' ([0-9.]+)[)] rotate[(]0[)] scale[(]0.016[)]" color="[^"]+"><g transform="translate[(][^ ]+ ([0-9.-]+)[)]'))
   assert.ok(match,format)
   assert.ok(Math.abs(+match[1]+.016*Number(match[2])-50)<1e-8)
  }
  const glyph=svg=>svg.match(/<path data-c="46"[^>]+>/)?.[0]
  assert.ok(glyph(frame.svg))
  assert.equal(glyph(r.artifact),glyph(frame.svg))
  assert.equal(sdk.rebuildRevision(r.manifest).artifact,r.artifact)
 }
}
assert.throws(()=>compose({items:[{at:[1,2],tex:'🛞'}]}))
assert.throws(()=>compose({items:[{at:[1,2],text:'x");load(rig)'}]}))
const original='scene(320,200,1)\r\na=drag(1,0,2)\r\ncircle(20,40,a,#ffffff)'
const patch={op:'set-input',target:'a',path:[0],value:9}
const bad=edit(original,patch)
assert.deepEqual(bad.ranges,[{start:original.indexOf('1,0'),end:original.indexOf('1,0')+1}])
const good=edit(original,{...patch,value:2})
sdk.sampleDrawing(good.source,0)
assert.deepEqual(edit(good.source,{...patch,sourceHash:sdk.inspectDrawing(original).sourceHash}).ranges,[])
const repeated='model();A=dot(0,0);B=dot(1,1);show(A);panel(dot(3,0));panel(dot(4,0))'
const change={op:'set-input',target:'panel',path:[0,0],value:6}
assert.deepEqual(edit(repeated,change).ranges.map(({start,end})=>repeated.slice(start,end)),['3','4'])
const corrected=edit(repeated,{...change,occurrence:1})
assert.equal(corrected.source,repeated.replace('4,0','6,0'))
sdk.sampleDrawing(corrected.source,0)
console.log('Source composition, MathJax, revisions and edit diagnostics passed')
