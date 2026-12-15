'use strict'
const assert=require('node:assert/strict')
// Require exact agreement with the mouse check on which drawings have handles.
module.exports=function touchEvidence(gestures,report){
 const records=report.split('\n').filter(l=>l.startsWith('{')).map(l=>JSON.parse(l))
 const expected=[...gestures].filter(([,result])=>result==='zoom + drag').map(([id])=>id).sort()
 assert.equal(records.length,6)
 const keys=new Set()
 for(const {theme,width,cards,withHandles,keyboard,pinch,drag,reset,step,controls} of records){
  assert(['light','dark'].includes(theme)&&[375,768,1120].includes(width))
  keys.add(theme+'-'+width)
  assert.deepEqual(Object.keys(controls).sort(),expected)
  assert.deepEqual(controls,records[0].controls)
  const counts=Object.values(controls)
  assert(counts.every(n=>Number.isSafeInteger(n)&&n>=1))
  const n=counts.reduce((s,v)=>s+v,0)
  assert.deepEqual([cards,withHandles,keyboard,pinch,drag,reset,step],
   [gestures.size,expected.length,gestures.size,gestures.size-expected.length+n,n,n,n])
 }
 assert.equal(keys.size,6)
 return records[0].controls
}
