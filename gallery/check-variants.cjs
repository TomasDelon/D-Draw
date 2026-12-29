'use strict'
const assert=require('node:assert/strict')
const rows=require('./full.cjs').inventory(),byId=new Map(rows.map(r=>[r.id,r]))
const titles=rows.map(r=>r.title.toLowerCase().trim())
assert.equal(new Set(titles).size,rows.length,'Name each distinct teaching question or view')
const variants=rows.filter(r=>r.variantOf)
assert.ok(variants.length)
for(const row of variants){
 const main=byId.get(row.variantOf)
 assert.ok(main&&!main.variantOf&&main.id!==row.id,row.id)
 assert.ok(!row.selection,row.id)
}
assert.equal(byId.get('studio-chord').variantOf,'bisecting-a-chord')
assert.ok(!byId.get('studio-altitude').variantOf)
assert.ok(!byId.get('discipline-47').variantOf)
console.log(rows.length,'distinct titles,',variants.length,'alternative views')
