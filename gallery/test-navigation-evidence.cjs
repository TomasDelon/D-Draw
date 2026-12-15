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
const touch=require('./touch-evidence.cjs')
const gestures=navigation(rows,report(small,large))
const matrix=['light','dark'].flatMap(theme=>[375,768,1120].map(width=>({
 theme,width,cards:2,withHandles:1,keyboard:2,pinch:3,drag:2,reset:2,step:2,controls:{A:2}
})))
assert.deepEqual(touch(gestures,report(...matrix)),{A:2})
for(const bad of [{width:768},{theme:'dark'},{cards:1},{withHandles:2},{pinch:2},{keyboard:1},{reset:1},{step:0},{drag:1},{controls:{B:2}},{controls:{A:1}}]){
 assert.throws(()=>touch(gestures,report({...matrix[0],...bad},...matrix.slice(1))))
}
assert.throws(()=>touch(gestures,report(...matrix.slice(1))))
console.log('Touch grades require six complete runs with every handle')
