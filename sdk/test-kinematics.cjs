'use strict'
const assert=require('node:assert/strict'),run=require('./model-kinematics.cjs')
const objects={},api={number:Number,get:name=>objects[name]},call=(op,...args)=>run(op,args,api),near=(a,b,tol=1e-5)=>assert.ok(Math.abs(a-b)<tol,`${a} != ${b}`)
assert.equal(call('unrecognized'),undefined)
objects.path=call('trajectory','t^2','sin(t)',0,2,100)
assert.equal(objects.path.lines[0].length,101)
near(call('position','path',1).points[0][0],1)
near(call('velocity','path',1).vector[0],2)
near(call('acceleration','path',1).vector[1],-Math.sin(1))
near(call('velocity','path',0).vector[0],0)
assert.throws(()=>call('position','path',3),RangeError)
assert.throws(()=>call('trajectory','t','t',0,1,4097),RangeError)
const roll=call('rolling',2,3,0);assert.deepEqual(roll.points[0],[0,0,0]);near(call('rolling',2,3,2*Math.PI*2/3).points[0][0],4*Math.PI)
for(const damping of [0,2,4]){const spring=call('spring',1,damping,1,2,3);near(spring.evaluate(0).position,2);near(spring.evaluate(0).velocity,3);near(spring.evaluate(0).acceleration,-2-3*damping)}
assert.throws(()=>call('spring',0,1,1,1,0),RangeError)
console.log('kinematics tests passed')

{
 const sample=require('./index.cjs').sampleDrawing
 const at=s=>sample('model();'+s+';show(P)',0).observations.objects.P.points[0]
 assert.deepEqual(at('P=waypoint(1,1,3,7,9)'),[7,9,0])
 assert.throws(()=>at('P=waypoint(2,1,3,7,9)'),/index/)
 const model='S=phasePath(-x,-4*y,1,1,0,0,pi,160);P='
 const [a,b]=at(model+'statePoint(S,pi/2,x,y)')
 assert(Math.abs(a)<1e-7&&Math.abs(b+1)<1e-7)
 assert.throws(()=>at(model+'statePoint(S,4,x,y)'),/time domain/)
}
