'use strict'
const assert=require('node:assert/strict')
const {sweep,extrude,revolve}=require('./path-surface.cjs')
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-9, `${a} != ${b}`)
const tube=sweep([[0,0,0],[0,0,2],[1,1,3]],.5,8)
assert.equal(tube.length,16)
for(const face of tube) for(const p of face) assert.ok(p.every(Number.isFinite))
for(const p of [tube[0][0],tube[0][1]]) near(Math.hypot(...p),.5)
const closed=sweep([[0,0,0],[2,0,0],[2,2,1],[0,2,0],[0,0,0]],.2,8)
assert.equal(closed.length,32)
assert.deepEqual(closed[24][3],closed[0][0])
assert.deepEqual(closed[31][2],closed[0][0])
assert.deepEqual(extrude([[0,0,0],[1,0,0]],[0,0,2]),[[[0,0,0],[1,0,0],[1,0,2],[0,0,2]]])
for(const axis of ['x','y','z']) {
 const point=axis==='x'?[0,1,0]:[1,0,0]
 const end=axis==='x'?[2,1,0]:axis==='y'?[1,2,0]:[1,0,2]
 const f=revolve([point,end],axis,4); assert.equal(f.length,4); assert.deepEqual(f[3][1],f[0][0])
}
const cone=revolve([[0,0,0],[1,0,1]],'z',8)
assert.equal(cone.length,8); assert.ok(cone.every(f=>f.length===3))
assert.throws(()=>sweep([[0,0,0],[1,0,0],[0,0,0]],1,8),RangeError)
assert.throws(()=>sweep([[0,0,0],[0,0,0]],1,8),RangeError)
assert.throws(()=>sweep([[0,0,0],[1,0,0]],1,2),RangeError)
assert.throws(()=>extrude([[0,0,0],[1,0,0]],[0,0,0]),RangeError)
assert.throws(()=>revolve([[0,0,0],[1,0,0]],'q',8),RangeError)
console.log('path surfaces passed')
