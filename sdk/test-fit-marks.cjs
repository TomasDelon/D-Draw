'use strict'
const assert=require('node:assert/strict')
const sdk=require('./index.cjs')
const base='model();u=parameter(0,-1,1);O=dot(0,0);P=dot(u,1);show(O,P,tag(P,x,u,.5));handle(P)'
const src=base+';fitMarks()'
const pose=(s,t)=>sdk.sampleDrawing(s,t).svg
const coords=(s,id)=>s.match(new RegExp('<circle data-object="'+id+'" cx="([^"]+)" cy="([^"]+)"')).slice(1).map(Number)
assert.notDeepEqual(coords(pose(base,0),'O'),coords(pose(src,0),'O'))
for(let i=0;i<=12;i++){
 const svg=pose(src,i/12)
 const [x,y]=svg.match(/<use data-object="[^"]+" href="[^"]+" x="([^"]+)" y="([^"]+)"/).slice(1).map(Number)
 assert(x>=36&&x<=604&&y>=36&&y<=344)
 assert.deepEqual(coords(svg,'O'),coords(pose(src,0),'O'))
}
for(const format of ['static-svg','interactive-svg','animated-svg']){
 const r=sdk.createRevision(src,{format})
 assert.equal(sdk.recoverRevision(sdk.shareRevision(r.manifest,r.artifact)).artifact,r.artifact)
}
assert.throws(()=>pose(src+';fitMarks()',0),/fitMarks/)
const dual='model();a=parameter(1,0,4);b=parameter(3,0,4);P=dot(a,0);Q=dot(b,1);show(P,Q,tag(Q,q,1,1));handle(P,a);handle(Q,b)'
const rev=dual+';reverse(b)'
for(const t of [0,.125,.25,.375,.5,.75,1]){
 const {P,Q}=sdk.sampleDrawing(rev,t).observations.objects
 assert.equal(P.points[0][0]+Q.points[0][0],4)
}
assert.equal(sdk.generateDiagram(dual,{format:'interactive-svg'}).svg,sdk.generateDiagram(rev,{format:'interactive-svg'}).svg)
assert.notDeepEqual(coords(pose(dual,0),'P'),coords(pose(dual+';fitMarks()',0),'P'))
assert.throws(()=>pose(dual+';reverse(a)',0),/reverse/)
assert.throws(()=>pose(base+';reverse(u)',0),/reverse/)
