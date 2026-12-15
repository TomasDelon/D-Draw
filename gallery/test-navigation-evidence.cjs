'use strict'
const assert=require('node:assert/strict')
const navigation=require('./navigation-evidence.cjs')
const rows=['A','B','C'].map(id=>({id,format:id==='C'?'static-svg':'interactive-svg'}))
const small={width:375,passed:['A','B'],drags:['A']}
const large={...small,width:1120}
const report=(...results)=>results.map(r=>JSON.stringify(r)).join('\n')
assert.deepEqual([...navigation(rows,report(small,large))],[['A','zoom + drag'],['B','zoom']])
for(const partial of [
 [small],[small,small],[small,{...large,drags:[]}],
 [small,{...large,passed:['A','A']}],[small,{...large,passed:['A']}],
 [small,{...large,drags:['C']}]
])assert.throws(()=>navigation(rows,report(...partial)))
console.log('Navigation grades require matching full runs at both widths')
