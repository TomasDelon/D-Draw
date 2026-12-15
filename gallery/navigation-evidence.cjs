'use strict'
// Merge only completed browser runs for the exact publication under review.
const assert=require('node:assert/strict')
module.exports=function navigation(rows,report){
 const results=report.split('\n').filter(l=>l.startsWith('{')).map(l=>JSON.parse(l))
 assert.deepEqual(results.map(r=>r.width),[375,1120])
 const interactive=rows.filter(r=>r.format==='interactive-svg').map(r=>r.id).sort()
 for(const {passed,drags} of results){
  assert.deepEqual([...passed].sort(),interactive)
  assert.equal(new Set(drags).size,drags.length)
  for(const id of drags)assert(passed.includes(id),id)
 }
 assert.deepEqual([...results[0].drags].sort(),[...results[1].drags].sort())
 const handles=new Set(results[0].drags)
 return new Map(interactive.map(id=>[id,handles.has(id)?'zoom + drag':'zoom']))
}
