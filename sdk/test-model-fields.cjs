const assert=require('node:assert/strict')
const fields=require('./model-fields.cjs')
const {expr}=require('./lab-api.cjs')('light')
const objects={G:{f:(x,y)=>x*x+y*y,lo:-1,hi:1},M:{matrix:[[2,0],[0,1]]}}
const ctx={number:s=>expr(s,[])(),get:n=>objects[n],resolution:8,bounds:[-2,2,-2,2,-2,2]}
assert.equal(fields('other',[],ctx),undefined)
const arrows=fields('fieldArrows',['G','1','0'],ctx)
assert.ok(arrows.lines.length>1)
for(const [p,q] of arrows.lines) {assert.ok(Math.abs((q[2]-p[2])-(q[0]**2-p[0]**2))<1e-10);assert.ok(q[0]>p[0])}
const stream=fields('streamline',['G','-y','x','0.5','0','3','120'],ctx)
assert.ok(stream.lines[0].length>100)
const end=stream.lines[0].at(-1);assert.ok(Math.abs(Math.hypot(end[0],end[1])-.5)<1e-4)
const div=fields('divergence',['x','y','z','1','2','3'],ctx)
assert.ok(Math.abs(div.value-3)<1e-7)
const curl=fields('curl',['-y','x','0','0','0','0'],ctx)
assert.ok(Math.abs(curl.value[2]-2)<1e-7)
const ellipse=fields('tensorEllipse',['M','0','0'],ctx).lines[0]
assert.ok(Math.abs(ellipse[0][0]-2)<1e-10 && Math.abs(ellipse[16][1]-1)<1e-10)
const bloch=fields('bloch',['pi/2','0'],ctx)
assert.ok(Math.abs(bloch.lines[0][1][0]-1)<1e-10)
const kepler=fields('kepler',['2','.5'],ctx).lines[0]
assert.ok(Math.abs(kepler[0][0]-1)<1e-10 && Math.abs(kepler[32][0]+3)<1e-10)
assert.throws(()=>fields('kepler',['1','1'],ctx),/eccentricity/)
assert.throws(()=>fields('streamline',['G','1','0','0','0','1','1000000'],ctx),/steps/)
