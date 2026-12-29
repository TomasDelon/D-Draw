'use strict'
const test=require('node:test')
const assert=require('node:assert/strict')
const sdk=require('./index.cjs')
const scene=(side=90,glass='graph(0,-1,1)',surface='1',order='P.shaded,G.glass')=>
 'model();P=graph('+surface+',-2,2);G='+glass+';A=dot(-.8,0,0);B=dot(.8,0,0);L=segment(A,B);show('+order+',L);orbitCamera(0,0,'+side+')'
const runs=(svg,id,side)=>[...svg.matchAll(new RegExp('<path data-object="'+id+'" data-depth="'+side+'"[^>]* d="([^"]+)"','g'))].map(m=>m[1]).join('')
test('a shaded sheet covers a glass grid and its coplanar segment from the same side',()=>{
 for(const a of [90,-90])for(const order of ['P.shaded,G.glass','G.glass,P.shaded']){
  const src=scene(a,undefined,'1',order)
  for(const format of ['static-svg','interactive-svg']){
   const svg=sdk.generateDiagram(src,{format}).svg.split('<script')[0]
   for(const name of ['L','G']){
    assert(runs(svg,name,a>0?'rear':'front'),name+' missing at '+a)
    assert(!runs(svg,name,a>0?'front':'rear'),name+' incorrectly visible at '+a)
   }
  }
 }
})
test('a piercing opaque plane and the grid change order at x=0 on both sides',()=>{
 for(const a of [90,-90]){
  const svg=sdk.sampleDrawing(scene(a,undefined,'x'),0).svg
  for(const name of ['G','L'])for(const side of ['front','rear']){
   const d=runs(svg,name,side)
   assert(d,name+' '+side)
   const ys=[...d.matchAll(/[ML][-\d.]+ ([-\d.]+)/g)].map(m=>Number(m[1]))
   const sign=side==='rear'?1:-1
   assert(ys.some(y=>sign*(y-190)>10))
   assert(ys.every(y=>sign*(y-190)>=-.02))
  }
 }
})
test('mixed material revisions recover their exact prior artifacts',()=>{
 const ids=['a756cbb5d262e325f08d04b1c8873b7a14af44b4501d9c189fe83e284b15c3db',
 '955889ecbeb7237ce6b986bec9b1359033caddc76628e52c7ccff08bab961e2a',
 '567ea69364ae6e8f8bd98cf630c5e5a5cbf4b3d71e09f48a3a67be90ce2d5729']
 for(const [i,format] of ['static-svg','interactive-svg','animated-svg'].entries()){
  const old=require('./viewport.cjs').previousZoom(()=>sdk.createRevision(scene(),{format},{generateDiagram:require('./generation.cjs').previousMixedOrder}))
  // These pinned IDs include the development version in the hashed fields.
  const {revisionId,...fields}=old.manifest
  fields.sdkVersion='1.3.0-dev.0'
  assert.equal(require('./json-data.cjs').digest(fields),ids[i])
  assert.equal(sdk.rebuildRevision({...fields,revisionId:ids[i]}).artifact,old.artifact)
 }
})
test('over-budget automatic ordering preserves grid occlusion, explicit splitting reports the limit',()=>{
 const src='model();P=patch(u,v,1,-2,2,-2,2,24,24);G=patch(u,v,0,-1,1,-1,1,24,24);show(P.shaded,G.glass);orbitCamera(0,0,90)'
 const svg=sdk.sampleDrawing(src,0).svg
 assert(runs(svg,'G','rear'))
 assert(!runs(svg,'G','front'))
 assert.throws(()=>sdk.sampleDrawing(src+';paintOrder(split)',0),/Split paint/)
})
test('a covering plane masks the sphere mesh and its pole, without changing a second independent view',()=>{
 for(const a of [90,-90]){
  const src='model();box(-2,2,-2,2,-2,2,6);P=graph(1.3,-2,2);G=sphere(.9);A=dot(0,0,-.9);show(P.shaded,G.glass,A);panel(G,A);orbitCamera(0,0,'+a+')'
  const svg=sdk.sampleDrawing(src,0).svg
  const sides=[...svg.matchAll(/<circle data-object="A"[^>]+data-depth="(\w+)"/g)].map(m=>m[1])
  assert.deepEqual(sides,a>0?['rear','rear']:['front','front'])
  assert.match(svg,/data-object="G" data-facet/)
  const fronts=[...svg.matchAll(/<path data-object="G" data-depth="front"/g)]
  assert.equal(fronts.length,a>0?1:2)
 }
})
