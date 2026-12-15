const assert=require('node:assert/strict')
const sdk=require('./index.cjs')
const planar='A=point(0,0);B=drag(2,2);segment(A,B)'
const spatial='S=sphere(2);show(S)'
const plot='F=plot(x^2,-1,1);show(F)'
assert.equal(sdk.expandDrawing(planar+';plot(sin,-1,1)').spec.kind,'construction')
assert.equal(sdk.expandDrawing(spatial).spec.kind,'equation')
assert.equal(sdk.expandDrawing(plot).spec.kind,'model')
for(const src of [spatial+';'+plot,planar+';'+plot,'S=sphere(2);F=plot(x^2,-1,1);show(S,F)']){
 for(const compile of [s=>sdk.expandDrawing(s),s=>sdk.sampleDrawing(s,0),s=>sdk.generateDiagram(s,{format:'static-svg'})]){
  assert.throws(()=>compile(src),e=>e.code==='DD_FAMILY_CONFLICT'&&/model\(\).*panels\(\)/.test(e.message))
 }
}
assert.equal(sdk.expandDrawing('model();'+spatial+';'+plot).spec.kind,'model')
for(const first of [planar,spatial,plot]){
 const source='panels()\n'+first+'\n---\n'+plot
 const r=sdk.createRevision(source,{format:'static-svg'})
 assert.equal(r.manifest.artifact.id,'panels')
 assert.equal(sdk.sampleDrawing(source,0).observations.panels.length,2)
 assert.equal(sdk.recoverRevision(sdk.shareRevision(r.manifest,r.artifact)).manifest.source.input,source)
}
console.log('Planar and model plots, isolated panels and explicit family selection passed')
