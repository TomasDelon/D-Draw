'use strict'
const test=require('node:test'),assert=require('node:assert/strict'),sdk=require('./index.cjs')
const program=s=>sdk.compileProgram('program();'+s)
test('SI checks survive variable inputs and disappear before drawing',()=>{
 const run=program('load(si);k=input(3,1,6);F=k*N/m;d=25*cm;observe(E,inUnit(F*d^2/2,J));observe(speed,inUnit(sqrt(F*d^2/kg),m/s))')
 assert.deepEqual(run(0,{k:4}),{E:.125,speed:.5})
 assert.equal(program('load(si);observe(I,inUnit(6*V/(3*ohm),amp))')(0).I,2)
 for(const x of ['m+s','inUnit(m,N)','sqrt(J)','inUnit(1,0)'])assert.throws(()=>program('load(si);observe(y,'+x+')'),/dimensions|powers|reference unit/)
})
test('defaults use lexical scope and earlier arguments',()=>{
 const run=program('a=3;f(x,y=a*x)=x+y;observe(A,f(2));observe(B,f(2,1))')
 assert.deepEqual(run(0),{A:8,B:3})
 assert.throws(()=>program('f(x=1,y)=x+y;observe(y,f(1))'),/optional parameters last/)
 assert.throws(()=>program('f(x,y=1)=x+y;observe(y,f())'),/1 to 2/)
})
test('two directions of a nonsingular map agree',()=>{
 const run=program('load(linear2);M=matrix2(2,1,1,3);v=point(3,2);observe(v,inverse2(M,apply2(M,v)));observe(det,M.det)')
 assert.deepEqual(run(0),{v:[3,2],det:5})
})
test('cache hints are live only and preserve the vector source',()=>{
 const src='scene(400,300,1);cache(0,0,400,300);circle(50,50,45,#ffeebb);end()'
 for(const format of ['static-svg','animated-svg','interactive-svg']){
  const svg=sdk.generateDiagram(src,{format}).svg
  assert.match(svg,/<circle/)
  assert.equal(svg.includes('data-cache='),format==='interactive-svg')
 }
})
