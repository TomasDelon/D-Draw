'use strict'
const assert=require('node:assert/strict')
const {sampleDrawing,generateDiagram}=require('./index.cjs')
const data='model();P=dot(0,0);H=dot(3,4);B=dot(4,0);S=sites(1,0,0,1,-1,0,4,0);'
const run=expression=>sampleDrawing(data+'K='+expression+';show(K)',0).observations.objects.K

// Equal distances use authored order. Repeated seeds retain an empty group.
const neighbors=run('neighbors(S,P,2)')
assert.equal(neighbors.radius,1)
assert.deepEqual(neighbors.points,[[1,0,0],[0,1,0]])
for(const [x,y] of neighbors.lines[0])assert(Math.abs(Math.hypot(x,y)-1)<1e-10)
assert.deepEqual(run('cluster(S,0,1,P,P)').members,[])
assert.deepEqual(run('cluster(S,1,0,P,B)').points,[[0,1/3,0]])
assert.deepEqual(run('cluster(S,1,1,P,B)').points,[[4,0,0]])
assert.deepEqual(run('circle(P,H)'),run('circle(P,5)'))
for(const source of ['cluster(S,33,1,P,H)','cluster(S,0,2,P,H)','neighbors(S,P,5)','neighbors(S,P,0)','neighbors(S,S,1)','circle(P,S)','circle(P,P)']){
 assert.throws(()=>run(source),/Expected|Use circle/)
}
for(const symbol of ['openParen','closeParen','cdot','plusSign','-12']){
 const svg=generateDiagram(data+'K=tag(P,'+symbol+',0,.2);show(P,K)',{format:'interactive-svg'}).svg
 assert.match(svg,/dd-mark-K/)
 assert.doesNotMatch(svg,/NaN|Infinity"/)
}
assert.throws(()=>run('cluster(S,0,1,P)'),/center/)
assert.throws(()=>run('cluster(S,0,1,S,B)'),/planar point/)
