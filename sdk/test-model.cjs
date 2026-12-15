const assert=require('node:assert/strict')
const sdk=require('./index.cjs')
const source='model();C=solve(y,-x,0,1,0,0,0,2*pi,256);show(C)'
const sample=s=>sdk.sampleDrawing('model();'+s,0).observations
const p=sdk.sampleDrawing(source,0).observations.objects.C.points
assert.ok(Math.abs(p[64][1]+1)<1e-6)
for(const format of ['static-svg','animated-svg','interactive-svg']){
 const r=sdk.createRevision(source,{format})
 assert.equal(sdk.recoverRevision(sdk.shareRevision(r.manifest,r.artifact)).manifest.source.input,source)
 if(format==='animated-svg')assert.match(r.artifact,/repeatCount="indefinite"/)
}
const terrain=sample('G=graph(x^2-y^2,-2,2);P=point(G,1,.5);T=tangentPlane(G,P);N=gradient(G,P);show(G,T,N,P)').objects
assert.deepEqual(terrain.P.points[0],[1,.5,.75])
const grad=terrain.N.value
assert.ok(Math.abs(grad[0]-2)<1e-7&&Math.abs(grad[1]+1)<1e-7)
for(const [x,y,z] of terrain.T.faces.flat())assert.ok(Math.abs(z-(2*x-y-.75))<1e-7)
const deformation='model();M=matrix(1,0,0,-1);G=grid(2);H=transform(M,G);T=sequence(G,H);show(T)'
const clock=sdk.compileSampler(deformation)
assert.ok(clock(.25).observations.objects.T.lines.flat().every(p=>p[1]===0))
assert.deepEqual(clock(.5).observations.objects.T.lines,clock(0).observations.objects.H.lines)
assert.deepEqual(clock(1).svg,clock(0).svg)
const grid4=sample('P=project4(cos(t),sin(t),sin(3*t),cos(3*t),0,2*pi,4);show(P)').objects.P
assert.deepEqual(grid4.points[0],[4/3,0,0])
assert.throws(()=>sample('P=project4(t,0,0,2*t,0,2,2);show(P)'),/projection/)
const q=sample('A=solid(x^2+y^2+z^2-1);B=solid(x^2+y^2-.36);C=intersect(A,B);show(C)').objects.C
assert.ok(q.lines.length>30)
for(const [x,y,z] of q.lines.flat())assert.ok(Math.abs(x*x+y*y-.36)<1e-6&&Math.abs(z*z-.64)<1e-6)
const clipped=sample('G=graph(x*y,-2,2);H=clip(G,1,1,0,.4);show(H)').objects.H
assert.ok(clipped.faces.length>30&&clipped.faces.flat().every(([x,y])=>x+y<=.400001))
const mesh=sample('G=graph(exp(-10*(x^2+y^2)),-2,2);T=refine(G,.01);show(T)').objects
assert.ok(mesh.T.faces.length>mesh.G.faces.length&&mesh.T.unresolved===0)
