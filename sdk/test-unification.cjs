const {test}=require('node:test')
const assert=require('node:assert/strict')
const sdk=require('./index.cjs')
const solve=s=>sdk.sampleDrawing('graph();'+s+';unify()',0).observations.unification
test('arrow terms associate right, and substitutions compose',()=>{
 const r=solve('constraint(App,"a -> b","int -> bool -> c");constraint(If,"c","int")')
 assert.equal(r.status,'solved')
 assert.deepEqual(r.substitution,{a:'int',b:'bool -> int',c:'int'})
 assert.equal(r.steps.at(-1).origin,'If')
})
test('unification distinguishes recursion from constructor clashes',()=>{
 assert.equal(solve('constraint(App,"a","b");constraint(Self,"b","a -> c")').status,'occurs')
 assert.equal(solve('constraint(Add,"a","int");constraint(If,"a","bool")').status,'clash')
 assert.throws(()=>solve('constraint(X,"a *","bool")'))
})
