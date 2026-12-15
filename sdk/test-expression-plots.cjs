const assert=require('node:assert/strict')
const sdk=require('./index.cjs')
const scene='param(a,2);plot(cos(t),sin(t)/sqrt(a),0,2*pi);plot(x^2-1,-1,1).dash;axes()'
const drawing=sdk.expandDrawing(scene)
const [ellipse,graph]=drawing.spec.traces
for(const [x,y] of ellipse.samples)assert.ok(Math.abs(x*x+2*y*y-1)<1e-7)
for(const [x,y] of graph.samples)assert.ok(Math.abs(x*x-1-y)<1e-7)
for(const expr of ['1/(x-.123)','tan(x)','sqrt(x)'])assert.throws(()=>sdk.expandDrawing('plot('+expr+',-2,2)'),/undefined|discontinuity|limits/i)
for(const format of ['static-svg','interactive-svg']){
 const r=sdk.createRevision(scene,{format})
 assert.equal(sdk.recoverRevision(sdk.shareRevision(r.manifest,r.artifact)).manifest.source.input,scene)
}
const caption='P=(.45,1.75).hide;note(P,x=a,right);plot(x^2,-1,1)'
for(const format of ['static-svg','interactive-svg']){
 const r=sdk.createRevision(caption,{format})
 assert.match(r.artifact,/>x=a<\/text>/)
 assert.doesNotMatch(r.artifact,/<circle /)
 sdk.rebuildRevision(r.manifest)
}
assert.throws(()=>sdk.expandDrawing(caption.replace('x=a','<test>')))
const field='field(y,-x,-4,4,-2,2,9,5);O=(0,0);circle(O,.9);circle(O,1.6);circle(O,2.3);axes()'
const slopes='slopes(x-y,-3,3,-2.4,2.4,13,9);plot(x-1+exp(-x),-1,3);axes()'
for(const [input,n] of [[field,44],[slopes,117]]){
 const marks=sdk.expandDrawing(input).spec.traces.filter(p=>p.samples.length<10)
 assert.equal(marks.length,n)
 for(const {samples:[[x,y],[u,v]]} of marks){
  const a=(x+u)/2,b=(y+v)/2
  assert.ok(Math.abs((input===field?a*(u-x)+b*(v-y):(a-b)*(u-x)-(v-y)))<1e-8)
 }
 const r=sdk.createRevision(input,{format:'interactive-svg'})
 sdk.rebuildRevision(r.manifest)
}
assert.throws(()=>sdk.expandDrawing(field.replace('9,5','90,50')),/grid/)
assert.deepEqual(sdk.sampleDrawing('A=(sqrt(4),2*pi);B=(0,0);segment(A,B)',0).observations.points.A,[2,2*Math.PI])
const copies='A=(0,2).hide;B=(-1,0).hide;C=(1,0).hide;copies(5,.5,A,B,C).fill.secondary'
assert.equal(sdk.expandDrawing(copies).spec.traces.length,243)
assert.throws(()=>sdk.expandDrawing(copies.replace('5,','6,')),/budget/)
for(const format of ['static-svg','interactive-svg']){
 const r=sdk.createRevision(copies,{format})
 assert.equal((r.artifact.match(/<polygon /g)||[]).length,243)
 assert.match(r.artifact,/<polygon [^>]+fill="#1c7969"/)
 sdk.rebuildRevision(r.manifest)
}
