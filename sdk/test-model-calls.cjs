'use strict'
const assert=require('node:assert/strict')
const sdk=require('./index.cjs')
const setup='model();A=dot(0,0);B=dot(1,2);'
const named=setup+'V=vector(A,B);show(A,B,V)'
const inline=setup+'show(A,B,vector(A,B))'
const objects=s=>sdk.sampleDrawing(s,0).observations.objects
assert.deepEqual(objects(inline).View0Item2,objects(named).V)
assert.deepEqual(sdk.expandDrawing('model();G=graph(x+y,-1,1);show(G);light(0,0,2)').spec.light,[0,0,1])
assert.equal(sdk.expandDrawing(setup+'show(A,B)').spec.scene,undefined)
const problem=(src,token,code)=>{
 const d=sdk.diagnoseDrawing(src)
 assert.equal(d.code,code,JSON.stringify(d))
 assert.equal(src.slice(d.span.start,d.span.end),token)
 return d
}
const wrong=setup+'V=vector(A,B);\nL=vector(A,V);show(L)'
const d=problem(wrong,'V','WRONG_REFERENCE_TYPE')
assert.equal(d.expected,'point')
assert.equal(d.argument,2)
assert.equal(d.line,2)
assert.equal(wrong.slice(d.statement.start,d.statement.end),'L=vector(A,V)')
problem(setup+'V=vector(A,Missing);show(V)','Missing','MISSING_REFERENCE')
problem(setup+'show(A,B);orbitCamera(0,1)','orbitCamera','ARGUMENT_COUNT')
const typo=setup+'V=vectr(A,B);show(V)'
const fix=problem(typo,'vectr','UNKNOWN_OPERATION').suggestion
assert.equal(fix.replacement,'vector')
assert.equal(typo.slice(0,fix.span.start)+fix.replacement+typo.slice(fix.span.end),named.replace('show(A,B,V)','show(V)'))
assert.equal(sdk.diagnoseDrawing(typo.replace('A,B);show(V)','A,A);show(V)')).suggestion,undefined)
problem(setup+'show(A,\n vector(A,Missing).ink)','Missing','MISSING_REFERENCE')
problem(setup+'show(A,vector(A,9))','9','WRONG_REFERENCE_TYPE')
problem(setup+'V=angle(A,B);show(V)','angle','ARGUMENT_COUNT')
for(const token of ['-1','1.5','-.05','2e-3']){
 const error=problem(setup+'V=vector(A,'+token+');show(V)',token,'WRONG_REFERENCE_TYPE')
 assert.equal(error.argument,2)
 assert.equal(error.expected,'point')
}


// A drafting call uses the same point types and optional inputs in both forms.
for(const [op,index] of [['coil(A,Missing,5,.1)',2],['push(Missing,1,0)',1],['interval(A,Missing,.1,fr)',2],['block(Missing,1,1,.2)',1],['tag(Missing,B,.2,.3,1)',1]]){
 for(const expression of ['X='+op+';show(X)','show(A,'+op+'.ink)']){
  const error=problem(setup+expression,'Missing','MISSING_REFERENCE')
  assert.equal(error.expected,'point')
  assert.equal(error.argument,index)
 }
}
problem(setup+'V=vector(A,B);show(A,coil(A,V,5,.1))','V','WRONG_REFERENCE_TYPE')
problem(setup+'show(block(A,2))','block','ARGUMENT_COUNT')
const style=problem(setup+'show(interval(A,B,.1,bad))','bad','INVALID_CONVENTION')
assert.deepEqual(style.expected,['fr','us','closed'])
assert.equal(style.argument,4)
style.expected.push('bad')
problem(setup+'show(interval(A,B,.1,bad))','bad','INVALID_CONVENTION')
for(const suffix of ['',',fr',',us',',closed'])objects(setup+'show(interval(A,B,.1'+suffix+'))')
objects(setup+'show(block(A,2,1,.4),tag(B,A,.1,.2,1))')
console.log('Parsed model dispatch, inline equivalence, argument locations and validated corrections passed')
