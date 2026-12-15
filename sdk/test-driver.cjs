const assert=require('node:assert/strict')
const sdk=require('./index.cjs')
const body='model();a=parameter(1,-2,2);F=plot(a*x^2,-2,2);P=at(F,1);T=tangent(F,P);Q=dot(a,a^2);handle(P);show(F,T,P);panel(Q)'
const frame=sdk.compileSampler(body)
for(const [t,h] of [[0,-2],[.25,0],[.5,2],[1,-2]]){
 const {objects}=frame(t).observations
 assert.equal(objects.P.points[0][1],h)
 assert.ok(Math.abs(objects.T.slope-2*h)<1e-5)
 assert.deepEqual(objects.Q.points[0],[h,h*h,0])
}
for(const format of ['static-svg','animated-svg','interactive-svg']){
 const r=sdk.createRevision(body,{format,theme:'dark'})
 const svg=r.artifact
 assert.equal(sdk.recoverRevision(sdk.shareRevision(r.manifest,svg)).manifest.source.input,body)
 if(format==='animated-svg'){
  assert.match(svg,/attributeName="cy"/)
  assert.match(svg,/repeatCount="indefinite"/)
  assert.doesNotMatch(svg,/<script/)
 }
 if(format==='interactive-svg')assert.match(svg,/setPointerCapture/)
}
const info=sdk.inspectDrawing(body,{target:'T'})
assert.deepEqual(info.object.parents,['F','P'])
assert.equal(sdk.inspectDrawing(body,{target:'a'}).object.editable,true)
const edited=sdk.editDrawing(body,{op:'set-argument',target:'a',index:0,value:1.5,sourceHash:info.sourceHash})
assert.equal(edited,body.replace('parameter(1,','parameter(1.5,'))
assert.throws(()=>sdk.editDrawing(edited,{op:'hide',target:'T',sourceHash:info.sourceHash}),/changed/)
assert.equal(sdk.editDrawing(edited,{op:'hide',target:'T'}),edited.replace('F,T,P','F,P'))
const linked=sdk.createRevision(require('./examples/verification/composition.json').Linked,{format:'interactive-svg'})
assert.ok(linked.artifact.length<50000,linked.artifact.length)
const traced='model();a=time(0,4,4);P=dot(a,a^2);trace(P);ease(smooth);show(P)'
assert.deepEqual(sdk.sampleDrawing(traced,.125).observations.objects.P.points[0],[.625,.390625,0])
const moving=sdk.createRevision(traced,{format:'animated-svg'}).artifact
assert.match(moving,/data-trace="P"/)
assert.match(moving,/dur="4s"/)
const section=sdk.createRevision(require('./examples/verification/composition.json').Section,{format:'interactive-svg'})
assert.ok(section.artifact.length<170000,section.artifact.length)
