'use strict'
const assert=require('node:assert/strict')
const lookup=require('./reading-decisions.cjs')
const key={id:'demo',source:'1'.repeat(64),svg:'2'.repeat(64)}
const reading={...key,kind:'reading',status:'partial',evidence:'Reader identified the input but missed the boundary.'}
const approval={...key,kind:'user',status:'approved',evidence:'Explicit version-specific decision in test fixture.'}
const get=(rows,k=key)=>lookup(rows)(k.id,k.source,k.svg)
assert.deepEqual(get([]),['unknown','unknown'])
assert.deepEqual(get([reading]),['partial','unknown'])
assert.deepEqual(get([approval]),['unknown','approved'])
assert.deepEqual(get([reading,approval]),['partial','approved'])
for(const field of ['id','source','svg']){
 assert.deepEqual(get([reading,approval],{...key,[field]:'f'.repeat(64)}),['unknown','unknown'])
}
for(const invalid of [{...reading,status:'approved'},{...approval,status:'pass'},{...approval,evidence:' '},{...approval,source:'1'.repeat(12)},{...reading,kind:'automated'}]){
 assert.throws(()=>get([invalid]))
}
assert.throws(()=>get([approval,approval]))
console.log('Reader outcomes and user decisions stay independent and version-specific')
