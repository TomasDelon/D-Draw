'use strict'
const assert=require('node:assert/strict')
const sdk=require('./index.cjs')
const scene='model();u=parameter(0,-2,2);A=dot(1,1);P=dot(u,1);T=tag(A,P,0,.2);Q=shiftBy(P,0,1);show(A,T,P,Q);handle(P)'
const session=sdk.createModelSession()
const check=(source,phase)=>{
 const result=session.update(source,phase)
 assert.equal(result.svg,sdk.sampleDrawing(source,phase).svg)
 return result.reused
}
assert.deepEqual(check(scene,0),[])
assert.deepEqual(check(scene,.227),['A','P','T','Q'])
const edited=scene.replace('dot(u,1)','dot(u,2)')
// The letter P in the label is not a dependency on the moving point.
assert.deepEqual(check(edited,.23),['A','T'])
assert.throws(()=>session.update(edited.replace('P=dot(u,2);',''),.2),/earlier|handle|Expected|shown/)
assert.deepEqual(check(edited,1),['A','P','T','Q'])
assert.throws(()=>session.update(edited,NaN),/phase/)
for(const phase of [.57,0,.01,1,.57])check(edited,phase)
const discrete='model();n=steps(1,0,3);q=list(4,5,6,7);v=calc(item(q,n));P=dot(n,v);show(P,integerTag(P,v,0,.2));handle(P)'
for(const phase of [.3,.5,1,0,.77])check(discrete,phase)
console.log('Phase changes, edited labels, discrete poses and rejected edits matched fresh samples')
const rim='model();O=dot(0,0);R=dot(1,0);C=circle(O,R);show(O,C)'
check(rim,0)
assert.deepEqual(check(rim.replace('1,0','2,0'),0),['O'])
