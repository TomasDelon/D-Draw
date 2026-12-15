const assert=require('node:assert/strict')
const sdk=require('./index.cjs')
const sample=(body,t=0)=>sdk.sampleDrawing('model();'+body,t).observations.objects
const saddle=sample('G=graph(x^2-y^2,-2,2);P=point(G,1,.5);N=normal(G,P);T=tangentPlane(G,P);C=intersect(G,T);show(G,N,T,C)')
assert.ok(saddle.C.lines.length>5)
for(const [x,y,z] of saddle.C.lines.flat())assert.ok(Math.abs(z-(2*x-y-.75))<1e-6)
const [[x,y,z],[u,v,w]]=saddle.N.lines[0]
assert.ok(Math.abs(u-x+2*(w-z))<1e-6&&Math.abs(v-y-(w-z))<1e-6)
const grid=sample('G=grid(2);F=warp(G,x^2-y^2,2*x*y);show(F)')
assert.equal(grid.F.lines.length,10)
assert.ok(grid.F.lines[0].length>=33)
assert.ok(grid.F.lines.flat().some(([x,y])=>x===0&&y===8))
const formulas=sample('F=plot(x^2-1,-2,2);P=at(F,1);L=tangent(F,P);R=roots(F);E=extrema(F);D=derivative(F);I=integral(F,0);show(F,L,R,E,D,I)')
assert.deepEqual(formulas.R.points,[[-1,0,0],[1,0,0]])
assert.ok(Math.abs(formulas.L.slope-2)<1e-6)
assert.ok(Math.abs(formulas.I.lines[0].at(-1)[1]-2/3)<1e-7)
const hidden='model();G=graph(0,-1,1);H=graph(1,-1,1);material(Shell,blue,.9,.08,hidden);use(G,Shell);use(H,Shell);orbitCamera(0,0,90);show(G,H)'
const output=sdk.createRevision(hidden,{format:'static-svg'}).artifact
assert.match(output,/data-object="G" data-depth="rear" d="M/)
assert.doesNotMatch(output,/data-object="G" data-depth="front" d="M/)
assert.match(output,/data-object="H" data-depth="front" d="M/)
const morph='model();G=grid(3);W=warp(G,x^2-y^2,2*x*y);M=sequence(G,W);show(M)'
const start=sdk.sampleDrawing(morph,0).observations.objects.M
assert.equal(start.lines[0].length,65)
assert.deepEqual(start.lines[0][0],[-3,-3,0])
assert.deepEqual(sdk.sampleDrawing(morph,.5).observations.objects.M.lines[0][0],[0,18,0])
