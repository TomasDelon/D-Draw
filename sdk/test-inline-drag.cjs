const assert=require('node:assert/strict')
const sdk=require('./index.cjs')
const compact='f(x)=x^2;P=at(f,drag(.5));show(f,tangent(f,P),P.focus);labels(P)'
const explicit='f(x)=x^2;u=drag(.5,-2,2);P=at(f,u);show(f,tangent(f,P),P.focus);labels(P);handle(P)'
for(const format of ['static-svg','interactive-svg','animated-svg']){
 const options={format,theme:'dark'}
 const result=sdk.createRevision(compact,options)
 assert.ok(result.artifact===sdk.createRevision(explicit,options).artifact,format)
 assert.equal(sdk.rebuildRevision(result.manifest).manifest.source.input,compact)
}
const session=sdk.createModelSession()
for(const [input,point] of [
 ['F=plot(sin(x),-pi,pi);P=at(F,drag(.4));show(F,P)',t=>[t,Math.sin(t)]],
 ['O=dot(0,0);P=polarAt(O,2,drag(1,-pi,pi));show(circle(O,2),P.focus)',t=>[2*Math.cos(t),2*Math.sin(t)]],
 ['model();P=dot(drag(0,-pi,pi),3);show(P)',t=>[t,3]]
]){
 for(const phase of [0,.125,.25,.375,.5,.75,1]){
  const frame=sdk.sampleDrawing(input,phase)
  assert.ok(session.update(input,phase).svg===frame.svg)
  const [x,y]=frame.observations.objects.P.points[0]
  const [a,b]=point(Math.PI*(1-4*Math.abs(.5-phase)))
  assert.ok(Math.hypot(x-a,y-b)<1e-8,JSON.stringify([phase,x,y,a,b]))
 }
}
assert.throws(()=>sdk.expandDrawing('P=dot(drag(1),0);show(P)'),/drag\(start,min,max\)/)
assert.throws(()=>sdk.expandDrawing(compact+';handle(P)'),/already defines/)
assert.throws(()=>sdk.expandDrawing(compact.replace('drag(.5)','drag(5)')),/bounds/)
