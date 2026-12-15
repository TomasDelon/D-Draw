'use strict'
const assert=require('node:assert/strict')
let builds=0,queries=0
const cached=require('./model-depth-cache.cjs')(meshes=>{
 builds++
 return name=>{queries++;return name+meshes.map(m=>m[1][0]).join()}
})
const a=[1],b=[2]
const first=cached([['A',a],['B',b]])
assert.equal(first('A'),'A1,2')
assert.equal(cached([['A',a],['B',b]])('A'),'A1,2')
assert.equal(builds,1)
assert.equal(queries,1)
assert.equal(cached([['A',a],['B',[3]]])('A'),'A1,3')
assert.equal(first('B'),'B1,2')
assert.equal(cached([['A',a]])('A'),'A1')
assert.equal(builds,3)
