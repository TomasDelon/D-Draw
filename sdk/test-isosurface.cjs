'use strict'
const assert=require('node:assert/strict')
const {mesh,intersect}=require('./isosurface.cjs')
const bounds=[-1.5,1.5,-1.5,1.5,-1.5,1.5]
const sphere=(x,y,z)=>x*x+y*y+z*z-1
const cylinder=(x,y)=>x*x+y*y-.36
const triangles=mesh(sphere,bounds,16)
assert.ok(triangles.length>100)
for(const triangle of triangles) for(const p of triangle) assert.ok(Math.abs(sphere(...p))<1e-6)
const segments=intersect(sphere,cylinder,bounds,16)
assert.ok(segments.length>20)
for(const segment of segments) for(const p of segment) {
 assert.ok(Math.abs(sphere(...p))<1e-6)
 assert.ok(Math.abs(cylinder(...p))<1e-6)
}
// Signed fields combine with min/max for union, intersection and subtraction.
const shifted=(x,y,z)=>(x-.5)**2+y*y+z*z-.49
for(const field of [(...p)=>Math.min(sphere(...p),shifted(...p)),(...p)=>Math.max(sphere(...p),shifted(...p)),(...p)=>Math.max(sphere(...p),-shifted(...p))]) {
 const faces=mesh(field,bounds,12)
 assert.ok(faces.length>0)
 for(const face of faces) for(const p of face) assert.ok(Math.abs(field(...p))<1e-6)
}
assert.deepEqual(mesh(()=>1,bounds,4),[])
assert.deepEqual(intersect(sphere,()=>1,bounds,8),[])
assert.throws(()=>mesh(sphere,bounds,0),RangeError)
assert.throws(()=>mesh(()=>NaN,bounds,2),RangeError)
console.log('isosurface tests passed')
